import * as signalR from "@microsoft/signalr";

let renderConnection:       signalR.HubConnection | null = null;
let notificationConnection: signalR.HubConnection | null = null;

function buildConnection(url: string, token: string) {
  return new signalR.HubConnectionBuilder()
    .withUrl(url, {
      accessTokenFactory: () => token,
      transport:          signalR.HttpTransportType.WebSockets
    })
    .withAutomaticReconnect()
    .configureLogging(signalR.LogLevel.Warning)
    .build();
}

export async function startRenderHub(token: string, onProgress: (data: any) => void,
  onComplete: (data: any) => void, onFailed: (data: any) => void) {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") ?? "http://localhost:5000";
  renderConnection = buildConnection(`${baseUrl}/hubs/render`, token);

  renderConnection.on("RenderProgress",  onProgress);
  renderConnection.on("RenderCompleted", onComplete);
  renderConnection.on("RenderFailed",    onFailed);

  await renderConnection.start();
  return renderConnection;
}

export async function subscribeToJob(jobId: string) {
  await renderConnection?.invoke("SubscribeToJob", jobId);
}

export async function startNotificationHub(token: string, onNotification: (data: any) => void) {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") ?? "http://localhost:5000";
  notificationConnection = buildConnection(`${baseUrl}/hubs/notifications`, token);
  notificationConnection.on("Notification", onNotification);
  await notificationConnection.start();
}

export async function stopHubs() {
  await Promise.all([
    renderConnection?.stop(),
    notificationConnection?.stop()
  ]);
}
