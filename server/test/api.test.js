// Runs against a real PostgreSQL database. Set TEST_DATABASE_URL to a throwaway one;
// the tests create users in it. Skipped when the variable is not set.
import { test } from "node:test";
import assert from "node:assert/strict";

const url = process.env.TEST_DATABASE_URL;

test("API", { skip: !url && "TEST_DATABASE_URL is not set" }, async (t) => {
  process.env.DATABASE_URL = url;
  process.env.SESSION_SECRET = "test-secret";
  await import("../src/setupDb.js");
  const { createApp } = await import("../src/app.js");
  const { pool } = await import("../src/db.js");

  let lastPrompt = "";
  const generate = async (prompt) => {
    lastPrompt = prompt;
    return "First line\nSecond line";
  };
  const server = createApp({ generate }).listen(0);
  t.after(async () => {
    server.close();
    await pool.end();
  });

  const base = `http://localhost:${server.address().port}/api`;
  const client = () => {
    let cookie = "";
    return async (method, path, body) => {
      const response = await fetch(base + path, {
        method,
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: body && JSON.stringify(body),
      });
      const set = response.headers.get("set-cookie");
      if (set) cookie = set.split(";")[0];
      return { status: response.status, body: response.status === 204 ? null : await response.json() };
    };
  };

  const stamp = Date.now();
  const alice = client();
  const bob = client();
  const account = { name: "Alice", email: `alice${stamp}@example.com`, password: "correct-horse" };
  let chatId;

  await t.test("signs up, logs out and logs in", async () => {
    assert.equal((await alice("POST", "/auth/signup", account)).status, 201);
    assert.equal((await alice("GET", "/auth/me")).body.user.name, "Alice");
    assert.equal((await client()("POST", "/auth/signup", account)).status, 409);
    await alice("POST", "/auth/logout");
    assert.equal((await alice("GET", "/auth/me")).body.user, null);
    assert.equal((await alice("POST", "/auth/login", { ...account, password: "wrong-password" })).status, 401);
    assert.equal((await alice("POST", "/auth/login", account)).status, 200);
  });

  await t.test("stores a chat and its messages", async () => {
    const created = await alice("POST", "/chats", { message: "Exam tips" });
    assert.equal(created.status, 201);
    chatId = created.body.chat.id;
    await alice("POST", `/chats/${chatId}/messages`, { message: "For students" });
    await alice("PATCH", `/chats/${chatId}`, { title: "Renamed" });
    const [chat] = (await alice("GET", "/chats")).body.chats;
    assert.equal(chat.title, "Renamed");
    assert.deepEqual(chat.messages.map((m) => m.role), ["user", "ai", "ai", "user", "ai", "ai"]);
  });

  await t.test("uses the saved preset when generating", async () => {
    await alice("PUT", "/presets/Essay", { instructions: "Be brief" });
    assert.equal((await alice("GET", "/presets")).body.presets.Essay.instructions, "Be brief");
    assert.equal((await alice("POST", `/chats/${chatId}/generate`, { format: "Essay" })).status, 200);
    assert.match(lastPrompt, /Be brief/);
    assert.match(lastPrompt, /Exam tips/);
  });

  await t.test("keeps users out of each other's data", async () => {
    assert.equal((await client()("GET", "/chats")).status, 401);
    await bob("POST", "/auth/signup", { ...account, name: "Bob", email: `bob${stamp}@example.com` });
    assert.deepEqual((await bob("GET", "/chats")).body.chats, []);
    assert.equal((await bob("POST", `/chats/${chatId}/messages`, { message: "hi" })).status, 404);
    assert.equal((await bob("POST", `/chats/${chatId}/generate`, { format: "Essay" })).status, 404);
    assert.equal((await bob("DELETE", `/chats/${chatId}`)).status, 404);
    assert.equal((await alice("DELETE", `/chats/${chatId}`)).status, 204);
  });
});
