import { createApp } from "./app.js";
import { config } from "./config.js";

createApp().listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`);
  if (!config.geminiApiKey) console.warn("GEMINI_API_KEY is not set: AI replies will use fallback text.");
});
