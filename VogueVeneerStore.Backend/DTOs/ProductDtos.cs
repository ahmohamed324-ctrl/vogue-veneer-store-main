namespace VogueVeneerStore.Backend.DTOs;

public class ProductDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal Price { get; set; }
    public string? ImageUrl { get; set; }
    public string Slug { get; set; } = string.Empty;
    public bool IsFeatured { get; set; }
    public string? Brand { get; set; }
    public double Rating { get; set; }
    public int ReviewCount { get; set; }
    public string? Category { get; set; }
    public int StockQuantity { get; set; }
}

public class ProductCreateDto
{
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal Price { get; set; }
    public string? ImageUrl { get; set; }
    public string Slug { get; set; } = string.Empty;
    public bool IsFeatured { get; set; }
    public string? Brand { get; set; }
    public string? Category { get; set; }
    public int StockQuantity { get; set; }
}
