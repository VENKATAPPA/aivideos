using System.Net;
using System.Text.Json;

namespace CineGenAI.API.Middleware;

public class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next   = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext ctx)
    {
        try
        {
            await _next(ctx);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception on {Path}", ctx.Request.Path);
            await HandleAsync(ctx, ex);
        }
    }

    private static async Task HandleAsync(HttpContext ctx, Exception ex)
    {
        var (status, title) = ex switch
        {
            UnauthorizedAccessException => (HttpStatusCode.Forbidden,       "Access denied"),
            KeyNotFoundException        => (HttpStatusCode.NotFound,         "Resource not found"),
            InvalidOperationException   => (HttpStatusCode.BadRequest,       ex.Message),
            _                           => (HttpStatusCode.InternalServerError, "An unexpected error occurred")
        };

        ctx.Response.ContentType = "application/json";
        ctx.Response.StatusCode  = (int)status;

        var body = JsonSerializer.Serialize(new
        {
            title,
            status   = (int)status,
            traceId  = ctx.TraceIdentifier
        });

        await ctx.Response.WriteAsync(body);
    }
}
