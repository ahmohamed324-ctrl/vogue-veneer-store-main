using System.Security.Cryptography;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using VogueVeneerStore.Backend.Data;
using VogueVeneerStore.Backend.DTOs;
using VogueVeneerStore.Backend.Models;
using VogueVeneerStore.Backend.Services;

namespace VogueVeneerStore.Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly UserManager<IdentityUser> _userManager;
    private readonly SignInManager<IdentityUser> _signInManager;
    private readonly IJwtService _jwtService;
    private readonly ApplicationDbContext _context;

    public AuthController(
        UserManager<IdentityUser> userManager,
        SignInManager<IdentityUser> signInManager,
        IJwtService jwtService,
        ApplicationDbContext context)
    {
        _userManager = userManager;
        _signInManager = signInManager;
        _jwtService = jwtService;
        _context = context;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterDto model)
    {
        var user = new IdentityUser { UserName = model.Email, Email = model.Email };
        var result = await _userManager.CreateAsync(user, model.Password);

        if (result.Succeeded)
        {
            var normalizedRole = char.ToUpper(model.Role[0]) + model.Role.Substring(1).ToLower();
            if (await _userManager.AddToRoleAsync(user, normalizedRole) != IdentityResult.Success)
            {
                await _userManager.AddToRoleAsync(user, "Customer"); // fallback
            }
            
            // Create user profile
            var profile = new UserProfile 
            { 
                Id = user.Id, 
                FullName = model.FullName,
                UpdatedAt = DateTime.UtcNow 
            };
            _context.UserProfiles.Add(profile);
            await _context.SaveChangesAsync();

            // Audit log
            _context.AuditLogs.Add(new Models.AuditLog
            {
                Action = "Register",
                UserId = user.Id,
                IpAddress = HttpContext.Connection.RemoteIpAddress?.ToString(),
                UserAgent = Request.Headers["User-Agent"].ToString(),
                Details = $"Role={model.Role}"
            });
            await _context.SaveChangesAsync();

            return Ok(new { Message = "User registered successfully" });
        }

        return BadRequest(result.Errors);
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponseDto>> Login(LoginDto model)
    {
        var user = await _userManager.FindByEmailAsync(model.Email);
        if (user == null) return Unauthorized("Invalid email or password");

        var result = await _signInManager.CheckPasswordSignInAsync(user, model.Password, false);
        if (!result.Succeeded) return Unauthorized("Invalid email or password");

        var roles = await _userManager.GetRolesAsync(user);
        var token = _jwtService.GenerateToken(user, roles);

        // Create refresh token and persist it
        var refreshTokenValue = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
        var refreshToken = new RefreshToken
        {
            UserId = user.Id,
            Token = refreshTokenValue,
            ExpiresAt = DateTime.UtcNow.AddDays(30)
        };
        _context.RefreshTokens.Add(refreshToken);
        await _context.SaveChangesAsync();

        // Set secure HttpOnly cookie for refresh token
        Response.Cookies.Append("refresh_token", refreshTokenValue, new CookieOptions
        {
            HttpOnly = true,
            Secure = true,
            SameSite = SameSiteMode.Strict,
            Expires = refreshToken.ExpiresAt
        });

        // Audit log for login
        _context.AuditLogs.Add(new Models.AuditLog
        {
            Action = "Login",
            UserId = user.Id,
            IpAddress = HttpContext.Connection.RemoteIpAddress?.ToString(),
            UserAgent = Request.Headers["User-Agent"].ToString(),
            Details = $"Login success"
        });
        await _context.SaveChangesAsync();

        return Ok(new AuthResponseDto
        {
            Id = user.Id,
            Token = token,
            Email = user.Email ?? "",
            Role = roles.FirstOrDefault() ?? "Customer",
            RefreshToken = refreshTokenValue
        });
    }

    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh()
    {
        if (!Request.Cookies.TryGetValue("refresh_token", out var refreshValue))
            return Unauthorized("Refresh token missing");

        var stored = _context.RefreshTokens.FirstOrDefault(r => r.Token == refreshValue && !r.Revoked);
        if (stored == null || stored.ExpiresAt < DateTime.UtcNow)
            return Unauthorized("Invalid or expired refresh token");

        var user = await _userManager.FindByIdAsync(stored.UserId);
        if (user == null) return Unauthorized("User not found");

        var roles = await _userManager.GetRolesAsync(user);
        var newJwt = _jwtService.GenerateToken(user, roles);

        // rotate refresh token
        stored.Revoked = true;
        var newRefresh = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
        var newRefreshEntity = new RefreshToken
        {
            UserId = user.Id,
            Token = newRefresh,
            ExpiresAt = DateTime.UtcNow.AddDays(30)
        };
        _context.RefreshTokens.Add(newRefreshEntity);
        await _context.SaveChangesAsync();

        Response.Cookies.Append("refresh_token", newRefresh, new CookieOptions
        {
            HttpOnly = true,
            Secure = true,
            SameSite = SameSiteMode.Strict,
            Expires = newRefreshEntity.ExpiresAt
        });

        // Audit log for refresh
        _context.AuditLogs.Add(new Models.AuditLog
        {
            Action = "RefreshToken",
            UserId = user.Id,
            IpAddress = HttpContext.Connection.RemoteIpAddress?.ToString(),
            UserAgent = Request.Headers["User-Agent"].ToString(),
            Details = "Rotated refresh token"
        });
        await _context.SaveChangesAsync();

        return Ok(new { token = newJwt });
    }
}
