using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace CineGenAI.API.Hubs;

[Authorize]
public class RenderProgressHub : Hub
{
    private readonly ILogger<RenderProgressHub> _logger;

    public RenderProgressHub(ILogger<RenderProgressHub> logger) => _logger = logger;

    public override async Task OnConnectedAsync()
    {
        var userId = Context.User!.GetUserId().ToString();
        await Groups.AddToGroupAsync(Context.ConnectionId, $"user-{userId}");
        _logger.LogInformation("User {UserId} connected to RenderProgressHub", userId);
        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var userId = Context.User!.GetUserId().ToString();
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"user-{userId}");
        await base.OnDisconnectedAsync(exception);
    }

    public async Task SubscribeToJob(string jobId)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, $"job-{jobId}");
    }

    public async Task UnsubscribeFromJob(string jobId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"job-{jobId}");
    }
}

// Helper service to send updates from the render pipeline
public class RenderProgressNotifier
{
    private readonly IHubContext<RenderProgressHub> _hub;

    public RenderProgressNotifier(IHubContext<RenderProgressHub> hub) => _hub = hub;

    public async Task SendProgressAsync(Guid jobId, Guid userId, RenderProgressDto progress)
    {
        await Task.WhenAll(
            _hub.Clients.Group($"job-{jobId}").SendAsync("RenderProgress", progress),
            _hub.Clients.Group($"user-{userId}").SendAsync("RenderProgress", progress)
        );
    }

    public async Task SendCompletedAsync(Guid jobId, Guid userId, RenderCompleteDto result)
    {
        await Task.WhenAll(
            _hub.Clients.Group($"job-{jobId}").SendAsync("RenderCompleted", result),
            _hub.Clients.Group($"user-{userId}").SendAsync("RenderCompleted", result)
        );
    }

    public async Task SendFailedAsync(Guid jobId, Guid userId, string error)
    {
        await Task.WhenAll(
            _hub.Clients.Group($"job-{jobId}").SendAsync("RenderFailed", new { jobId, error }),
            _hub.Clients.Group($"user-{userId}").SendAsync("RenderFailed", new { jobId, error })
        );
    }
}

public record RenderProgressDto(
    Guid   JobId,
    int    ProgressPercent,
    string CurrentStep,
    int    EstimatedSecondsRemaining
);

public record RenderCompleteDto(
    Guid   JobId,
    string OutputUrl,
    int    DurationSeconds
);
