using CineGenAI.Core.Interfaces;

namespace CineGenAI.API.Middleware;

public class AuditLoggingMiddleware
{
    private readonly RequestDelegate _next;

    public AuditLoggingMiddleware(RequestDelegate next) => _next = next;

    public async Task InvokeAsync(HttpContext ctx, IAuditLogService audit)
    {
        await _next(ctx);

        // Only audit mutating operations
        if (ctx.Request.Method is "POST" or "PUT" or "PATCH" or "DELETE")
        {
            Guid? userId = ctx.User?.Identity?.IsAuthenticated == true
                ? ctx.User.GetUserId()
                : null;

            await audit.LogAsync(new()
            {
                UserId         = userId,
                Action         = $"{ctx.Request.Method} {ctx.Request.Path}",
                IpAddress      = ctx.Connection.RemoteIpAddress?.ToString(),
                UserAgent      = ctx.Request.Headers.UserAgent.ToString(),
                RequestPath    = ctx.Request.Path,
                ResponseStatus = ctx.Response.StatusCode,
                IsSuccess      = ctx.Response.StatusCode < 400
            });
        }
    }
}
