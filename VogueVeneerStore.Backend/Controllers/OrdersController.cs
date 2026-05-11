using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using VogueVeneerStore.Backend.DTOs;
using VogueVeneerStore.Backend.Models;
using VogueVeneerStore.Backend.Services;

namespace VogueVeneerStore.Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _service;
    private readonly UserManager<IdentityUser> _userManager;

    public OrdersController(IOrderService service, UserManager<IdentityUser> userManager)
    {
        _service = service;
        _userManager = userManager;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Order>>> GetOrders()
    {
        if (User.IsInRole("Admin"))
        {
            return Ok(await _service.GetAllOrdersAsync());
        }
        
        var userId = _userManager.GetUserId(User);
        if (userId == null) return Unauthorized();
        
        return Ok(await _service.GetUserOrdersAsync(userId));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<Order>> GetOrder(int id)
    {
        var order = await _service.GetOrderByIdAsync(id);
        if (order == null) return NotFound();

        var userId = _userManager.GetUserId(User);
        if (!User.IsInRole("Admin") && order.UserId != userId)
        {
            return Forbid();
        }

        return Ok(order);
    }

    [HttpPost]
    public async Task<ActionResult<Order>> CreateOrder([FromBody] CreateOrderRequest request)
    {
        var userId = _userManager.GetUserId(User);
        if (userId == null) return Unauthorized();

        try
        {
            var order = await _service.CreateOrderAsync(userId, request);
            return CreatedAtAction(nameof(GetOrder), new { id = order.Id }, order);
        }
        catch (Exception ex)
        {
            return BadRequest(ex.Message);
        }
    }
}
