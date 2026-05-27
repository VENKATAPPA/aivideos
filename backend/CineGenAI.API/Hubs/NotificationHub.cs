using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace CineGenAI.API.Hubs;

[Authorize]
public class NotificationHub : Hub
{
    public override async Task OnConnectedAsync()
    {
        var userId = Context.User!.GetUserId().ToString();
        await Groups.AddToGroupAsync(Context.ConnectionId, $"notify-{userId}");
        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var userId = Context.User!.GetUserId().ToString();
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"notify-{userId}");
        await base.OnDisconnectedAsync(exception);
    }
}

public class NotificationBroadcaster
{
    private readonly IHubContext<NotificationHub> _hub;

    public NotificationBroadcaster(IHubContext<NotificationHub> hub) => _hub = hub;

    public async Task SendAsync(Guid userId, object notification)
    {
        await _hub.Clients.Group($"notify-{userId}").SendAsync("Notification", notification);
    }
}
