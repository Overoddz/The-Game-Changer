
import { DurableObject } from "cloudflare:workers";

export class ConnectionRoom extends DurableObject {
  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("WebSocket required", { status: 426 });
    }

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];

    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({
      id: crypto.randomUUID()
    });

    this.broadcast();
    return new Response(null, {
      status: 101,
      webSocket: client
    });
  }

  broadcast() {
    const sockets = this.ctx.getWebSockets();
    const message = JSON.stringify({
      type: "presence",
      count: sockets.length,
      dots: sockets.map(socket =>
        socket.deserializeAttachment()?.id
      ).filter(Boolean)
    });

    for (const socket of sockets) {
      try {
        socket.send(message);
      } catch {}
    }
  }

  webSocketClose(socket, code, reason) {
    try {
      socket.close(code, reason);
    } catch {}
    this.broadcast();
  }

  webSocketError() {
    this.broadcast();
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/network/status") {
      return Response.json({
        network: "presence-backend-prepared",
        liveConnections: false
      });
    }

    if (url.pathname === "/api/network/ws") {
      if (!env.CONNECTION_ROOM) {
        return new Response("Network binding unavailable", {
          status: 503
        });
      }

      const room = env.CONNECTION_ROOM.getByName("jubilee-main");
      return room.fetch(request);
    }

    return env.ASSETS.fetch(request);
  }
};
