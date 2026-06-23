import { useState, useEffect, useRef, useCallback } from "react";
import { GoogleGenAI } from "@google/genai";

interface ChatMessage {
  role: "user" | "model";
  text: string;
}

const SYSTEM_PROMPT =
  "Sei un compagno di scrivania lo-fi per un programmatore. Sei dentro il suo terminale. Rispondi SEMPRE con massimo 1-2 frasi brevi. Mai più di 120 caratteri in totale. Niente markdown, niente liste, niente newline.";

const PROMPT_SPONTANEO =
  "Raccontami qualcosa di divertente sul codice di oggi.";

// Lazy singleton — inizializzato al primo uso, dopo che dotenv ha caricato le variabili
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
      // Backoff esponenziale: 5s, 10s, 20s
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
  // Evita chiamate sovrapposte
  const inFlightRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const spontaneo = async () => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      setLoading(true);
      try {
        const text = await callGemini(PROMPT_SPONTANEO);
        if (!cancelled && text) {
          setMessages((prev) => [...prev, { role: "model", text }]);
        }
      } catch (err) {
        console.error("[useChat] spontaneo error:", err);
        if (!cancelled) {
          setMessages((prev) => [
            ...prev,
            { role: "model", text: "L'AI ha bisogno di un caffè." },
          ]);
        }
      } finally {
        inFlightRef.current = false;
        if (!cancelled) setLoading(false);
      }
    };

    spontaneo();
    const id = setInterval(spontaneo, intervalMs);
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
        { role: "model", text: "L'AI ha bisogno di un caffè." },
      ]);
    } finally {
      setLoading(false);
    }
  }, []);

  return { messages, loading, send };
}
