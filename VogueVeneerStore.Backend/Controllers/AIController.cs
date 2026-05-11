using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using VogueVeneerStore.Backend.Controllers.DTOs;

namespace VogueVeneerStore.Backend.Controllers;

[ApiController]
[Route("api/ai")]
public class AIController : ControllerBase
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _configuration;
    private readonly ILogger<AIController> _logger;

    public AIController(IHttpClientFactory httpClientFactory, IConfiguration configuration, ILogger<AIController> logger)
    {
        _httpClientFactory = httpClientFactory;
        _configuration = configuration;
        _logger = logger;
    }

    [HttpPost("chat")]
    public async Task<IActionResult> Chat([FromBody] ChatProxyRequest request)
    {
        var apiKey = _configuration["Mistral:ApiKey"] ?? Environment.GetEnvironmentVariable("MISTRAL_API_KEY");
        var baseUrl = _configuration["Mistral:BaseUrl"] ?? "https://api.mistral.ai/v1/chat/completions";

        if (string.IsNullOrEmpty(apiKey))
        {
            _logger.LogWarning("Mistral API key is not configured. Returning fallback response.");
            return Ok(new { text = "AI service is currently unavailable." });
        }

        try
        {
            // Basic validation
            if (request.Messages == null || request.Messages.Count == 0)
                return BadRequest(new { error = "Messages are required" });

            var client = _httpClientFactory.CreateClient("AiClient");
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);
            client.Timeout = TimeSpan.FromSeconds(20);

            var payload = new
            {
                model = request.Model,
                messages = request.Messages
            };

            var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");

            // Simple retry loop with exponential backoff
            int attempts = 0;
            string respText = string.Empty;
            HttpResponseMessage? resp = null;
            while (attempts < 3)
            {
                attempts++;
                try
                {
                    using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(20));
                    resp = await client.PostAsync(baseUrl, content, cts.Token);
                    respText = await resp.Content.ReadAsStringAsync(cts.Token);
                    if (resp.IsSuccessStatusCode) break;
                }
                catch (OperationCanceledException) when (attempts < 3)
                {
                    await Task.Delay(500 * attempts);
                    continue;
                }
                catch (Exception ex) when (attempts < 3)
                {
                    _logger.LogWarning(ex, "Transient error calling AI provider (attempt {Attempt})", attempts);
                    await Task.Delay(500 * attempts);
                    continue;
                }
            }

            if (resp == null)
            {
                _logger.LogError("AI provider did not respond after retries");
                return StatusCode(502, new { error = "AI provider unreachable" });
            }

            if (!resp.IsSuccessStatusCode)
            {
                _logger.LogError("AI provider returned an error: {Status} {Body}", resp.StatusCode, respText);
                return StatusCode((int)resp.StatusCode, new { error = "AI provider error" });
            }

            // Try to parse common response shapes, otherwise return raw body
            try
            {
                using var doc = JsonDocument.Parse(respText);
                if (doc.RootElement.TryGetProperty("choices", out var choices) && choices.GetArrayLength() > 0)
                {
                    var message = choices[0].GetProperty("message").GetProperty("content").GetString();
                    return Ok(new { text = message });
                }
            }
            catch (Exception ex)
            {
                _logger.LogDebug(ex, "Failed to parse AI provider response shape; returning raw body.");
            }

            return Ok(new { raw = respText });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error while proxying AI request");
            return StatusCode(500, new { error = "Internal AI proxy error" });
        }
    }
}
