import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

/**
 * Gemini model with a hard output cap, so a single request can never
 * generate (and bill for) an unbounded response.
 * Pass a smaller cap for short jobs like titles.
 */
export function getGeminiModel(systemInstruction?: string, maxOutputTokens = 1024) {
  return genAI.getGenerativeModel({
    model: "gemini-3.5-flash-lite",
    systemInstruction,
    generationConfig: {
      maxOutputTokens,
    },
  });
}
