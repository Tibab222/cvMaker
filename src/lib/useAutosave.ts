import { useCallback, useEffect, useRef, useState } from "react";

export type AutosaveState = "idle" | "saving" | "saved";

/**
 * Saves a value a moment after the user stops typing, and right away when the field is closed.
 * Call `saveNow` when it loses the focus. `save` tells whether it worked: if not, the next change tries again.
 */
export function useAutosave<T>(value: T, save: (value: T) => Promise<boolean>) {
  const [state, setState] = useState<AutosaveState>("idle");
  const key = JSON.stringify(value);
  const savedKey = useRef(key);
  const latest = useRef({ key, value, save });

  useEffect(() => {
    latest.current = { key, value, save };
  });

  const saveNow = useCallback(async () => {
    const { key, value, save } = latest.current;
    const before = savedKey.current;
    if (key === before) return;
    savedKey.current = key;
    setState("saving");
    const ok = await save(value);
    if (!ok && savedKey.current === key) savedKey.current = before;
    setState(ok ? "saved" : "idle");
  }, []);

  useEffect(() => {
    if (key === savedKey.current) return;
    const timer = window.setTimeout(() => void saveNow(), 900);
    return () => window.clearTimeout(timer);
  }, [key, saveNow]);

  useEffect(() => {
    if (state !== "saved") return;
    const timer = window.setTimeout(() => setState("idle"), 1600);
    return () => window.clearTimeout(timer);
  }, [state]);

  useEffect(() => () => void saveNow(), [saveNow]);

  return { state, saveNow };
}
