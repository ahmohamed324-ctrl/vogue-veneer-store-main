using VogueVeneerStore.Backend.DTOs;
using VogueVeneerStore.Backend.Interfaces;
using VogueVeneerStore.Backend.Models;

namespace VogueVeneerStore.Backend.Services;

public interface IOrderService
{
    Task<IEnumerable<Order>> GetAllOrdersAsync();
    Task<IEnumerable<Order>> GetUserOrdersAsync(string userId);
    Task<Order?> GetOrderByIdAsync(int id);
    Task<Order> CreateOrderAsync(string userId, CreateOrderRequest request);
}

public class OrderService : IOrderService
{
    private readonly IOrderRepository _repository;
    private readonly IProductRepository _productRepository;

    public OrderService(IOrderRepository repository, IProductRepository productRepository)
    {
        _repository = repository;
        _productRepository = productRepository;
    }

    public async Task<IEnumerable<Order>> GetAllOrdersAsync()
    {
        return await _repository.GetAllAsync();
    }

    public async Task<IEnumerable<Order>> GetUserOrdersAsync(string userId)
    {
        return await _repository.GetByUserIdAsync(userId);
    }

    public async Task<Order?> GetOrderByIdAsync(int id)
    {
        return await _repository.GetByIdAsync(id);
    }

    public async Task<Order> CreateOrderAsync(string userId, CreateOrderRequest request)
    {
        var order = new Order
        {
            UserId = userId,
            OrderDate = DateTime.UtcNow,
            Status = "received", // Match frontend initial status
            TotalAmount = request.TotalAmount,
            FullName = request.FullName,
            Phone = request.Phone,
            ShippingAddress = request.ShippingAddress,
            PaymentMethod = request.PaymentMethod,
            PaymentStatus = request.PaymentStatus,
            TransactionId = request.TransactionId,
            OrderItems = new List<OrderItem>()
        };

        foreach (var item in request.Items)
        {
            var product = await _productRepository.GetByIdAsync(item.ProductId);
            if (product == null) throw new Exception($"Product {item.ProductId} not found");

            order.OrderItems.Add(new OrderItem
            {
                ProductId = item.ProductId,
                Quantity = item.Quantity,
                Price = product.Price
            });

            product.StockQuantity -= item.Quantity;
            await _productRepository.UpdateAsync(product);
        }

        return await _repository.AddAsync(order);
    }
}
