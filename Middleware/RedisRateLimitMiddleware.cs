using StackExchange.Redis;

namespace VogueVeneerStore.Backend.Middleware;

public class RedisRateLimitMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<RedisRateLimitMiddleware> _logger;
    private readonly IDatabase _db;
    private readonly int _limit;
    private readonly TimeSpan _window;

    public RedisRateLimitMiddleware(RequestDelegate next, ILogger<RedisRateLimitMiddleware> logger, ConnectionMultiplexer multiplexer, IConfiguration config)
    {
        _next = next;
        _logger = logger;
        _db = multiplexer.GetDatabase();
        _limit = config.GetValue<int?>("RateLimiting:RequestsPerWindow") ?? 100;
        _window = TimeSpan.FromSeconds(config.GetValue<int?>("RateLimiting:WindowSeconds") ?? 60);
    }

    public async Task InvokeAsync(HttpContext context)
    {
        var ip = context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        var key = $"ratelimit:{ip}:{DateTime.UtcNow.Ticks / _window.Ticks}";
        try
        {
            var count = await _db.StringIncrementAsync(key);
            if (count == 1)
            {
                await _db.KeyExpireAsync(key, _window);
            }

            if (count > _limit)
            {
                _logger.LogWarning("Rate limit exceeded for {IP}", ip);
                context.Response.StatusCode = StatusCodes.Status429TooManyRequests;
                await context.Response.WriteAsJsonAsync(new { error = "Too many requests" });
                return;
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Redis rate limiter failed, falling back to allowing request");
        }

        await _next(context);
    }
}
