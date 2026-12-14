import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { config } from "./config.js";

const client = config.geminiApiKey ? new GoogleGenAI({ apiKey: config.geminiApiKey }) : null;

export async function generate(prompt) {
  if (!client) throw new Error("GEMINI_API_KEY is not set");
  const started = Date.now();
  try {
    const response = await client.models.generateContent({
      model: config.geminiModel,
      contents: prompt,
      config: {
        // Short writing tasks don't need long reasoning, and it slows every reply
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        httpOptions: { timeout: 45000 },
      },
    });
    if (!response.text) throw new Error("The model returned no text");
    return response.text;
  } finally {
    console.log(`Gemini call took ${((Date.now() - started) / 1000).toFixed(1)}s`);
  }
}
