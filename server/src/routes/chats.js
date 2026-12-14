import { Router } from "express";
import { query, transaction } from "../db.js";
import { HttpError, requireUser, text } from "../http.js";
import { FORMATS, contentPrompt, makeQuestions, makeTitle } from "../prompts.js";

export default function chatRoutes(generate, aiLimit) {
  const router = Router();
  router.use(requireUser);

  const messagesOf = async (chatId) =>
    (await query("SELECT role, content FROM messages WHERE chat_id = $1 ORDER BY id", [chatId])).rows;

  // Every lookup is scoped to the signed-in user
  async function findChat(req) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1 || id > 2147483647) throw new HttpError(404, "Chat not found.");
    const { rows } = await query("SELECT id, title FROM chats WHERE id = $1 AND user_id = $2", [id, req.session.userId]);
    if (!rows[0]) throw new HttpError(404, "Chat not found.");
    return rows[0];
  }

  const addMessages = async (client, chatId, message, questions) => {
    for (const [role, content] of [["user", message], ...questions.map((q) => ["ai", q])]) {
      await client.query("INSERT INTO messages (chat_id, role, content) VALUES ($1, $2, $3)", [chatId, role, content]);
    }
  };

  router.get("/", async (req, res) => {
    const { rows } = await query(
      `SELECT c.id, c.title,
              COALESCE(json_agg(json_build_object('role', m.role, 'content', m.content) ORDER BY m.id)
                       FILTER (WHERE m.id IS NOT NULL), '[]') AS messages
         FROM chats c LEFT JOIN messages m ON m.chat_id = c.id
        WHERE c.user_id = $1
        GROUP BY c.id
        ORDER BY c.id`,
      [req.session.userId]
    );
    res.json({ chats: rows });
  });

  router.post("/", aiLimit, async (req, res) => {
    const message = text(req.body?.message, "Message", { max: 5000 });
    const [title, questions] = await Promise.all([makeTitle(generate, message), makeQuestions(generate, message)]);
    const chat = await transaction(async (client) => {
      const { rows } = await client.query("INSERT INTO chats (user_id, title) VALUES ($1, $2) RETURNING id, title", [
        req.session.userId,
        title,
      ]);
      await addMessages(client, rows[0].id, message, questions);
      return rows[0];
    });
    res.status(201).json({ chat: { ...chat, messages: await messagesOf(chat.id) } });
  });

  router.post("/:id/messages", aiLimit, async (req, res) => {
    const chat = await findChat(req);
    const message = text(req.body?.message, "Message", { max: 5000 });
    const questions = await makeQuestions(generate, message);
    await transaction((client) => addMessages(client, chat.id, message, questions));
    res.status(201).json({ chat: { ...chat, messages: await messagesOf(chat.id) } });
  });

  router.post("/:id/generate", aiLimit, async (req, res) => {
    const chat = await findChat(req);
    const { format } = req.body ?? {};
    if (!FORMATS.includes(format)) throw new HttpError(400, "Unknown content format.");
    const { rows } = await query("SELECT sample_content, instructions FROM presets WHERE user_id = $1 AND format = $2", [
      req.session.userId,
      format,
    ]);
    const prompt = contentPrompt(format, rows[0], await messagesOf(chat.id));
    try {
      res.json({ content: await generate(prompt) });
    } catch (error) {
      console.error("Content generation failed:", error.message);
      throw new HttpError(502, `Sorry, I couldn't generate the ${format} at this moment.`);
    }
  });

  router.patch("/:id", async (req, res) => {
    const chat = await findChat(req);
    const title = text(req.body?.title, "Title", { max: 100 });
    await query("UPDATE chats SET title = $1 WHERE id = $2", [title, chat.id]);
    res.status(204).end();
  });

  router.delete("/:id", async (req, res) => {
    const chat = await findChat(req);
    await query("DELETE FROM chats WHERE id = $1", [chat.id]);
    res.status(204).end();
  });

  return router;
}
