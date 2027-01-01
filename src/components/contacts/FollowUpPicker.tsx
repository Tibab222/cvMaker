import { useState } from "react";
import { addDays, format } from "date-fns";
import { BellPlus, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { ContactInput, ContactSummary } from "@shared/contacts.types";
import { FOLLOW_UP_RHYTHMS, rhythmLabel } from "./contacts.shared";
import FollowUpBadge from "./FollowUpBadge";

const ONCE = [
  { days: 7, label: "In a week" },
  { days: 30, label: "In a month" },
  { days: 90, label: "In 3 months" },
];

const morningOf = (day: string) => new Date(`${day}T09:00`).toISOString();
const dayIn = (days: number) => format(addDays(new Date(), days), "yyyy-MM-dd");

type FollowUp = Pick<ContactInput, "next_follow_up_at" | "follow_up_every_days">;

/** When to be reminded of a contact: one day, a rhythm, or never. */
export default function FollowUpPicker({ contact, onChange }: { contact: ContactSummary; onChange: (followUp: FollowUp) => void }) {
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState("");
  const choose = (followUp: FollowUp) => {
    setOpen(false);
    setDay("");
    onChange(followUp);
  };
  const choice = (label: string, followUp: FollowUp) => (
    <Button key={label} variant="outline" size="sm" className="h-7 text-xs" onClick={() => choose(followUp)}>{label}</Button>
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 gap-1.5 px-2 text-xs font-normal text-muted-foreground">
          {contact.follow_up_at ? (
            <>
              <span>Follow up</span>
              <FollowUpBadge at={contact.follow_up_at} />
              {contact.follow_up_every_days && <span>· {rhythmLabel(contact.follow_up_every_days).toLowerCase()}</span>}
            </>
          ) : (
            <><BellPlus className="size-3.5" /> Remind me</>
          )}
          <ChevronDown className="size-3" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start">
        <p className="text-xs font-medium text-muted-foreground">Once</p>
        <div className="flex flex-wrap items-center gap-1.5">
          {ONCE.map(({ days, label }) => choice(label, { next_follow_up_at: morningOf(dayIn(days)) }))}
          <form
            className="flex items-center gap-1.5"
            onSubmit={(event) => {
              event.preventDefault();
              if (day) choose({ next_follow_up_at: morningOf(day) });
            }}
          >
            <input
              type="date"
              aria-label="Remind me on"
              min={dayIn(0)}
              value={day}
              onChange={(event) => setDay(event.target.value)}
              className="h-7 rounded-md border border-border px-1.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            />
            {day && <Button type="submit" size="sm" className="h-7 text-xs">Set</Button>}
          </form>
        </div>
        <p className="text-xs font-medium text-muted-foreground">Regularly, counted from the last contact</p>
        <div className="flex flex-wrap gap-1.5">
          {FOLLOW_UP_RHYTHMS.map(({ days, label }) => choice(label, { follow_up_every_days: days, next_follow_up_at: null }))}
        </div>
        {contact.follow_up_at && (
          <Button variant="ghost" size="sm" className="h-7 self-start text-xs" onClick={() => choose({ follow_up_every_days: null, next_follow_up_at: null })}>
            No reminder
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}
