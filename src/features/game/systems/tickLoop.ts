import { useEffect } from "react";

export function useTickLoop(onTick: () => void, intervalMs: number, enabled: boolean): void {
  useEffect(() => {
    if (!enabled) {
      return;
    }

    const timer = window.setInterval(() => {
      onTick();
    }, intervalMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [onTick, intervalMs, enabled]);
}
