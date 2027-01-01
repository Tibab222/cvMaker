import { useState } from "react";
import { format } from "date-fns";
import { CornerDownLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { CONTACT_INTERACTION_KINDS, MAX_INTERACTION_NOTE_LENGTH, type ContactInteractionInput, type ContactInteractionKind } from "@shared/contacts.types";
import { INTERACTION_KINDS } from "./contacts.shared";

const KIND_CHOICES = CONTACT_INTERACTION_KINDS.filter((kind) => kind !== "other");

/** One text box: what happened, then Enter. The day and the kind are there for when they matter. */
export default function InteractionComposer({ onLog }: { onLog: (input: ContactInteractionInput) => Promise<boolean> }) {
  const today = format(new Date(), "yyyy-MM-dd");
  const [note, setNote] = useState("");
  const [kind, setKind] = useState<ContactInteractionKind>("other");
  // null follows today, even if the sheet stays open past midnight
  const [day, setDay] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const future = day !== null && day > today;
  const canSubmit = !busy && !future && (note.trim() !== "" || kind !== "other");

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    const logged = await onLog({ kind, note, happened_at: day && day !== today ? new Date(`${day}T12:00`).toISOString() : undefined });
    setBusy(false);
    if (!logged) return;
    setNote("");
    setKind("other");
    setDay(null);
  };

  return (
    <div className="rounded-xl border border-border/70 bg-surface-elevated p-2 shadow-xs">
      <Textarea
        aria-label="What happened?"
        placeholder="What happened? Met at the meetup, I owe them a coffee…"
        value={note}
        maxLength={MAX_INTERACTION_NOTE_LENGTH}
        onChange={(event) => setNote(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
          event.preventDefault();
          void submit();
        }}
        className="max-h-48 min-h-12 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0"
      />
      <div className="flex flex-wrap items-center gap-1 px-1">
        {KIND_CHOICES.map((choice) => {
          const { label, icon: Icon } = INTERACTION_KINDS[choice];
          const chosen = kind === choice;
          return (
            <button
              key={choice}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={chosen}
              onClick={() => setKind(chosen ? "other" : choice)}
              className={cn(
                "flex h-7 items-center gap-1 rounded-md px-1.5 text-xs transition-colors",
                chosen ? "bg-brand-muted font-medium text-brand" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="size-3.5" />
              {chosen && label}
            </button>
          );
        })}
        <input
          type="date"
          aria-label="Date"
          aria-invalid={future || undefined}
          title={future ? "This day has not come yet" : undefined}
          value={day ?? today}
          max={today}
          onChange={(event) => setDay(event.target.value || null)}
          className="ml-auto h-7 rounded-md bg-transparent px-1 text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 aria-invalid:text-destructive"
        />
        <Button size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => void submit()} disabled={!canSubmit}>
          Add <CornerDownLeft className="size-3" />
        </Button>
      </div>
    </div>
  );
}
