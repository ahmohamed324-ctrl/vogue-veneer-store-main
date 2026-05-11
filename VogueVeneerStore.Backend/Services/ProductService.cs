using VogueVeneerStore.Backend.DTOs;
using VogueVeneerStore.Backend.Interfaces;
using VogueVeneerStore.Backend.Models;

namespace VogueVeneerStore.Backend.Services;

public interface IProductService
{
    Task<IEnumerable<ProductDto>> GetAllProductsAsync();
    Task<ProductDto?> GetProductByIdAsync(int id);
    Task<ProductDto> CreateProductAsync(ProductCreateDto productDto);
    Task UpdateProductAsync(int id, ProductCreateDto productDto);
    Task DeleteProductAsync(int id);
}

public class ProductService : IProductService
{
    private readonly IProductRepository _repository;

    public ProductService(IProductRepository repository)
    {
        _repository = repository;
    }

    public async Task<IEnumerable<ProductDto>> GetAllProductsAsync()
    {
        var products = await _repository.GetAllAsync();
        return products.Select(p => MapToDto(p));
    }

    public async Task<ProductDto?> GetProductByIdAsync(int id)
    {
        var product = await _repository.GetByIdAsync(id);
        return product != null ? MapToDto(product) : null;
    }

    public async Task<ProductDto> CreateProductAsync(ProductCreateDto productDto)
    {
        var product = new Product
        {
            Name = productDto.Name,
            Description = productDto.Description,
            Price = productDto.Price,
            ImageUrl = productDto.ImageUrl,
            Category = productDto.Category,
            StockQuantity = productDto.StockQuantity
        };
        var created = await _repository.AddAsync(product);
        return MapToDto(created);
    }

    public async Task UpdateProductAsync(int id, ProductCreateDto productDto)
    {
        var existing = await _repository.GetByIdAsync(id);
        if (existing == null) return;

        existing.Name = productDto.Name;
        existing.Description = productDto.Description;
        existing.Price = productDto.Price;
        existing.ImageUrl = productDto.ImageUrl;
        existing.Category = productDto.Category;
        existing.StockQuantity = productDto.StockQuantity;

        await _repository.UpdateAsync(existing);
    }

    public async Task DeleteProductAsync(int id)
    {
        await _repository.DeleteAsync(id);
    }

    private static ProductDto MapToDto(Product product)
    {
        return new ProductDto
        {
            Id = product.Id,
            Name = product.Name,
            Description = product.Description,
            Price = product.Price,
            ImageUrl = product.ImageUrl,
            Category = product.Category,
            StockQuantity = product.StockQuantity,
            Slug = product.Slug,
            Brand = product.Brand,
            IsFeatured = product.IsFeatured,
            Rating = product.Rating,
            ReviewCount = product.ReviewCount
        };
    }
}
