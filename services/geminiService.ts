import { GoogleGenAI } from "@google/genai";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.error("API_KEY is missing from environment variables");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const generateGhostWriting = async (topic: string = "a vintage love letter"): Promise<string | null> => {
  const ai = getClient();
  if (!ai) return null;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Write a very short paragraph (max 150 characters) about: ${topic}. 
      Do not use markdown. Do not use emojis. Just plain text suitable for a typewriter.`,
    });
    return response.text?.trim() || null;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Error connecting to the ghost writer...";
  }
};
