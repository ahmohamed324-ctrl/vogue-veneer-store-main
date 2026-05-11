namespace VogueVeneerStore.Backend.Services;

public class RefreshTokenCleanupService : BackgroundService
{
    private readonly IServiceProvider _services;
    private readonly ILogger<RefreshTokenCleanupService> _logger;

    public RefreshTokenCleanupService(IServiceProvider services, ILogger<RefreshTokenCleanupService> logger)
    {
        _services = services;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope = _services.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<VogueVeneerStore.Backend.Data.ApplicationDbContext>();
                var cutoff = DateTime.UtcNow.AddDays(-90);
                var expired = db.RefreshTokens.Where(r => r.ExpiresAt < DateTime.UtcNow || (r.Revoked && r.CreatedAt < cutoff)).ToList();
                if (expired.Any())
                {
                    db.RefreshTokens.RemoveRange(expired);
                    await db.SaveChangesAsync();
                    _logger.LogInformation("Cleaned up {Count} refresh tokens", expired.Count);
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Error during refresh token cleanup");
            }

            await Task.Delay(TimeSpan.FromHours(1), stoppingToken);
        }
    }
}
