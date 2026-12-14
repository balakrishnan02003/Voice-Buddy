import { Router } from "express";
import { query } from "../db.js";
import { HttpError, requireUser, text } from "../http.js";
import { FORMATS } from "../prompts.js";

const router = Router();
router.use(requireUser);

router.get("/", async (req, res) => {
  const { rows } = await query("SELECT format, sample_content, instructions FROM presets WHERE user_id = $1", [
    req.session.userId,
  ]);
  const presets = Object.fromEntries(
    rows.map((row) => [row.format, { sampleContent: row.sample_content, instructions: row.instructions }])
  );
  res.json({ presets });
});

router.put("/:format", async (req, res) => {
  const { format } = req.params;
  if (!FORMATS.includes(format)) throw new HttpError(400, "Unknown content format.");
  const sample = text(req.body?.sampleContent, "Sample content", { max: 20000, optional: true });
  const instructions = text(req.body?.instructions, "Instructions", { max: 5000, optional: true });
  await query(
    `INSERT INTO presets (user_id, format, sample_content, instructions) VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, format) DO UPDATE SET sample_content = $3, instructions = $4`,
    [req.session.userId, format, sample, instructions]
  );
  res.status(204).end();
});

export default router;
