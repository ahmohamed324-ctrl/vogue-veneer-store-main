using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VogueVeneerStore.Backend.DTOs;
using VogueVeneerStore.Backend.Services;

namespace VogueVeneerStore.Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProductsController : ControllerBase
{
    private readonly IProductService _service;

    public ProductsController(IProductService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<ProductDto>>> GetProducts()
    {
        var products = await _service.GetAllProductsAsync();
        return Ok(products);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<ProductDto>> GetProduct(int id)
    {
        var product = await _service.GetProductByIdAsync(id);
        if (product == null) return NotFound();
        return Ok(product);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ProductDto>> PostProduct(ProductCreateDto productDto)
    {
        var created = await _service.CreateProductAsync(productDto);
        return CreatedAtAction(nameof(GetProduct), new { id = created.Id }, created);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> PutProduct(int id, ProductCreateDto productDto)
    {
        await _service.UpdateProductAsync(id, productDto);
        return NoContent();
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteProduct(int id)
    {
        await _service.DeleteProductAsync(id);
        return NoContent();
    }

    [HttpGet("seed")]
    public async Task<IActionResult> Seed([FromServices] IServiceProvider serviceProvider)
    {
        await Data.DbInitializer.Initialize(serviceProvider);
        return Ok(new { message = "Database seeded successfully" });
    }

    [HttpGet("brands")]
    public IActionResult GetBrands()
    {
        // Return some mock brands to satisfy the frontend request
        return Ok(new[] { 
            new { id = 1, name = "Vogue Elite" },
            new { id = 2, name = "Luxe Veneer" },
            new { id = 3, name = "Modern Craft" }
        });
    }
}
