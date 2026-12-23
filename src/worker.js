export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return Response.json({
        project: "The Game Changer | Jubilee 3025",
        status: "ok",
        databaseConfigured: Boolean(env.DB)
      });
    }

    return env.ASSETS.fetch(request);
  }
};
