using System.Net;
using System.Net.Mail;

namespace VogueVeneerStore.Backend.Services;

public class EmailService
{
    private readonly IConfiguration _configuration;

    public EmailService(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public async Task SendEmailAsync(string to, string subject, string htmlBody)
    {
        try
        {
            var smtpHost = _configuration["Smtp:Host"] ?? "localhost";
            var smtpPort = int.Parse(_configuration["Smtp:Port"] ?? "25");
            var smtpUser = _configuration["Smtp:Username"] ?? "";
            var smtpPass = _configuration["Smtp:Password"] ?? "";
            var fromEmail = _configuration["Smtp:From"] ?? "no-reply@vogueveneer.com";

            using var client = new SmtpClient(smtpHost, smtpPort);
            client.Credentials = new NetworkCredential(smtpUser, smtpPass);
            client.EnableSsl = true;

            var message = new MailMessage
            {
                From = new MailAddress(fromEmail, "VOGUE VENEER"),
                Subject = subject,
                Body = htmlBody,
                IsBodyHtml = true
            };
            message.To.Add(to);

            await client.SendMailAsync(message);
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Email sending failed: {ex.Message}");
        }
    }

    public string GetWelcomeEmailTemplate(string userName)
    {
        return $@"
<!DOCTYPE html>
<html>
<head>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=Inter:wght@400;500&display=swap');
        
        body {{
            margin: 0;
            padding: 0;
            background: #000000;
            font-family: 'Inter', system-ui, sans-serif;
        }}
        
        .container {{
            max-width: 600px;
            margin: 0 auto;
            padding: 40px 20px;
        }}
        
        .header {{
            text-align: center;
            padding: 30px 0;
            border-bottom: 1px solid rgba(251, 191, 36, 0.3);
        }}
        
        .logo {{
            font-family: 'Playfair Display', Georgia, serif;
            font-size: 36px;
            font-weight: 700;
            color: #ffffff;
            letter-spacing: 4px;
        }}
        
        .content {{
            padding: 40px 0;
            text-align: center;
        }}
        
        .title {{
            font-family: 'Playfair Display', Georgia, serif;
            font-size: 28px;
            font-weight: 700;
            color: #fbbf24;
            margin-bottom: 20px;
        }}
        
        .message {{
            font-size: 16px;
            line-height: 1.8;
            color: #ffffff;
            margin-bottom: 30px;
        }}
        
        .cta-button {{
            display: inline-block;
            padding: 16px 40px;
            background: linear-gradient(135deg, #fbbf24 0%, #ea580c 100%);
            color: #000000;
            font-family: 'Inter', system-ui, sans-serif;
            font-size: 14px;
            font-weight: 600;
            text-decoration: none;
            letter-spacing: 2px;
            text-transform: uppercase;
        }}
        
        .footer {{
            text-align: center;
            padding: 30px 0;
            border-top: 1px solid rgba(251, 191, 36, 0.3);
            color: rgba(255, 255, 255, 0.5);
            font-size: 12px;
        }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <div class='logo'>VOGUE</div>
        </div>
        <div class='content'>
            <div class='title'>Welcome to the World of Vogue Veneer, {userName}!</div>
            <p class='message'>
                Your account is active. You can now explore our curated collections and enjoy a seamless luxury shopping experience.
            </p>
            <a href='{_configuration["FrontendUrl"] ?? "http://localhost:8082"}/products' class='cta-button'>Shop Now</a>
        </div>
        <div class='footer'>
            <p>© 2026 VOGUE VENEER. All rights reserved.</p>
        </div>
    </div>
</body>
</html>";
    }

    public string GetOrderConfirmationEmailTemplate(string orderId, decimal totalAmount, List<(string ProductName, int Quantity, decimal Price)> items)
    {
        var itemsHtml = string.Join("", items.Select(item => $@"
            <tr>
                <td style='padding: 12px 0; border-bottom: 1px solid rgba(251,191,36,0.2); color: #fff;'>{item.ProductName}</td>
                <td style='padding: 12px 0; border-bottom: 1px solid rgba(251,191,36,0.2); color: #fff; text-align: center;'>x{item.Quantity}</td>
                <td style='padding: 12px 0; border-bottom: 1px solid rgba(251,191,36,0.2); color: #fbbf24; text-align: right;'>${item.Price:F2}</td>
            </tr>
        "));

        return $@"
<!DOCTYPE html>
<html>
<head>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=Inter:wght@400;500&display=swap');
        
        body {{
            margin: 0;
            padding: 0;
            background: #000000;
            font-family: 'Inter', system-ui, sans-serif;
        }}
        
        .container {{
            max-width: 600px;
            margin: 0 auto;
            padding: 40px 20px;
        }}
        
        .header {{
            text-align: center;
            padding: 30px 0;
            border-bottom: 1px solid rgba(251, 191, 36, 0.3);
        }}
        
        .logo {{
            font-family: 'Playfair Display', Georgia, serif;
            font-size: 36px;
            font-weight: 700;
            color: #ffffff;
            letter-spacing: 4px;
        }}
        
        .content {{
            padding: 40px 0;
        }}
        
        .title {{
            font-family: 'Playfair Display', Georgia, serif;
            font-size: 28px;
            font-weight: 700;
            color: #fbbf24;
            margin-bottom: 20px;
            text-align: center;
        }}
        
        .message {{
            font-size: 16px;
            line-height: 1.8;
            color: #ffffff;
            margin-bottom: 30px;
            text-align: center;
        }}
        
        .order-summary {{
            background: rgba(255,255,255,0.05);
            border: 1px solid rgba(251,191,36,0.2);
            padding: 30px;
            margin-bottom: 30px;
        }}
        
        .order-id {{
            font-size: 14px;
            color: rgba(255,255,255,0.6);
            margin-bottom: 20px;
        }}
        
        .items-table {{
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
        }}
        
        .items-table th {{
            text-align: left;
            font-size: 12px;
            color: rgba(255,255,255,0.5);
            text-transform: uppercase;
            letter-spacing: 1px;
            padding-bottom: 10px;
        }}
        
        .total-row {{
            font-size: 18px;
            font-weight: 700;
            color: #fbbf24;
            text-align: right;
            padding-top: 20px;
        }}
        
        .delivery-info {{
            background: rgba(251,191,36,0.1);
            border: 1px solid rgba(251,191,36,0.3);
            padding: 20px;
            text-align: center;
            margin-bottom: 30px;
        }}
        
        .delivery-text {{
            font-size: 15px;
            color: #ffffff;
        }}
        
        .footer {{
            text-align: center;
            padding: 30px 0;
            border-top: 1px solid rgba(251, 191, 36, 0.3);
            color: rgba(255, 255, 255, 0.5);
            font-size: 12px;
        }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <div class='logo'>VOGUE</div>
        </div>
        <div class='content'>
            <div class='title'>Order Confirmed: Your Vogue Piece is on its way!</div>
            <p class='message'>
                Thank you for your order #{orderId}. We are preparing your items.
            </p>
            
            <div class='order-summary'>
                <div class='order-id'>Order #{orderId}</div>
                <table class='items-table'>
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th style='text-align: center;'>Quantity</th>
                            <th style='text-align: right;'>Price</th>
                        </tr>
                    </thead>
                    <tbody>
                        {itemsHtml}
                    </tbody>
                </table>
                <div class='total-row'>Total: ${totalAmount:F2}</div>
            </div>
            
            <div class='delivery-info'>
                <p class='delivery-text'>
                    Your order will reach you within 3 to 5 business days. Thank you for choosing luxury.
                </p>
            </div>
        </div>
        <div class='footer'>
            <p>© 2026 VOGUE VENEER. All rights reserved.</p>
        </div>
    </div>
</body>
</html>";
    }
}
