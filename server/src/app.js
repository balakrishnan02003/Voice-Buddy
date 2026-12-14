import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { config } from "./config.js";
import { pool } from "./db.js";
import { generate as geminiGenerate } from "./ai.js";
import { HttpError, requireUser, text } from "./http.js";
import { editPrompt } from "./prompts.js";
import authRoutes from "./routes/auth.js";
import chatRoutes from "./routes/chats.js";
import presetRoutes from "./routes/presets.js";

const clientBuild = fileURLToPath(new URL("../../voice-buddy/build", import.meta.url));

export function createApp({ generate = geminiGenerate } = {}) {
  const app = express();
  if (config.production) app.set("trust proxy", 1);

  // The page loads Google Fonts, so the default content security policy is widened for them
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          "font-src": ["'self'", "https://fonts.gstatic.com"],
          "upgrade-insecure-requests": config.production ? [] : null,
        },
      },
    })
  );
  app.use(express.json({ limit: "200kb" }));

  const PgStore = connectPgSimple(session);
  app.use(
    "/api",
    session({
      name: "sid",
      secret: config.sessionSecret,
      store: new PgStore({ pool }),
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: config.production,
        maxAge: 7 * 24 * 60 * 60 * 1000,
      },
    })
  );

  const aiLimit = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    keyGenerator: (req) => String(req.session.userId),
    message: { error: "You're going too fast. Please wait a minute." },
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/chats", chatRoutes(generate, aiLimit));
  app.use("/api/presets", presetRoutes);

  app.post("/api/edit", requireUser, aiLimit, async (req, res) => {
    const content = text(req.body?.content, "Content", { max: 50000 });
    const instructions = text(req.body?.instructions, "Instructions", { max: 2000 });
    try {
      res.json({ content: await generate(editPrompt(content, instructions)) });
    } catch (error) {
      console.error("Editing failed:", error.message);
      throw new HttpError(502, "Sorry, I couldn't edit the content at this moment.");
    }
  });

  app.use("/api", () => {
    throw new HttpError(404, "Not found.");
  });

  // In production this server also serves the built React app
  if (existsSync(clientBuild)) {
    app.use(express.static(clientBuild));
    app.get("/{*path}", (req, res) => res.sendFile("index.html", { root: clientBuild }));
  }

  app.use((error, req, res, next) => {
    const status = error.status || 500;
    if (status === 500) console.error(error);
    res.status(status).json({ error: status === 500 ? "Something went wrong. Please try again." : error.message });
  });

  return app;
}
