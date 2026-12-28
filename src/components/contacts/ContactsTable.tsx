import { format } from "date-fns";
import { relativeDate } from "@/lib/utils";
import type { ContactSummary } from "@shared/contacts.types";
import { initialsOf, roleAtCompany } from "./contacts.shared";
import FollowUpBadge from "./FollowUpBadge";
import TagList from "./TagList";

/** One row per contact, a click opens it. */
export default function ContactsTable({ contacts, onOpen }: { contacts: ContactSummary[]; onOpen: (id: string) => void }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border/70 bg-card shadow-xs">
      <table className="w-full text-sm">
        <thead className="border-b border-border/70 bg-muted/50 text-left text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="py-2.5 pl-4 pr-3 font-medium">Name</th>
            <th scope="col" className="hidden px-3 py-2.5 font-medium @2xl:table-cell">Tags</th>
            <th scope="col" className="whitespace-nowrap px-3 py-2.5 font-medium">Last contact</th>
            <th scope="col" className="whitespace-nowrap px-3 py-2.5 font-medium">Next follow-up</th>
          </tr>
        </thead>
        <tbody>
          {contacts.map((contact) => (
            <tr
              key={contact.id}
              tabIndex={0}
              onClick={() => onOpen(contact.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter") onOpen(contact.id);
              }}
              className="cursor-pointer border-b border-border/50 outline-none transition-colors last:border-0 hover:bg-brand-muted/30 focus-visible:bg-brand-muted/40"
            >
              <td className="w-full max-w-0 py-2.5 pl-4 pr-3">
                <div className="flex items-center gap-3">
                  <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-muted text-[11px] font-semibold text-brand">
                    {initialsOf(contact.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground" title={contact.name}>{contact.name}</p>
                    <p className="truncate text-xs text-muted-foreground" title={roleAtCompany(contact)}>{roleAtCompany(contact)}</p>
                  </div>
                </div>
              </td>
              <td className="hidden px-3 py-2.5 @2xl:table-cell"><div className="w-52"><TagList tags={contact.tags} max={3} /></div></td>
              <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground" title={contact.last_contact_at ? format(new Date(contact.last_contact_at), "PPP") : undefined}>
                {contact.last_contact_at ? relativeDate(new Date(contact.last_contact_at)) : <span className="text-muted-foreground/60">Not yet</span>}
              </td>
              <td className="px-3 py-2.5"><FollowUpBadge at={contact.follow_up_at} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
