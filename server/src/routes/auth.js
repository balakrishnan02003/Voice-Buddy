import { Router } from "express";
import bcrypt from "bcryptjs";
import { rateLimit } from "express-rate-limit";
import { query } from "../db.js";
import { HttpError, text } from "../http.js";

const router = Router();
const limit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: { error: "Too many attempts. Please wait a few minutes." },
});

// Compared against when the email is unknown, so both failures take as long
const dummyHash = bcrypt.hashSync("not-a-real-password", 12);

const publicUser = ({ id, name, email }) => ({ id, name, email });

function readCredentials(body = {}) {
  const email = text(body.email, "Email", { max: 254 }).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  if (!password) throw new HttpError(400, "Password is required.");
  // bcrypt ignores everything after 72 bytes
  if (Buffer.byteLength(password) > 72) throw new HttpError(400, "Password is too long.");
  return { email, password };
}

// A fresh session id on login prevents session fixation
function startSession(req, userId) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error);
      req.session.userId = userId;
      req.session.save((saveError) => (saveError ? reject(saveError) : resolve()));
    });
  });
}

router.post("/signup", limit, async (req, res) => {
  const { email, password } = readCredentials(req.body);
  const name = text(req.body.name, "Name", { max: 80 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "Please enter a valid email.");
  if (password.length < 8) throw new HttpError(400, "Use a password of at least 8 characters.");

  const hash = await bcrypt.hash(password, 12);
  const { rows } = await query(
    "INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING RETURNING id, name, email",
    [name, email, hash]
  );
  if (!rows[0]) throw new HttpError(409, "This email is already registered. Try logging in.");

  await startSession(req, rows[0].id);
  res.status(201).json({ user: publicUser(rows[0]) });
});

router.post("/login", limit, async (req, res) => {
  const { email, password } = readCredentials(req.body);
  const { rows } = await query("SELECT * FROM users WHERE email = $1", [email]);
  const matches = await bcrypt.compare(password, rows[0]?.password_hash ?? dummyHash);
  if (!rows[0] || !matches) throw new HttpError(401, "Incorrect email or password.");

  await startSession(req, rows[0].id);
  res.json({ user: publicUser(rows[0]) });
});

router.post("/logout", (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie("sid").status(204).end();
  });
});

router.get("/me", async (req, res) => {
  if (!req.session.userId) return res.json({ user: null });
  const { rows } = await query("SELECT id, name, email FROM users WHERE id = $1", [req.session.userId]);
  res.json({ user: rows[0] ? publicUser(rows[0]) : null });
});

export default router;
