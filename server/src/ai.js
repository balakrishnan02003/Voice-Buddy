import { GoogleGenAI } from "@google/genai";
import { config } from "./config.js";

const client = config.geminiApiKey ? new GoogleGenAI({ apiKey: config.geminiApiKey }) : null;

export async function generate(prompt) {
  if (!client) throw new Error("GEMINI_API_KEY is not set");
  const response = await client.models.generateContent({ model: config.geminiModel, contents: prompt });
  if (!response.text) throw new Error("The model returned no text");
  return response.text;
}
