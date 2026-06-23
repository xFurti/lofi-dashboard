import { useState, useEffect, useRef } from "react";

/**
 * Reveals `text` character by character at `charDelay` ms per character.
 * Returns the currently revealed portion and whether the animation is still running.
 *
 * If `text` changes while animating (new message), restarts from empty.
 * If `text` is empty, returns empty string immediately.
 */
export function useTypewriter(
  text: string,
  charDelay = 25
): { displayed: string; typing: boolean } {
  const [displayed, setDisplayed] = useState("");
  const [typing, setTyping] = useState(false);
  const idRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const indexRef = useRef(0);

  useEffect(() => {
    if (!text) {
      setDisplayed("");
      setTyping(false);
      return;
    }

    // Reset for new text
    indexRef.current = 0;
    setDisplayed("");
    setTyping(true);

    idRef.current = setInterval(() => {
      indexRef.current += 1;
      setDisplayed(text.slice(0, indexRef.current));
      if (indexRef.current >= text.length) {
        clearInterval(idRef.current!);
        idRef.current = null;
        setTyping(false);
      }
    }, charDelay);

    return () => {
      if (idRef.current !== null) {
        clearInterval(idRef.current);
        idRef.current = null;
      }
    };
  }, [text, charDelay]);

  return { displayed, typing };
}
