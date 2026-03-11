
//src/config/gemini.js
const env = require("./env");

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

let clientPromise = null;

function getApiKey() {
  return env.geminiApiKey || process.env.GEMINI_API_KEY || "";
}

function isGeminiConfigured() {
  return Boolean(getApiKey());
}

async function getGeminiClient() {
  if (!isGeminiConfigured()) {
    throw new Error("Gemini API key is not configured");
  }

  if (!clientPromise) {
    clientPromise = import("@google/genai").then(({ GoogleGenAI }) => {
      return new GoogleGenAI({ apiKey: getApiKey() });
    });
  }

  return clientPromise;
}

module.exports = {
  GEMINI_MODEL,
  isGeminiConfigured,
  getGeminiClient
};