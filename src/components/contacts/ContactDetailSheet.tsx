import type { ReactNode } from "react";
import { format } from "date-fns";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { relativeDate } from "@/lib/utils";
import type { ContactSummary } from "@shared/contacts.types";
import { initialsOf, rhythmLabel, roleAtCompany } from "./contacts.shared";
import FollowUpBadge from "./FollowUpBadge";
import TagList from "./TagList";

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_1fr] gap-3 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 select-text break-words text-foreground">{children}</dd>
    </div>
  );
}

/** What is known about a contact, to read. */
export default function ContactDetailSheet({ contact, onClose }: { contact: ContactSummary | null; onClose: () => void }) {
  return (
    <Sheet open={!!contact} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        {contact && (
          <>
            <SheetHeader className="border-b border-border/70 px-5 py-4">
              <div className="flex items-center gap-3 pr-8">
                <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-muted text-sm font-semibold text-brand">
                  {initialsOf(contact.name)}
                </span>
                <div className="min-w-0">
                  <SheetTitle className="break-words text-base leading-snug">{contact.name}</SheetTitle>
                  <SheetDescription className="text-xs">{roleAtCompany(contact) || "No role or company yet"}</SheetDescription>
                </div>
              </div>
            </SheetHeader>
            <dl className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {contact.email && <Detail label="Email">{contact.email}</Detail>}
              {contact.phone && <Detail label="Phone">{contact.phone}</Detail>}
              {contact.linkedin_url && (
                <Detail label="LinkedIn">
                  <a href={contact.linkedin_url} target="_blank" rel="noreferrer" className="text-brand hover:underline">{contact.linkedin_url}</a>
                </Detail>
              )}
              {contact.how_met && <Detail label="How you met">{contact.how_met}</Detail>}
              <Detail label="Last contact">
                {contact.last_contact_at
                  ? `${format(new Date(contact.last_contact_at), "d MMM yyyy")} (${relativeDate(new Date(contact.last_contact_at))})`
                  : "Not yet"}
              </Detail>
              <Detail label="Next follow-up">
                <FollowUpBadge at={contact.follow_up_at} />
                {contact.follow_up_every_days && <span className="ml-2 text-xs text-muted-foreground">{rhythmLabel(contact.follow_up_every_days)}</span>}
              </Detail>
              {contact.tags.length > 0 && <Detail label="Tags"><TagList tags={contact.tags} /></Detail>}
              {contact.notes && <Detail label="Notes"><p className="whitespace-pre-line">{contact.notes}</p></Detail>}
            </dl>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
