export const FORMATS = ["YouTube Script", "Tweet", "LinkedIn Post", "Essay", "Letter", "To-Do List"];

const FALLBACK_QUESTIONS = [
  "What sparked your interest in this topic?",
  "What aspect of this excites you the most?",
];

// Titles and follow-up questions fall back to plain text, so a chat still works if the AI is down.
export async function makeTitle(generate, message) {
  try {
    const title = await generate(
      `Create a catchy, friendly conversation title (2-5 words). Return only the title, nothing else.\n\nUser Input: ${message}`
    );
    return title.trim().replace(/[*"]/g, "").slice(0, 100);
  } catch (error) {
    console.error("Title generation failed:", error.message);
    return message.split(/\s+/).slice(0, 5).join(" ").slice(0, 60);
  }
}

export async function makeQuestions(generate, message) {
  try {
    const text = await generate(
      `Generate two engaging, thought-provoking questions in simple English based on the following user input:\n\n${message}\n\nOutput only the two questions, no extra text.`
    );
    const questions = text
      .split("\n")
      .map((line) => line.replace(/\*/g, "").trim())
      .filter(Boolean)
      .slice(0, 2);
    return questions.length ? questions : FALLBACK_QUESTIONS;
  } catch (error) {
    console.error("Question generation failed:", error.message);
    return FALLBACK_QUESTIONS;
  }
}

export function contentPrompt(format, preset, messages) {
  let prompt = `Generate a ${format} based on the previous conversation. Please write in simple English.`;
  if (preset?.sample_content) prompt += `\n\nHere's a sample of my writing style to emulate:\n${preset.sample_content}`;
  if (preset?.instructions) prompt += `\n\nSpecial instructions:\n${preset.instructions}`;
  prompt += "\n\nConversation context:";
  for (const { role, content } of messages) {
    prompt += `\n${role === "user" ? "User" : "AI"}: ${content}`;
  }
  return prompt;
}

export const editPrompt = (content, instructions) =>
  `Please edit the following content according to these instructions: ${instructions}\n\nContent to edit:\n${content}`;
