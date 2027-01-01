import { AnimatePresence, motion } from "framer-motion";
import { format } from "date-fns";
import { X } from "lucide-react";
import { listItem } from "@/lib/motion";
import { relativeDate } from "@/lib/utils";
import type { ContactInteraction } from "@shared/contacts.types";
import { INTERACTION_KINDS } from "./contacts.shared";

/** What was said and done with a contact, the most recent first. */
export default function InteractionTimeline({ interactions, onRemove }: { interactions: ContactInteraction[]; onRemove: (interaction: ContactInteraction) => void }) {
  return (
    <ol className="relative ml-3 space-y-4 border-l border-border/70 pl-6">
      <AnimatePresence initial={false}>
        {interactions.map((interaction) => {
          const { label, icon: Icon } = INTERACTION_KINDS[interaction.kind];
          const at = new Date(interaction.happened_at);
          return (
            <motion.li key={interaction.id} layout variants={listItem} initial="hidden" animate="show" exit="exit" className="group relative">
              <span title={label} className="absolute -left-[2.2rem] top-0 flex size-6 items-center justify-center rounded-full bg-brand-muted text-brand ring-4 ring-background">
                <Icon className="size-3" />
              </span>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span title={format(at, "PPP")}>{format(at, "d MMM yyyy")} · {relativeDate(at)}</span>
                <button
                  type="button"
                  aria-label="Delete this entry"
                  onClick={() => onRemove(interaction)}
                  className="ml-auto rounded p-0.5 opacity-0 transition hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100"
                >
                  <X className="size-3.5" />
                </button>
              </div>
              <p className="mt-0.5 select-text whitespace-pre-wrap break-words text-sm text-foreground">{interaction.note || label}</p>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ol>
  );
}
