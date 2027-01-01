import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import type { AutosaveState } from "@/lib/useAutosave";

export default function AutosaveStatus({ state }: { state: AutosaveState }) {
  return (
    <AnimatePresence mode="wait">
      {state !== "idle" && (
        <motion.span
          key={state}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"
        >
          {state === "saving" ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3 text-emerald-600" />}
          {state === "saving" ? "Saving…" : "Saved"}
        </motion.span>
      )}
    </AnimatePresence>
  );
}
