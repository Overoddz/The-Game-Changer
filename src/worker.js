
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/network/status") {
      return Response.json({
        project: "The Game Changer | Jubilee 3025",
        network: "preparing",
        liveConnections: false
      });
    }

    return env.ASSETS.fetch(request);
  }
};
