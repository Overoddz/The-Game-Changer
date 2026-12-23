import { describe, it, expect } from "vitest";
import { env } from "cloudflare:test";
import worker from "./worker.js";
import {
  createSessionToken,
  hashSessionToken
} from "./auth.js";

describe("Jubilee D1 session integration", () => {
  it("accepts, revokes and rejects a session", async () => {
    const userId = crypto.randomUUID();
    const sessionId = crypto.randomUUID();
    const token = createSessionToken();
    const tokenHash = await hashSessionToken(token);

    const expiresAt = new Date(
      Date.now() + 60 * 60 * 1000
    ).toISOString();

    const request = () => new Request(
      "https://example.com/api/auth/me",
      {
        headers: {
          Cookie: `jubilee_session=${token}`
        }
      }
    );

    try {
      await env.DB.prepare(`
        INSERT INTO users
          (id, email, password_hash)
        VALUES (?, ?, ?)
      `).bind(
        userId,
        `${userId}@example.invalid`,
        "TEST_ONLY_NO_LOGIN"
      ).run();

      await env.DB.prepare(`
        INSERT INTO user_sessions
          (id, user_id, token_hash, expires_at)
        VALUES (?, ?, ?, ?)
      `).bind(
        sessionId, userId, tokenHash, expiresAt
      ).run();

      const active = await worker.fetch(request(), env);
      expect(active.status).toBe(200);
      expect((await active.json()).authenticated).toBe(true);

      await env.DB.prepare(`
        UPDATE user_sessions
        SET revoked_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(sessionId).run();

      const revoked = await worker.fetch(request(), env);
      expect(revoked.status).toBe(401);
      expect((await revoked.json()).authenticated).toBe(false);

    } finally {
      await env.DB.prepare(`
        DELETE FROM user_sessions WHERE id = ?
      `).bind(sessionId).run();

      await env.DB.prepare(`
        DELETE FROM users WHERE id = ?
      `).bind(userId).run();
    }
  });
});
describe("Jubilee D1 bookmark integration", () => {
  it("isolates bookmarks, prevents duplicates, and removes only the owner's save", async () => {
    const userA = crypto.randomUUID();
    const userB = crypto.randomUUID();
    const listingId = crypto.randomUUID();

    try {
      for (const id of [userA, userB]) {
        await env.DB.prepare(`
          INSERT INTO users (id, email, password_hash)
          VALUES (?, ?, ?)
        `).bind(
          id, `${id}@example.invalid`, "TEST_ONLY_NO_LOGIN"
        ).run();
      }

      await env.DB.prepare(`
        INSERT INTO marketplace_listings
          (id, seller_id, title, category, status)
        VALUES (?, ?, ?, ?, ?)
      `).bind(
        listingId, userA, "Synthetic Test Listing",
        "test", "published"
      ).run();

      for (const id of [userA, userB, userB]) {
        await env.DB.prepare(`
          INSERT OR IGNORE INTO saved_listings
            (user_id, listing_id)
          VALUES (?, ?)
        `).bind(id, listingId).run();
      }

      const before = await env.DB.prepare(`
        SELECT user_id FROM saved_listings
        WHERE listing_id = ?
        ORDER BY user_id
      `).bind(listingId).all();

      expect(before.results).toHaveLength(2);

      await env.DB.prepare(`
        DELETE FROM saved_listings
        WHERE user_id = ? AND listing_id = ?
      `).bind(userA, listingId).run();

      const after = await env.DB.prepare(`
        SELECT user_id FROM saved_listings
        WHERE listing_id = ?
      `).bind(listingId).all();

      expect(after.results).toHaveLength(1);
      expect(after.results[0].user_id).toBe(userB);
    } finally {
      await env.DB.prepare(`
        DELETE FROM saved_listings WHERE listing_id = ?
      `).bind(listingId).run();

      await env.DB.prepare(`
        DELETE FROM marketplace_listings WHERE id = ?
      `).bind(listingId).run();

      for (const id of [userA, userB]) {
        await env.DB.prepare(`
          DELETE FROM users WHERE id = ?
        `).bind(id).run();
      }
    }
  });
});describe("Jubilee D1 bookmark integration", () => {
  it("isolates bookmarks, prevents duplicates, and removes only the owner's save", async () => {
    const userA = crypto.randomUUID();
    const userB = crypto.randomUUID();
    const listingId = crypto.randomUUID();

    try {
      for (const id of [userA, userB]) {
        await env.DB.prepare(`
          INSERT INTO users (id, email, password_hash)
          VALUES (?, ?, ?)
        `).bind(
          id, `${id}@example.invalid`, "TEST_ONLY_NO_LOGIN"
        ).run();
      }

      await env.DB.prepare(`
        INSERT INTO marketplace_listings
          (id, seller_id, title, category, status)
        VALUES (?, ?, ?, ?, ?)
      `).bind(
        listingId, userA, "Synthetic Test Listing",
        "test", "published"
      ).run();

      for (const id of [userA, userB, userB]) {
        await env.DB.prepare(`
          INSERT OR IGNORE INTO saved_listings
            (user_id, listing_id)
          VALUES (?, ?)
        `).bind(id, listingId).run();
      }

      const before = await env.DB.prepare(`
        SELECT user_id FROM saved_listings
        WHERE listing_id = ?
        ORDER BY user_id
      `).bind(listingId).all();

      expect(before.results).toHaveLength(2);

      await env.DB.prepare(`
        DELETE FROM saved_listings
        WHERE user_id = ? AND listing_id = ?
      `).bind(userA, listingId).run();

      const after = await env.DB.prepare(`
        SELECT user_id FROM saved_listings
        WHERE listing_id = ?
      `).bind(listingId).all();

      expect(after.results).toHaveLength(1);
      expect(after.results[0].user_id).toBe(userB);
    } finally {
      await env.DB.prepare(`
        DELETE FROM saved_listings WHERE listing_id = ?
      `).bind(listingId).run();

      await env.DB.prepare(`
        DELETE FROM marketplace_listings WHERE id = ?
      `).bind(listingId).run();

      for (const id of [userA, userB]) {
        await env.DB.prepare(`
          DELETE FROM users WHERE id = ?
        `).bind(id).run();
      }
    }
  });
});
describe("Jubilee authenticated bookmark HTTP API", () => {
  it("saves, retrieves and removes a listing through the Worker", async () => {
    const userId = crypto.randomUUID();
    const listingId = crypto.randomUUID();
    const sessionId = crypto.randomUUID();
    const token = createSessionToken();
    const tokenHash = await hashSessionToken(token);
    const origin = "https://example.com";

    const environment = {
      ...env,
      SAVED_LISTINGS_ENABLED: "true"
    };

    const call = (method, body) =>
      worker.fetch(new Request(`${origin}/api/saved-listings`, {
        method,
        headers: {
          Cookie: `jubilee_session=${token}`,
          Origin: origin,
          ...(body ? { "Content-Type": "application/json" } : {})
        },
        ...(body ? { body: JSON.stringify(body) } : {})
      }), environment);

    try {
      await env.DB.prepare(`
        INSERT INTO users (id, email, password_hash)
        VALUES (?, ?, ?)
      `).bind(
        userId, `${userId}@example.invalid`, "TEST_ONLY_NO_LOGIN"
      ).run();

      await env.DB.prepare(`
        INSERT INTO marketplace_listings
          (id, seller_id, title, category, status)
        VALUES (?, ?, ?, ?, ?)
      `).bind(
        listingId, userId, "HTTP Test Listing",
        "test", "published"
      ).run();

      await env.DB.prepare(`
        INSERT INTO user_sessions
          (id, user_id, token_hash, expires_at)
        VALUES (?, ?, ?, ?)
      `).bind(
        sessionId, userId, tokenHash,
        new Date(Date.now() + 3600000).toISOString()
      ).run();

      const saved = await call("POST", { listingId });
      expect(saved.status).toBe(200);
      expect((await saved.json()).saved).toBe(true);

      const viewed = await call("GET");
      expect(viewed.status).toBe(200);
      const data = await viewed.json();
      expect(data.listings.some(item => item.id === listingId)).toBe(true);

      const removed = await call("DELETE", { listingId });
      expect(removed.status).toBe(200);
      expect((await removed.json()).removed).toBe(true);

      const after = await call("GET");
      expect(after.status).toBe(200);
      expect((await after.json()).listings.some(
        item => item.id === listingId
      )).toBe(false);
    } finally {
      await env.DB.prepare(
        "DELETE FROM saved_listings WHERE listing_id = ?"
      ).bind(listingId).run();
      await env.DB.prepare(
        "DELETE FROM user_sessions WHERE id = ?"
      ).bind(sessionId).run();
      await env.DB.prepare(
        "DELETE FROM marketplace_listings WHERE id = ?"
      ).bind(listingId).run();
      await env.DB.prepare(
        "DELETE FROM users WHERE id = ?"
      ).bind(userId).run();
    }
  });
});
describe("Jubilee bookmark HTTP user isolation", () => {
  it("prevents one user from reading or deleting another user's bookmark", async () => {
    const userA = crypto.randomUUID();
    const userB = crypto.randomUUID();
    const listingId = crypto.randomUUID();
    const tokenA = createSessionToken();
    const tokenB = createSessionToken();
    const sessionA = crypto.randomUUID();
    const sessionB = crypto.randomUUID();
    const origin = "https://example.com";

    const testEnv = { ...env, SAVED_LISTINGS_ENABLED: "true" };

    const call = (token, method, body) =>
      worker.fetch(new Request(`${origin}/api/saved-listings`, {
        method,
        headers: {
          Cookie: `jubilee_session=${token}`,
          Origin: origin,
          ...(body ? { "Content-Type": "application/json" } : {})
        },
        ...(body ? { body: JSON.stringify(body) } : {})
      }), testEnv);

    try {
      for (const id of [userA, userB]) {
        await env.DB.prepare(`
          INSERT INTO users (id, email, password_hash)
          VALUES (?, ?, ?)
        `).bind(id, `${id}@example.invalid`, "TEST_ONLY_NO_LOGIN").run();
      }

      await env.DB.prepare(`
        INSERT INTO marketplace_listings
          (id, seller_id, title, category, status)
        VALUES (?, ?, ?, ?, ?)
      `).bind(listingId, userB, "Private Bookmark Test", "test", "published").run();

      for (const [sessionId, userId, token] of [
        [sessionA, userA, tokenA],
        [sessionB, userB, tokenB]
      ]) {
        await env.DB.prepare(`
          INSERT INTO user_sessions
            (id, user_id, token_hash, expires_at)
          VALUES (?, ?, ?, ?)
        `).bind(
          sessionId, userId, await hashSessionToken(token),
          new Date(Date.now() + 3600000).toISOString()
        ).run();
      }

      const savedB = await call(tokenB, "POST", { listingId });
      expect(savedB.status).toBe(200);

      const viewedA = await call(tokenA, "GET");
      expect(viewedA.status).toBe(200);
      expect((await viewedA.json()).listings).toHaveLength(0);

      const removedA = await call(tokenA, "DELETE", { listingId });
      expect(removedA.status).toBe(200);

      const viewedB = await call(tokenB, "GET");
      expect(viewedB.status).toBe(200);
      expect((await viewedB.json()).listings.some(
        item => item.id === listingId
      )).toBe(true);
    } finally {
      await env.DB.prepare("DELETE FROM saved_listings WHERE listing_id = ?")
        .bind(listingId).run();
      await env.DB.prepare("DELETE FROM user_sessions WHERE id IN (?, ?)")
        .bind(sessionA, sessionB).run();
      await env.DB.prepare("DELETE FROM marketplace_listings WHERE id = ?")
        .bind(listingId).run();
      await env.DB.prepare("DELETE FROM users WHERE id IN (?, ?)")
        .bind(userA, userB).run();
    }
  });
});
