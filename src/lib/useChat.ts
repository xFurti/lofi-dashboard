import { useState, useEffect, useRef, useCallback } from "react";
import { GoogleGenAI } from "@google/genai";

export interface ChatMessage {
  role: "user" | "model";
  text: string;
}

const BASE_SYSTEM_PROMPT =
  "You are a lo-fi desk companion for a programmer, living inside their terminal. ALWAYS reply with at most 1-2 short sentences. Never more than 120 characters total. No markdown, no lists, no newlines.";

// AI_PERSONA appends a custom personality description to the system prompt
const SYSTEM_PROMPT = process.env.AI_PERSONA
  ? `${BASE_SYSTEM_PROMPT} ${process.env.AI_PERSONA}`
  : BASE_SYSTEM_PROMPT;

const SPONTANEOUS_PROMPT = "Share something short and funny about coding today.";

// Lazy singleton — initialized on first use, after dotenv has loaded env vars
let ai: GoogleGenAI | null = null;
function getAI(): GoogleGenAI {
  if (!ai) {
    ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  }
  return ai;
}

const RETRYABLE_CODES = new Set([429, 503]);
const MAX_RETRIES = 3;

async function callGemini(contents: string, attempt = 0): Promise<string> {
  try {
    const response = await getAI().models.generateContent({
      model: "gemini-2.5-flash",
      contents,
      config: { systemInstruction: SYSTEM_PROMPT },
    });
    const raw = (response.text ?? "").replace(/\n+/g, " ").trim();
    return raw.length > 140 ? raw.slice(0, 137) + "..." : raw;
  } catch (err: any) {
    const status: number | undefined = err?.status;
    if (status && RETRYABLE_CODES.has(status) && attempt < MAX_RETRIES) {
      // Exponential backoff: 5s, 10s, 20s
      const delay = 5_000 * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, delay));
      return callGemini(contents, attempt + 1);
    }
    throw err;
  }
}

export function useChat(intervalMs = 5 * 60_000) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  // Prevents overlapping requests
  const inFlightRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const fireSpontaneous = async () => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      setLoading(true);
      try {
        const text = await callGemini(SPONTANEOUS_PROMPT);
        if (!cancelled && text) {
          setMessages((prev) => [...prev, { role: "model", text }]);
        }
      } catch (err) {
        console.error("[useChat] spontaneous error:", err);
        if (!cancelled) {
          setMessages((prev) => [
            ...prev,
            { role: "model", text: "The AI needs a coffee break." },
          ]);
        }
      } finally {
        inFlightRef.current = false;
        if (!cancelled) setLoading(false);
      }
    };

    fireSpontaneous();
    const id = setInterval(fireSpontaneous, intervalMs);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [intervalMs]);

  const send = useCallback(async (text: string) => {
    if (!text.trim()) return;
    setMessages((prev) => [...prev, { role: "user", text }]);
    setLoading(true);
    try {
      const reply = await callGemini(text);
      setMessages((prev) => [...prev, { role: "model", text: reply }]);
    } catch (err) {
      console.error("[useChat] send error:", err);
      setMessages((prev) => [
        ...prev,
        { role: "model", text: "The AI needs a coffee break." },
      ]);
    } finally {
      setLoading(false);
    }
  }, []);

  return { messages, loading, send };
}
