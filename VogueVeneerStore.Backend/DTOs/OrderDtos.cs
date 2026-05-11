namespace VogueVeneerStore.Backend.DTOs;

public class CreateOrderRequest
{
    public decimal TotalAmount { get; set; }
    public string? FullName { get; set; }
    public string? Phone { get; set; }
    public string? ShippingAddress { get; set; }
    public string? PaymentMethod { get; set; }
    public string? PaymentStatus { get; set; }
    public string? TransactionId { get; set; }
    public List<OrderItemRequest> Items { get; set; } = new();
}

public class OrderItemRequest
{
    public int ProductId { get; set; }
    public int Quantity { get; set; }
}
