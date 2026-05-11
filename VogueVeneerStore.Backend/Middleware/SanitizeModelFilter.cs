//using Ganss.XSS;
using System.Reflection;

namespace VogueVeneerStore.Backend.Middleware;

public class SanitizeModelFilter : Microsoft.AspNetCore.Mvc.Filters.IAsyncActionFilter
{
    //private readonly HtmlSanitizer _sanitizer;

    public SanitizeModelFilter()
    {
        //_sanitizer = new HtmlSanitizer();
        //_sanitizer.AllowedSchemes.Add("data");
    }

    public async Task OnActionExecutionAsync(Microsoft.AspNetCore.Mvc.Filters.ActionExecutingContext context, Microsoft.AspNetCore.Mvc.Filters.ActionExecutionDelegate next)
    {
        foreach (var arg in context.ActionArguments.Values)
        {
            if (arg == null) continue;
            SanitizeObject(arg);
        }

        await next();
    }

    private void SanitizeObject(object obj)
    {
        var stringProps = obj.GetType().GetProperties(BindingFlags.Public | BindingFlags.Instance)
            .Where(p => p.CanRead && p.CanWrite && p.PropertyType == typeof(string) && p.GetIndexParameters().Length == 0);

        foreach (var prop in stringProps)
        {
            var val = (string?)prop.GetValue(obj);
            if (val != null)
            {
                //var cleaned = _sanitizer.Sanitize(val);
                //prop.SetValue(obj, cleaned);
            }
        }

        // sanitize nested objects
        var complexProps = obj.GetType().GetProperties(BindingFlags.Public | BindingFlags.Instance)
            .Where(p => p.CanRead && p.PropertyType.IsClass && p.PropertyType != typeof(string) && p.GetIndexParameters().Length == 0);
        foreach (var prop in complexProps)
        {
            var nested = prop.GetValue(obj);
            if (nested != null) SanitizeObject(nested);
        }
    }
}
