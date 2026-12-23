import { beforeAll } from "vitest";
import { env } from "cloudflare:test";
import schema from "../test-schema.sql?raw";

beforeAll(async () => {
  await env.DB.exec(schema);
});
