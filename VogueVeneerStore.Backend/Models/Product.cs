using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace VogueVeneerStore.Backend.Models;

public class Product
{
    public int Id { get; set; }

    [Required]
    [MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    public string? Description { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal Price { get; set; }

    public string? ImageUrl { get; set; }
    
    [Required]
    [MaxLength(200)]
    public string Slug { get; set; } = string.Empty;

    public bool IsFeatured { get; set; } = false;

    [MaxLength(100)]
    public string? Brand { get; set; }

    public double Rating { get; set; } = 0;
    
    public int ReviewCount { get; set; } = 0;

    [MaxLength(100)]
    public string? Category { get; set; }

    public int StockQuantity { get; set; }
}
