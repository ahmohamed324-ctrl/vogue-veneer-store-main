using System.Diagnostics;
using System.Text.Json;

namespace VogueVeneerStore.Backend.Middleware;

public class RequestLoggingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<RequestLoggingMiddleware> _logger;

    public RequestLoggingMiddleware(RequestDelegate next, ILogger<RequestLoggingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        var sw = Stopwatch.StartNew();
        var request = context.Request;
        var userId = context.User?.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        var ip = context.Connection.RemoteIpAddress?.ToString();

        _logger.LogInformation("Incoming request {Method} {Path} from {IP} User:{UserId}", request.Method, request.Path, ip, userId);

        var originalBody = context.Response.Body;
        try
        {
            await _next(context);
        }
        finally
        {
            sw.Stop();
            _logger.LogInformation("Request completed {Method} {Path} {StatusCode} in {ElapsedMs}ms", request.Method, request.Path, context.Response.StatusCode, sw.ElapsedMilliseconds);
        }
    }
}
