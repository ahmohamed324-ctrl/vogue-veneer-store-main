namespace VogueVeneerStore.Backend.DTOs;

public class UserProfileDto
{
    public string Id { get; set; } = string.Empty;
    public string? FullName { get; set; }
    public string? Phone { get; set; }
    public DateTime? UpdatedAt { get; set; }
}
