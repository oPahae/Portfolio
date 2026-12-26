import { buildAssistantContext } from "../../lib/assistantContext";

const endpoint = "https://pahae-utils.vercel.app/api/responseAI";
const maxQuestionLength = 400;
const answerKeys = [
  "response",
  "answer",
  "text",
  "message",
  "result",
  "content",
  "reply",
  "output",
  "data",
];

const instructions =
  "You are the portfolio assistant for Bahaa-eddine Lamrissi. Answer in English, briefly and in the third person. Use only the provided portfolio information. If a fact is unknown, say so. Politely decline unrelated questions. Question: ";

const pickText = (value) => {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    const parts = value.map(pickText).filter(Boolean);
    return parts.length > 0 ? parts.join("\n") : null;
  }
  if (value && typeof value === "object") {
    for (const key of answerKeys) {
      if (key in value) {
        const found = pickText(value[key]);
        if (found) return found;
      }
    }
  }
  return null;
};

const extractAnswer = (raw) => {
  try {
    return pickText(JSON.parse(raw));
  } catch {
    return raw.trim() || null;
  }
};

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const question =
    typeof req.body?.question === "string" ? req.body.question.trim() : "";
  if (!question) {
    return res.status(400).json({ error: "Please enter a question." });
  }
  if (question.length > maxQuestionLength) {
    return res.status(400).json({
      error: `Use up to ${maxQuestionLength} characters.`,
    });
  }

  const url = new URL(endpoint);
  url.searchParams.set("data", buildAssistantContext());
  url.searchParams.set("prompt", `${instructions}${question}`);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    const upstream = await fetch(url, { signal: controller.signal });
    const raw = await upstream.text();
    if (!upstream.ok) {
      return res.status(502).json({
        error:
          "The AI service is temporarily unavailable. Please try again later.",
      });
    }
    const answer = extractAnswer(raw);
    if (!answer) {
      return res.status(502).json({
        error: "The AI service returned an empty response.",
      });
    }
    return res.status(200).json({ answer });
  } catch {
    return res.status(502).json({
      error:
        "Unable to reach the AI service. Check your connection and try again.",
    });
  } finally {
    clearTimeout(timeout);
  }
}
