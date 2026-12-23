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
