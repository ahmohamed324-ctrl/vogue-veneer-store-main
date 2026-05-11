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

    [HttpGet("roles")]
    public async Task<ActionResult<IEnumerable<string>>> GetRoles()
    {
        var user = await _userManager.GetUserAsync(User);
        if (user == null) return Unauthorized();
        
        var roles = await _userManager.GetRolesAsync(user);
        return Ok(roles);
    }

    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<IEnumerable<object>>> GetUsers()
    {
        var users = await _userManager.Users.ToListAsync();
        var result = new List<object>();
        foreach (var user in users)
        {
            var roles = await _userManager.GetRolesAsync(user);
            var profile = await _context.UserProfiles.FindAsync(user.Id);
            result.Add(new
            {
                Id = user.Id,
                Email = user.Email,
                FullName = profile?.FullName,
                Roles = roles
            });
        }
        return Ok(result);
    }

    [HttpPost("{id}/role")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateUserRole(string id, [FromBody] string role)
    {
        var user = await _userManager.FindByIdAsync(id);
        if (user == null) return NotFound();

        var currentRoles = await _userManager.GetRolesAsync(user);
        await _userManager.RemoveFromRolesAsync(user, currentRoles);
        await _userManager.AddToRoleAsync(user, role);

        return Ok();
    }
}
