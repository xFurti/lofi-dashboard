import { useState, useCallback } from "react";
import { useInterval } from "@/hooks/use-interval";

interface UsePomodoroReturn {
  phase: "focus" | "break";
  remaining: number;
  running: boolean;
  completed: boolean;
  toggleRunning: () => void;
  reset: () => void;
  duration: number;
}

export function usePomodoro(): UsePomodoroReturn {
  const [phase, setPhase] = useState<"focus" | "break">("focus");
  const focusDuration = 25 * 60;
  const breakDuration = 5 * 60;

  const duration = phase === "focus" ? focusDuration : breakDuration;
  const [remaining, setRemaining] = useState(duration);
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
    setRemaining(duration);
    setRunning(false);
    setCompleted(false);
  }, [duration]);

  return {
    phase,
    remaining,
    running,
    completed,
    toggleRunning,
    reset,
    duration,
  };
}
