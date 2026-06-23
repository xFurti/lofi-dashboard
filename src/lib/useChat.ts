import { useState, useEffect, useRef, useCallback } from "react";
import { GoogleGenAI } from "@google/genai";

interface ChatMessage {
  role: "user" | "model";
  text: string;
}

const SYSTEM_PROMPT =
  "Sei un compagno di scrivania lo-fi per un programmatore. Sei dentro il suo terminale. Fai battute brevi, rilassanti e ciniche sul codice. Massimo 2 frasi. Niente markdown.";

const PROMPT_SPONTANEO =
  "Raccontami qualcosa di divertente sul codice di oggi.";

export function useChat(intervalMs = 30_000) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const aiRef = useRef<GoogleGenAI | null>(null);

  useEffect(() => {
    aiRef.current = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

    const spontaneo = async () => {
      setLoading(true);
      try {
        const response = await aiRef.current!.models.generateContent({
          model: "gemini-2.5-flash",
          contents: PROMPT_SPONTANEO,
          config: { systemInstruction: SYSTEM_PROMPT },
        });
        const text = response.text ?? "";
        if (text) {
          setMessages((prev) => [...prev, { role: "model", text }]);
        }
      } catch (err) {
        console.error("[useChat] spontaneo error:", err);
        setMessages((prev) => [
          ...prev,
          { role: "model", text: "L'AI ha bisogno di un caffè." },
        ]);
      } finally {
        setLoading(false);
      }
    };

    spontaneo();
    const id = setInterval(spontaneo, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  const send = useCallback(async (text: string) => {
    if (!text.trim()) return;
    const userMsg: ChatMessage = { role: "user", text };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);
    try {
      const response = await aiRef.current!.models.generateContent({
        model: "gemini-2.5-flash",
        contents: text,
        config: { systemInstruction: SYSTEM_PROMPT },
      });
      const reply = response.text ?? "";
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
