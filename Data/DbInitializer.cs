using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using VogueVeneerStore.Backend.Models;

namespace VogueVeneerStore.Backend.Data;

public static class DbInitializer
{
    public static async Task Initialize(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<IdentityUser>>();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();

        await context.Database.MigrateAsync();

        string[] roleNames = { "Admin", "Customer" };
        foreach (var roleName in roleNames)
        {
            if (!await roleManager.RoleExistsAsync(roleName))
            {
                await roleManager.CreateAsync(new IdentityRole(roleName));
            }
        }

        // Seed Admin User
        var adminEmail = "admin@vogueveneer.com";
        var adminUser = await userManager.FindByEmailAsync(adminEmail);
        if (adminUser == null)
        {
            adminUser = new IdentityUser { UserName = adminEmail, Email = adminEmail, EmailConfirmed = true };
            await userManager.CreateAsync(adminUser, "Admin123!");
            await userManager.AddToRoleAsync(adminUser, "Admin");
        }

        if (!context.Categories.Any())
        {
            var categories = new List<Category>
            {
                new Category { Name = "Women's Fashion", Slug = "womens-fashion", ImageUrl = "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800" },
                new Category { Name = "Men's Fashion", Slug = "mens-fashion", ImageUrl = "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800" },
                new Category { Name = "Accessories", Slug = "accessories", ImageUrl = "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=800" }
            };
            await context.Categories.AddRangeAsync(categories);
            await context.SaveChangesAsync();
        }

        if (!context.Products.Any())
        {
            var products = new List<Product>
            {
                new Product
                {
                    Name = "Cashmere Coat",
                    Description = "Premium Italian cashmere coat",
                    Price = 899.99m,
                    ImageUrl = "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=600&q=70",
                    Category = "Fashion",
                    StockQuantity = 15
                },
                new Product
                {
                    Name = "Leather Jacket",
                    Description = "Handcrafted genuine leather jacket",
                    Price = 599.99m,
                    ImageUrl = "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600&q=70",
                    Category = "Fashion",
                    StockQuantity = 20
                },
                new Product
                {
                    Name = "Designer Watch",
                    Description = "Swiss automatic movement with sapphire crystal",
                    Price = 2499.99m,
                    ImageUrl = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=70",
                    Category = "Accessories",
                    StockQuantity = 8
                },
                new Product
                {
                    Name = "Silk Dress",
                    Description = "Pure silk evening dress",
                    Price = 499.99m,
                    ImageUrl = "https://images.unsplash.com/photo-1485579149621-3123dd979885?w=600&q=70",
                    Category = "Fashion",
                    StockQuantity = 12
                },
                new Product
                {
                    Name = "Oxford Shoes",
                    Description = "Classic leather oxfords",
                    Price = 299.99m,
                    ImageUrl = "https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?w=600&q=70",
                    Category = "Footwear",
                    StockQuantity = 25
                },
                new Product
                {
                    Name = "Wool Scarf",
                    Description = "Merino wool scarf",
                    Price = 129.99m,
                    ImageUrl = "https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=600&q=70",
                    Category = "Accessories",
                    StockQuantity = 50
                }
            };

            await context.Products.AddRangeAsync(products);
            await context.SaveChangesAsync();
        }
    }
}
