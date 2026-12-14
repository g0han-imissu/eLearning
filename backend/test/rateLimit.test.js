import { test } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import rateLimit from "../src/middlewares/rateLimit.middleware.js";

const serve = (limiter) =>
  new Promise((resolve) => {
    const app = express();
    app.use(express.json());
    app.post("/x", limiter, (_req, res) => res.json({ ok: true }));
    const server = app.listen(0, () => resolve(server));
  });

const post = (server, body) =>
  fetch(`http://127.0.0.1:${server.address().port}/x`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

test("blocks with 429 after max requests per key", async () => {
  const server = await serve(rateLimit({ windowMs: 60000, max: 3, key: (req) => req.body.email }));
  try {
    const codes = [];
    for (let i = 0; i < 5; i++) codes.push((await post(server, { email: "a@b.c" })).status);
    assert.deepEqual(codes, [200, 200, 200, 429, 429]);

    const blocked = await post(server, { email: "a@b.c" });
    assert.ok(Number(blocked.headers.get("retry-after")) > 0);
    assert.match((await blocked.json()).message, /thử lại/);

    assert.equal((await post(server, { email: "other@b.c" })).status, 200, "other keys are not affected");
  } finally {
    server.close();
  }
});

test("window resets", async () => {
  const server = await serve(rateLimit({ windowMs: 150, max: 1 }));
  try {
    assert.equal((await post(server, {})).status, 200);
    assert.equal((await post(server, {})).status, 429);
    await new Promise((r) => setTimeout(r, 200));
    assert.equal((await post(server, {})).status, 200);
  } finally {
    server.close();
  }
});
