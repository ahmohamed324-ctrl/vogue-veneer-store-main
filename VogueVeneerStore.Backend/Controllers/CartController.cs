using Microsoft.AspNetCore.Mvc;
using VogueVeneerStore.Backend.DTOs;
using VogueVeneerStore.Backend.Services;

namespace VogueVeneerStore.Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CartController : ControllerBase
{
    private readonly ICartService _cartService;

    public CartController(ICartService cartService)
    {
        _cartService = cartService;
    }

    [HttpGet]
    public async Task<ActionResult<List<CartItemDto>>> GetCart()
    {
        var cart = await _cartService.GetCartAsync();
        return Ok(cart);
    }

    [HttpPost("add")]
    public async Task<ActionResult<List<CartItemDto>>> AddToCart([FromBody] AddToCartDto item)
    {
        var cart = await _cartService.AddToCartAsync(item);
        return Ok(cart);
    }

    [HttpPut("update")]
    public async Task<ActionResult<List<CartItemDto>>> UpdateCartItem([FromBody] AddToCartDto item)
    {
        var cart = await _cartService.UpdateCartItemAsync(item);
        return Ok(cart);
    }

    [HttpDelete("remove/{productId}")]
    public async Task<ActionResult<List<CartItemDto>>> RemoveFromCart(int productId)
    {
        var cart = await _cartService.RemoveFromCartAsync(productId);
        return Ok(cart);
    }

    [HttpDelete("clear")]
    public async Task<IActionResult> ClearCart()
    {
        await _cartService.ClearCartAsync();
        return Ok();
    }
}
