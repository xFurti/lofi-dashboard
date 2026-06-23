import { useState, useEffect, useRef } from "react";
import { GoogleGenAI } from "@google/genai";

const SYSTEM_PROMPT =
  "Sei un compagno di scrivania lo-fi per un programmatore. Sei dentro il suo terminale. Fai battute brevi, rilassanti e ciniche sul codice. Massimo 2 frasi. Niente markdown.";

export function useCompanion(intervalMs = 30_000) {
  const [message, setMessage] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const aiRef = useRef<GoogleGenAI | null>(null);

  useEffect(() => {
    aiRef.current = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

    const fetchMessage = async () => {
      setLoading(true);
      try {
        const response = await aiRef.current!.models.generateContent({
          model: "gemini-2.5-flash",
          contents: "Raccontami qualcosa di divertente sul codice di oggi.",
          config: { systemInstruction: SYSTEM_PROMPT },
        });
        setMessage(response.text ?? "");
      } catch {
        setMessage("L'AI ha bisogno di un caffè. (controlla GEMINI_API_KEY)");
      } finally {
        setLoading(false);
      }
    };

    fetchMessage();
    const id = setInterval(fetchMessage, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return { loading, message };
}
