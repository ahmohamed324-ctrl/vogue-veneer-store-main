using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Text;
using System.Text.Json;

namespace VogueVeneerStore.Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PaymentController : ControllerBase
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _configuration;
    private readonly ILogger<PaymentController> _logger;

    public PaymentController(
        IHttpClientFactory httpClientFactory,
        IConfiguration configuration,
        ILogger<PaymentController> logger)
    {
        _httpClientFactory = httpClientFactory;
        _configuration = configuration;
        _logger = logger;
    }

    /// <summary>
    /// Creates a PayMob payment intention and returns client_secret + public key
    /// for the frontend to redirect to PayMob's Unified Checkout.
    /// </summary>
    [HttpPost("create-intention")]
    [Authorize]
    public async Task<IActionResult> CreateIntention([FromBody] CreateIntentionRequest request)
    {
        var secretKey = _configuration["PayMob:SecretKey"];
        var publicKey = _configuration["PayMob:PublicKey"];
        var integrationId = _configuration["PayMob:IntegrationId"];
        var baseUrl = _configuration["PayMob:BaseUrl"] ?? "https://accept.paymob.com";
        var callbackUrl = _configuration["PayMob:CallbackUrl"] ?? "http://localhost:8080/payment-callback";

        if (string.IsNullOrEmpty(secretKey) || secretKey == "YOUR_PAYMOB_SECRET_KEY")
        {
            _logger.LogInformation("PayMob is not configured. Returning simulation response.");
            var mockClientSecret = "mock_secret_" + Guid.NewGuid().ToString("N");
            var mockCheckoutUrl = $"{callbackUrl}?success=true&id=TXN_SIMULATED_{Guid.NewGuid().ToString("N").Substring(0, 8)}&pending=false";

            return Ok(new
            {
                clientSecret = mockClientSecret,
                publicKey = "MOCK_PUBLIC_KEY",
                checkoutUrl = mockCheckoutUrl,
                isSimulation = true
            });
        }

        try
        {
            var client = _httpClientFactory.CreateClient();

            // PayMob Intention API payload
            var payload = new
            {
                amount = request.AmountCents, // amount in cents/piasters
                currency = request.Currency ?? "EGP",
                payment_methods = new[] { int.Parse(integrationId ?? "0") },
                items = request.Items?.Select(i => new
                {
                    name = i.Name,
                    amount = i.AmountCents,
                    description = i.Description ?? "",
                    quantity = i.Quantity
                }).ToArray() ?? Array.Empty<object>(),
                billing_data = new
                {
                    apartment = "NA",
                    email = request.Email ?? "customer@example.com",
                    floor = "NA",
                    first_name = request.FirstName ?? "Customer",
                    street = "NA",
                    building = "NA",
                    phone_number = request.Phone ?? "+201000000000",
                    shipping_method = "NA",
                    postal_code = "NA",
                    city = "NA",
                    country = "EG",
                    last_name = request.LastName ?? "User",
                    state = "NA"
                },
                redirection_url = callbackUrl,
                notification_url = $"{Request.Scheme}://{Request.Host}/api/payment/webhook"
            };

            var json = JsonSerializer.Serialize(payload);
            var content = new StringContent(json, Encoding.UTF8, "application/json");

            client.DefaultRequestHeaders.Clear();
            client.DefaultRequestHeaders.Add("Authorization", $"Token {secretKey}");

            var response = await client.PostAsync($"{baseUrl}/v1/intention/", content);
            var responseBody = await response.Content.ReadAsStringAsync();

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogError("PayMob API error: {StatusCode} - {Body}", response.StatusCode, responseBody);
                return StatusCode((int)response.StatusCode, new { error = "Payment provider error", details = responseBody });
            }

            // Parse the response to get client_secret
            using var doc = JsonDocument.Parse(responseBody);
            var clientSecret = doc.RootElement.GetProperty("client_secret").GetString();

            return Ok(new
            {
                clientSecret,
                publicKey,
                checkoutUrl = $"{baseUrl}/unifiedcheckout/?publicKey={publicKey}&clientSecret={clientSecret}"
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to create PayMob payment intention");
            return StatusCode(500, new { error = "Failed to create payment intention", message = ex.Message });
        }
    }

    /// <summary>
    /// Webhook endpoint for PayMob to notify about payment status.
    /// This is the server-to-server callback (source of truth).
    /// </summary>
    [HttpPost("webhook")]
    [AllowAnonymous]
    public async Task<IActionResult> Webhook()
    {
        var body = await new StreamReader(Request.Body).ReadToEndAsync();
        _logger.LogInformation("PayMob webhook received: {Body}", body);

        // In production, verify HMAC signature here
        // For now, just acknowledge receipt
        return Ok(new { status = "received" });
    }

    /// <summary>
    /// Returns the PayMob public key for frontend use (no auth required for this)
    /// </summary>
    [HttpGet("config")]
    [AllowAnonymous]
    public IActionResult GetConfig()
    {
        var publicKey = _configuration["PayMob:PublicKey"];
        var baseUrl = _configuration["PayMob:BaseUrl"] ?? "https://accept.paymob.com";

        return Ok(new
        {
            publicKey,
            baseUrl,
            configured = publicKey != null && publicKey != "YOUR_PAYMOB_PUBLIC_KEY"
        });
    }
}

// ─── DTOs ───────────────────────────────────────────────────────────────────
public class CreateIntentionRequest
{
    public int AmountCents { get; set; }
    public string? Currency { get; set; }
    public string? Email { get; set; }
    public string? FirstName { get; set; }
    public string? LastName { get; set; }
    public string? Phone { get; set; }
    public List<IntentionItem>? Items { get; set; }
}

public class IntentionItem
{
    public string Name { get; set; } = string.Empty;
    public int AmountCents { get; set; }
    public string? Description { get; set; }
    public int Quantity { get; set; } = 1;
}
