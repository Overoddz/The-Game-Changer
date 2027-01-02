import { getCJProducts, getCJAccessToken } from "./cj-dropshipping.js";
import {
  hashPassword,
  verifyPassword,
  createSessionToken,
  hashSessionToken
} from "./auth.js";

let cjTokenCache = null;
let cjTokenExpiry = 0;
let cjTokenRequest = null;

async function getCachedCJToken(env) {
  if (!env.CJ_API_KEY) {
    throw new Error("CJ API key is not configured");
  }

  if (cjTokenCache && Date.now() < cjTokenExpiry) {
    return cjTokenCache;
  }

  if (!cjTokenRequest) {
    cjTokenRequest = getCJAccessToken(env.CJ_API_KEY)
      .then(data => {
        cjTokenCache = data.accessToken;
        const expiry = Date.parse(data.accessTokenExpiryDate);
        cjTokenExpiry = Number.isFinite(expiry)
          ? expiry - 86400000
          : Date.now() + 3600000;
        return cjTokenCache;
      })
      .finally(() => {
        cjTokenRequest = null;
      });
  }

  return cjTokenRequest;
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return Response.json({
        project: "The Game Changer | Jubilee 3025",
        status: "ok",
        databaseConfigured: Boolean(env.DB)
      });
    }if (url.pathname === "/api/cj/products") {
  if (request.method !== "GET") {
    return Response.json(
      { error: "Method not allowed" },
      { status: 405 }
    );
  }

  if (!env.CJ_API_KEY) {
    return Response.json(
      { error: "CJ integration not configured" },
      { status: 503 }
    );
  }

  try {
   const accessToken = await getCachedCJToken(env);
const products = await getCJProducts(
  accessToken,
  { page: 1, size: 10 }
);

    return Response.json({ products });
  } catch (error) {
    console.error("CJ product request failed");
    return Response.json(
      { error: "CJ products temporarily unavailable" },
      { status: 502 }
    );
  }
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
}if (url.pathname === "/api/auth/register") {
  if (request.method !== "POST") {
    return Response.json(
      { error: "Method not allowed" },
      { status: 405 }
    );
  }

  // Registration stays disabled until security testing.
  if (env.REGISTRATION_ENABLED !== "true") {
    return Response.json(
      { error: "Registration not enabled" },
      { status: 503 }
    );
  }

  if (!env.DB) {
    return Response.json(
      { error: "Database unavailable" },
      { status: 503 }
    );
  }

  const origin = request.headers.get("Origin");
  if (origin !== url.origin) {
    return Response.json(
      { error: "Forbidden" },
      { status: 403 }
    );
  }

  if (
    !request.headers.get("Content-Type")
      ?.toLowerCase().startsWith("application/json")
  ) {
    return Response.json(
      { error: "JSON required" },
      { status: 415 }
    );
  }

  let data;
  try {
    const raw = await request.text();
    if (raw.length > 4096) {
      return Response.json(
        { error: "Request too large" },
        { status: 413 }
      );
    }
    data = JSON.parse(raw);
  } catch {
    return Response.json(
      { error: "Invalid JSON" },
      { status: 400 }
    );
  }

  const email = typeof data?.email === "string"
    ? data.email.trim().toLowerCase()
    : "";

  const password = data?.password;

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 128
  ) {
    return Response.json(
      { error: "Invalid registration details" },
      { status: 400 }
    );
  }

  try {
    const id = crypto.randomUUID();
    const passwordHash = await hashPassword(password);

    await env.DB.prepare(`
      INSERT INTO users (id, email, password_hash)
      VALUES (?, ?, ?)
    `).bind(id, email, passwordHash).run();

    return Response.json(
      { registered: true },
      { status: 201 }
    );
  } catch {
    return Response.json(
      { error: "Registration could not be completed" },
      { status: 409 }
    );
  }
}if (url.pathname === "/api/auth/login") {
  if (request.method !== "POST") {
    return Response.json(
      { error: "Method not allowed" },
      { status: 405 }
    );
  }

  if (env.LOGIN_ENABLED !== "true") {
    return Response.json(
      { error: "Login not enabled" },
      { status: 503 }
    );
  }

 if (!env.DB) {
  return Response.json(
    { error: "Database unavailable" },
    { status: 503 }
  );
}

const origin = request.headers.get("Origin");
if (origin !== url.origin) {
  return Response.json(
    { error: "Forbidden" },
    { status: 403 }
  );
}

if (
  !request.headers.get("Content-Type")
    ?.toLowerCase().startsWith("application/json")
) {
  return Response.json(
    { error: "JSON required" },
    { status: 415 }
  );
}

let data;
try {
  const raw = await request.text();

  if (raw.length > 4096) {
    return Response.json(
      { error: "Request too large" },
      { status: 413 }
    );
  }

  data = JSON.parse(raw);
} catch {
  return Response.json(
    { error: "Invalid JSON" },
    { status: 400 }
  );
}

const email = typeof data?.email === "string"
  ? data.email.trim().toLowerCase()
  : "";

const password = data?.password;

if (
  email.length > 254 ||
  !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
  typeof password !== "string" ||
  password.length < 1 ||
  password.length > 128
) {
  return Response.json(
    { error: "Invalid login details" },
    { status: 400 }
  );
}

try {
  const user = await env.DB.prepare(`
    SELECT id, password_hash, status
    FROM users
    WHERE email = ?
    LIMIT 1
  `).bind(email).first();

  const valid = user?.status === "active" &&
    await verifyPassword(password, user.password_hash);

  if (!valid) {
    return Response.json(
      { error: "Invalid email or password" },
      { status: 401 }
    );
  }

const token = createSessionToken();
const tokenHash = await hashSessionToken(token);
const sessionId = crypto.randomUUID();

const expiresAt = new Date(
  Date.now() + 7 * 24 * 60 * 60 * 1000
).toISOString();

await env.DB.prepare(`
  INSERT INTO user_sessions
    (id, user_id, token_hash, expires_at)
  VALUES (?, ?, ?, ?)
`).bind(
  sessionId,
  user.id,
  tokenHash,
  expiresAt
).run();

return Response.json(
  { authenticated: true },
  {
    headers: {
      "Set-Cookie":
        `jubilee_session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=604800`,
      "Cache-Control": "no-store"
    }
  }
);
} catch {
  return Response.json(
    { error: "Login unavailable" },
    { status: 503 }
  );
}
}if (url.pathname === "/api/auth/me") {
  if (request.method !== "GET") {
    return Response.json(
      { error: "Method not allowed" },
      { status: 405 }
    );
  }

  const headers = { "Cache-Control": "no-store" };

  if (!env.DB) {
    return Response.json(
      { error: "Database unavailable" },
      { status: 503, headers }
    );
  }

  const cookies = request.headers.get("Cookie") || "";
  const token = cookies.split(";")
    .map(part => part.trim())
    .find(part => part.startsWith("jubilee_session="))
    ?.slice("jubilee_session=".length);

  if (!token || !/^[0-9a-f]{64}$/.test(token)) {
    return Response.json(
      { authenticated: false },
      { status: 401, headers }
    );
  }

  try {
    const tokenHash = await hashSessionToken(token);

    const session = await env.DB.prepare(`
      SELECT u.id, u.display_name, u.membership_tier
      FROM user_sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?
        AND s.revoked_at IS NULL
        AND julianday(s.expires_at) > julianday('now')
        AND u.status = 'active'
      LIMIT 1
    `).bind(tokenHash).first();

    if (!session) {
      return Response.json(
        { authenticated: false },
        { status: 401, headers }
      );
    }

    return Response.json({
      authenticated: true,
      user: {
        id: session.id,
        displayName: session.display_name,
        membershipTier: session.membership_tier
      }
    }, { headers });
  } catch {
    return Response.json(
      { error: "Session validation unavailable" },
      { status: 503, headers }
    );
  }
}if (url.pathname === "/api/auth/logout") {
  if (request.method !== "POST") {
    return Response.json(
      { error: "Method not allowed" },
      { status: 405 }
    );
  }

  const headers = {
    "Cache-Control": "no-store",
    "Set-Cookie":
      "jubilee_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"
  };

  if (request.headers.get("Origin") !== url.origin) {
    return Response.json(
      { error: "Forbidden" },
      { status: 403 }
    );
  }

  if (!env.DB) {
    return Response.json(
      { error: "Database unavailable" },
      { status: 503 }
    );
  }

  const cookie = (request.headers.get("Cookie") || "")
    .split(";")
    .map(part => part.trim())
    .find(part => part.startsWith("jubilee_session="));

  const token = cookie?.slice("jubilee_session=".length);

  if (token && /^[0-9a-f]{64}$/.test(token)) {
    try {
      const tokenHash = await hashSessionToken(token);

      await env.DB.prepare(`
        UPDATE user_sessions
        SET revoked_at = CURRENT_TIMESTAMP
        WHERE token_hash = ?
          AND revoked_at IS NULL
      `).bind(tokenHash).run();
    } catch {
      return Response.json(
        { error: "Logout unavailable" },
        { status: 503 }
      );
    }
  }

  return Response.json(
    { loggedOut: true },
    { headers }
  );
}if (url.pathname === "/api/saved-listings") {
  if (!["GET", "POST", "DELETE"].includes(request.method)) {
    return Response.json(
      { error: "Method not allowed" },
      { status: 405 }
    );
  }

  // Keep bookmarks disabled until authentication
  // and ownership checks have passed testing.
  if (env.SAVED_LISTINGS_ENABLED !== "true") {
    return Response.json(
      { error: "Saved listings not enabled" },
      { status: 503 }
    );
  }

  if (!env.DB) {
  return Response.json(
    { error: "Database unavailable" },
    { status: 503 }
  );
}

const cookie = (request.headers.get("Cookie") || "")
  .split(";")
  .map(part => part.trim())
  .find(part => part.startsWith("jubilee_session="));

const token = cookie?.slice("jubilee_session=".length);

if (!token || !/^[0-9a-f]{64}$/.test(token)) {
  return Response.json(
    { error: "Authentication required" },
    { status: 401 }
  );
}

try {
  const tokenHash = await hashSessionToken(token);

  const user = await env.DB.prepare(`
    SELECT u.id
    FROM user_sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ?
      AND s.revoked_at IS NULL
      AND julianday(s.expires_at) > julianday('now')
      AND u.status = 'active'
    LIMIT 1
  `).bind(tokenHash).first();

  if (!user) {
    return Response.json(
      { error: "Authentication required" },
      { status: 401 }
    );
  }

  if (request.method === "GET") {
  const result = await env.DB.prepare(`
    SELECT
      l.id,
      l.title,
      l.description,
      l.category,
      l.image_url,
      l.price_cents,
      l.currency,
      s.saved_at
    FROM saved_listings s
    JOIN marketplace_listings l
      ON l.id = s.listing_id
    WHERE s.user_id = ?
      AND l.status = 'published'
    ORDER BY s.saved_at DESC
    LIMIT 100
  `).bind(user.id).all();

  return Response.json(
    { listings: result.results },
    { headers: { "Cache-Control": "no-store" } }
  );
}

// Protect bookmark changes against cross-site requests.
if (request.headers.get("Origin") !== url.origin) {
  return Response.json(
    { error: "Forbidden" },
    { status: 403 }
  );
}

if (
  !request.headers.get("Content-Type")
    ?.toLowerCase().startsWith("application/json")
) {
  return Response.json(
    { error: "JSON required" },
    { status: 415 }
  );
}

let data;
try {
  const raw = await request.text();

  if (raw.length > 2048) {
    return Response.json(
      { error: "Request too large" },
      { status: 413 }
    );
  }

  data = JSON.parse(raw);
} catch {
  return Response.json(
    { error: "Invalid JSON" },
    { status: 400 }
  );
}

const listingId = data?.listingId;

if (
  typeof listingId !== "string" ||
  !/^[a-zA-Z0-9_-]{1,100}$/.test(listingId)
) {
  return Response.json(
    { error: "Invalid listing ID" },
    { status: 400 }
  );
}

if (request.method === "POST") {
  const listing = await env.DB.prepare(`
    SELECT id FROM marketplace_listings
    WHERE id = ? AND status = 'published'
  `).bind(listingId).first();

  if (!listing) {
    return Response.json(
      { error: "Listing not found" },
      { status: 404 }
    );
  }

  await env.DB.prepare(`
    INSERT OR IGNORE INTO saved_listings
      (user_id, listing_id)
    VALUES (?, ?)
  `).bind(user.id, listingId).run();

  return Response.json(
    { saved: true },
    { headers: { "Cache-Control": "no-store" } }
  );
}

if (request.method === "DELETE") {
  await env.DB.prepare(`
    DELETE FROM saved_listings
    WHERE user_id = ? AND listing_id = ?
  `).bind(user.id, listingId).run();

  return Response.json(
    { removed: true },
    { headers: { "Cache-Control": "no-store" } }
  );
}
} catch {
  return Response.json(
    { error: "Bookmark service unavailable" },
    { status: 503 }
  );
}
}if (url.pathname === "/api/featured-inventory") {
  if (request.method !== "GET") {
    return Response.json(
      { error: "Method not allowed" },
      { status: 405 }
    );
  }

  return Response.json(
    {
      vehicles: [],
      updatedAt: null,
      error: "Verified featured inventory not connected"
    },
    {
      status: 503,
      headers: {
        "Cache-Control": "no-store"
      }
    }
  );
}if (
  url.pathname ===
  "/featured-listings-jubilee-save-review.html"
) {
  const response = await env.ASSETS.fetch(request);

  if (!response.ok) return response;

  const html = await response.text();

  const scriptTag =
    '<script defer src="/island-garage-navigation.js"></script>';

  if (!html.includes("</body>")) {
    return response;
  }

  const updatedHtml = html.replace(
    "</body>",
    scriptTag + "</body>"
  );

  const headers = new Headers(response.headers);
  headers.delete("Content-Length");
  headers.delete("Content-Encoding");
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", "no-store");

  return new Response(updatedHtml, {
    status: response.status,
    headers
  });
}
    return env.ASSETS.fetch(request);
  }
};
