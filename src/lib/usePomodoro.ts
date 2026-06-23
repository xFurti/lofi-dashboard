import { useState, useCallback } from "react";
import { useInterval } from "@/hooks/use-interval";

interface UsePomodoroReturn {
  fase: "focus" | "pausa";
  remaining: number;
  running: boolean;
  completed: boolean;
  toggleRunning: () => void;
  reset: () => void;
  durata: number;
}

export function usePomodoro(): UsePomodoroReturn {
  const [fase, setFase] = useState<"focus" | "pausa">("focus");
  const durataFocus = 25 * 60;
  const durataPausa = 5 * 60;

  const durata = fase === "focus" ? durataFocus : durataPausa;
  const [remaining, setRemaining] = useState(durata);
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(false);

  const tick = useCallback(() => {
    setRemaining((prev) => {
      if (prev <= 1) {
        setRunning(false);
        setCompleted(true);
        return 0;
      }
      return prev - 1;
    });
  }, []);

  useInterval(tick, running ? 1000 : null);

  const toggleRunning = useCallback(() => {
    if (!completed) {
      setRunning((r) => !r);
    }
  }, [completed]);

  const reset = useCallback(() => {
    setRemaining(durata);
    setRunning(false);
    setCompleted(false);
  }, [durata]);

  return {
    fase,
    remaining,
    running,
    completed,
    toggleRunning,
    reset,
    durata,
  };
}
