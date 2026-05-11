using System.Text.Json;
using VogueVeneerStore.Backend.DTOs;
using VogueVeneerStore.Backend.Interfaces;

namespace VogueVeneerStore.Backend.Services;

public interface ICartService
{
    Task<List<CartItemDto>> GetCartAsync();
    Task<List<CartItemDto>> AddToCartAsync(AddToCartDto item);
    Task<List<CartItemDto>> UpdateCartItemAsync(AddToCartDto item);
    Task<List<CartItemDto>> RemoveFromCartAsync(int productId);
    Task ClearCartAsync();
}

public class CartService : ICartService
{
    private readonly IHttpContextAccessor _httpContextAccessor;
    private readonly IProductRepository _productRepository;
    private const string CartSessionKey = "ShoppingCart";

    public CartService(IHttpContextAccessor httpContextAccessor, IProductRepository productRepository)
    {
        _httpContextAccessor = httpContextAccessor;
        _productRepository = productRepository;
    }

    public async Task<List<CartItemDto>> GetCartAsync()
    {
        var cart = GetCartFromSession();
        return await EnrichCartItems(cart);
    }

    public async Task<List<CartItemDto>> AddToCartAsync(AddToCartDto itemDto)
    {
        var cart = GetCartFromSession();
        var existingItem = cart.FirstOrDefault(i => i.ProductId == itemDto.ProductId);
        if (existingItem != null)
            existingItem.Quantity += itemDto.Quantity;
        else
            cart.Add(new CartItemInternal { ProductId = itemDto.ProductId, Quantity = itemDto.Quantity });
        
        SaveCartToSession(cart);
        return await EnrichCartItems(cart);
    }

    public async Task<List<CartItemDto>> UpdateCartItemAsync(AddToCartDto itemDto)
    {
        var cart = GetCartFromSession();
        var existingItem = cart.FirstOrDefault(i => i.ProductId == itemDto.ProductId);
        if (existingItem != null)
        {
            existingItem.Quantity = itemDto.Quantity;
            SaveCartToSession(cart);
        }
        return await EnrichCartItems(cart);
    }

    public async Task<List<CartItemDto>> RemoveFromCartAsync(int productId)
    {
        var cart = GetCartFromSession();
        var itemToRemove = cart.FirstOrDefault(i => i.ProductId == productId);
        if (itemToRemove != null)
        {
            cart.Remove(itemToRemove);
            SaveCartToSession(cart);
        }
        return await EnrichCartItems(cart);
    }

    public async Task ClearCartAsync()
    {
        _httpContextAccessor.HttpContext?.Session.Remove(CartSessionKey);
    }

    private List<CartItemInternal> GetCartFromSession()
    {
        var session = _httpContextAccessor.HttpContext?.Session;
        var sessionCart = session?.GetString(CartSessionKey);
        if (string.IsNullOrEmpty(sessionCart))
            return new List<CartItemInternal>();
        return JsonSerializer.Deserialize<List<CartItemInternal>>(sessionCart) ?? new List<CartItemInternal>();
    }

    private void SaveCartToSession(List<CartItemInternal> cart)
    {
        var session = _httpContextAccessor.HttpContext?.Session;
        session?.SetString(CartSessionKey, JsonSerializer.Serialize(cart));
    }

    private async Task<List<CartItemDto>> EnrichCartItems(List<CartItemInternal> cart)
    {
        var enrichedCart = new List<CartItemDto>();
        foreach (var item in cart)
        {
            var product = await _productRepository.GetByIdAsync(item.ProductId);
            if (product != null)
            {
                enrichedCart.Add(new CartItemDto
                {
                    ProductId = item.ProductId,
                    ProductName = product.Name,
                    Quantity = item.Quantity,
                    Price = product.Price,
                    ImageUrl = product.ImageUrl
                });
            }
        }
        return enrichedCart;
    }

    private class CartItemInternal
    {
        public int ProductId { get; set; }
        public int Quantity { get; set; }
    }
}
