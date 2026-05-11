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

        // Clear existing data to ensure new fields are populated in development
        context.Products.RemoveRange(context.Products);
        context.Categories.RemoveRange(context.Categories);
        await context.SaveChangesAsync();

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
                    Slug = "cashmere-coat",
                    Description = "Premium Italian cashmere coat in camel beige",
                    Price = 899.99m,
                    ImageUrl = "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=800",
                    Category = "Women's Fashion",
                    Brand = "Vogue Elite",
                    IsFeatured = true,
                    Rating = 4.8,
                    ReviewCount = 42,
                    StockQuantity = 15
                },
                new Product
                {
                    Name = "Leather Jacket",
                    Slug = "leather-jacket",
                    Description = "Handcrafted genuine leather jacket, slim fit",
                    Price = 599.99m,
                    ImageUrl = "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800",
                    Category = "Men's Fashion",
                    Brand = "Urban Vogue",
                    IsFeatured = true,
                    Rating = 4.7,
                    ReviewCount = 85,
                    StockQuantity = 20
                },
                new Product
                {
                    Name = "Designer Watch",
                    Slug = "designer-watch",
                    Description = "Swiss automatic movement with sapphire crystal",
                    Price = 2499.99m,
                    ImageUrl = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800",
                    Category = "Accessories",
                    Brand = "Veneer Time",
                    IsFeatured = true,
                    Rating = 4.9,
                    ReviewCount = 12,
                    StockQuantity = 8
                },
                new Product
                {
                    Name = "Silk Dress",
                    Slug = "silk-dress",
                    Description = "Pure silk evening dress in emerald green",
                    Price = 499.99m,
                    ImageUrl = "https://images.unsplash.com/photo-1485579149621-3123dd979885?w=800",
                    Category = "Women's Fashion",
                    Brand = "Silk & Satin",
                    IsFeatured = false,
                    Rating = 4.6,
                    ReviewCount = 28,
                    StockQuantity = 12
                },
                new Product
                {
                    Name = "Oxford Shoes",
                    Slug = "oxford-shoes",
                    Description = "Classic handcrafted leather oxfords",
                    Price = 299.99m,
                    ImageUrl = "https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?w=800",
                    Category = "Men's Fashion",
                    Brand = "Step Luxe",
                    IsFeatured = false,
                    Rating = 4.5,
                    ReviewCount = 56,
                    StockQuantity = 25
                },
                new Product
                {
                    Name = "Wool Scarf",
                    Slug = "wool-scarf",
                    Description = "Premium Merino wool scarf, charcoal gray",
                    Price = 129.99m,
                    ImageUrl = "https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?w=800",
                    Category = "Accessories",
                    Brand = "Cozy Veneer",
                    IsFeatured = false,
                    Rating = 4.4,
                    ReviewCount = 31,
                    StockQuantity = 50
                },
                new Product
                {
                    Name = "Luxury Sunglasses",
                    Slug = "luxury-sunglasses",
                    Description = "Polarized UV400 aviator sunglasses with gold frames",
                    Price = 199.99m,
                    ImageUrl = "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800",
                    Category = "Accessories",
                    Brand = "Vogue Optics",
                    IsFeatured = true,
                    Rating = 4.9,
                    ReviewCount = 110,
                    StockQuantity = 30
                },
                new Product
                {
                    Name = "Velvet Blazer",
                    Slug = "velvet-blazer",
                    Description = "Premium Italian velvet tailored blazer in royal navy",
                    Price = 349.99m,
                    ImageUrl = "https://images.unsplash.com/photo-1598808503744-44d88e534c03?w=800",
                    Category = "Men's Fashion",
                    Brand = "Vogue Elite",
                    IsFeatured = false,
                    Rating = 4.7,
                    ReviewCount = 18,
                    StockQuantity = 10
                },
                new Product
                {
                    Name = "Pearl Necklace",
                    Slug = "pearl-necklace",
                    Description = "Freshwater cultured pearl necklace with 18k gold clasp",
                    Price = 599.99m,
                    ImageUrl = "https://images.unsplash.com/photo-1611085507273-298a280453d0?w=800",
                    Category = "Accessories",
                    Brand = "Veneer Jewels",
                    IsFeatured = true,
                    Rating = 5.0,
                    ReviewCount = 45,
                    StockQuantity = 5
                },
                new Product
                {
                    Name = "Floral Maxi Dress",
                    Slug = "floral-maxi-dress",
                    Description = "Elegant silk floral maxi dress for summer evenings",
                    Price = 389.99m,
                    ImageUrl = "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=800",
                    Category = "Women's Fashion",
                    Brand = "Silk & Satin",
                    IsFeatured = true,
                    Rating = 4.8,
                    ReviewCount = 34,
                    StockQuantity = 12
                },
                new Product
                {
                    Name = "Silk Blouse",
                    Slug = "silk-blouse",
                    Description = "Pure silk blouse in ivory white",
                    Price = 249.99m,
                    ImageUrl = "https://images.unsplash.com/photo-1551163943-3f6a855d1153?w=800",
                    Category = "Women's Fashion",
                    Brand = "Vogue Elite",
                    IsFeatured = false,
                    Rating = 4.6,
                    ReviewCount = 21,
                    StockQuantity = 18
                },
                new Product
                {
                    Name = "Tailored Suit",
                    Slug = "tailored-suit",
                    Description = "Three-piece tailored wool suit in navy blue",
                    Price = 1299.99m,
                    ImageUrl = "https://images.unsplash.com/photo-1594932224491-9941966b9d17?w=800",
                    Category = "Men's Fashion",
                    Brand = "Vogue Elite",
                    IsFeatured = true,
                    Rating = 4.9,
                    ReviewCount = 15,
                    StockQuantity = 5
                },
                new Product
                {
                    Name = "Leather Wallet",
                    Slug = "leather-wallet",
                    Description = "Handcrafted italian leather bifold wallet",
                    Price = 89.99m,
                    ImageUrl = "https://images.unsplash.com/photo-1627123424574-724758594e93?w=800",
                    Category = "Accessories",
                    Brand = "Urban Vogue",
                    IsFeatured = false,
                    Rating = 4.7,
                    ReviewCount = 52,
                    StockQuantity = 40
                },
                new Product
                {
                    Name = "Gold Ring",
                    Slug = "gold-ring",
                    Description = "18k solid gold minimalist band",
                    Price = 449.99m,
                    ImageUrl = "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=800",
                    Category = "Accessories",
                    Brand = "Veneer Jewels",
                    IsFeatured = false,
                    Rating = 4.9,
                    ReviewCount = 28,
                    StockQuantity = 10
                }
            };

            await context.Products.AddRangeAsync(products);
            await context.SaveChangesAsync();
        }
    }
}
