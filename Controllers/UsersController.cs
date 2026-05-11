using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VogueVeneerStore.Backend.Data;
using VogueVeneerStore.Backend.DTOs;
using VogueVeneerStore.Backend.Models;

namespace VogueVeneerStore.Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UsersController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly UserManager<IdentityUser> _userManager;

    public UsersController(ApplicationDbContext context, UserManager<IdentityUser> userManager)
    {
        _context = context;
        _userManager = userManager;
    }

    [HttpGet("profile")]
    public async Task<ActionResult<UserProfileDto>> GetProfile()
    {
        var userId = _userManager.GetUserId(User);
        if (userId == null) return Unauthorized();

        var profile = await _context.UserProfiles.FindAsync(userId);
        if (profile == null)
        {
            return NotFound();
        }

        return Ok(new UserProfileDto
        {
            Id = profile.Id,
            FullName = profile.FullName,
            Phone = profile.Phone,
            UpdatedAt = profile.UpdatedAt
        });
    }

    [HttpPost("profile")]
    public async Task<IActionResult> UpdateProfile(UserProfileDto model)
    {
        var userId = _userManager.GetUserId(User);
        if (userId == null) return Unauthorized();

        var profile = await _context.UserProfiles.FindAsync(userId);
        if (profile == null)
        {
            profile = new UserProfile { Id = userId };
            _context.UserProfiles.Add(profile);
        }

        profile.FullName = model.FullName;
        profile.Phone = model.Phone;
        profile.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return Ok();
    }
}
