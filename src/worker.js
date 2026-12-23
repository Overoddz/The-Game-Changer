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
if (url.pathname === "/api/listings") {
  if (request.method !== "GET") {
    return Response.json(
      { error: "Method not allowed" },
      { status: 405 }
    );
  }

  if (!env.DB) {
    return Response.json(
      { error: "Database unavailable" },
      { status: 503 }
    );
  }

  try {
    const result = await env.DB.prepare(`
      SELECT id, seller_id, title, description,
             category, image_url, price_cents,
             currency, listing_type
      FROM marketplace_listings
      WHERE status = 'published'
      ORDER BY created_at DESC
      LIMIT 50
    `).all();

    return Response.json({
      listings: result.results
    });
  } catch (error) {
    return Response.json(
      { error: "Unable to load listings" },
      { status: 500 }
    );
  }
}
    return env.ASSETS.fetch(request);
  }
};
