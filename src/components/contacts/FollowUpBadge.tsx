import { format } from "date-fns";
import { BellRing } from "lucide-react";
import { cn, relativeDate } from "@/lib/utils";
import { isFollowUpDue } from "@shared/contacts";

/** When to reach out again, highlighted once the day has come. */
export default function FollowUpBadge({ at }: { at: string | null }) {
  if (!at) return <span className="text-muted-foreground/50">-</span>;
  const date = new Date(at);
  const due = isFollowUpDue(at);
  return (
    <span
      title={format(date, "PPP")}
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap",
        due ? "rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300" : "text-muted-foreground",
      )}
    >
      {due && <BellRing className="size-3" />}
      {due ? `Due ${relativeDate(date)}` : relativeDate(date)}
    </span>
  );
}
