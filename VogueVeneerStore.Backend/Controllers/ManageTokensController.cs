using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VogueVeneerStore.Backend.Data;

namespace VogueVeneerStore.Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ManageTokensController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public ManageTokensController(ApplicationDbContext context)
    {
        _context = context;
    }

    [Authorize]
    [HttpPost("revoke")]
    public async Task<IActionResult> Revoke()
    {
        var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        if (userId == null) return Unauthorized();

        // Revoke all refresh tokens for this user
        var tokens = _context.RefreshTokens.Where(r => r.UserId == userId && !r.Revoked).ToList();
        foreach (var t in tokens)
        {
            t.Revoked = true;
        }
        await _context.SaveChangesAsync();

        Response.Cookies.Delete("refresh_token");

        _context.AuditLogs.Add(new Models.AuditLog
        {
            Action = "RevokeTokens",
            UserId = userId,
            IpAddress = HttpContext.Connection.RemoteIpAddress?.ToString(),
            UserAgent = Request.Headers["User-Agent"].ToString(),
            Details = "User revoked tokens"
        });
        await _context.SaveChangesAsync();

        return Ok(new { message = "Tokens revoked" });
    }
}
