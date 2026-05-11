using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Identity;

namespace VogueVeneerStore.Backend.Models;

public class UserProfile
{
    [Key]
    public string Id { get; set; } = string.Empty; // Matches IdentityUser Id

    public string? FullName { get; set; }
    public string? Phone { get; set; }
    public DateTime? UpdatedAt { get; set; }

    public IdentityUser? User { get; set; }
}
