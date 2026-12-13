import type { Contact, ContactSummary } from "../../../shared/contacts.types";
import type { ContactReminder } from "../../../shared/jobApplications.type";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * When to reach out again: the explicit date if set, else the rhythm counted from the last contact (or from the
 * contact's creation before any interaction). Null when there is neither.
 */
export function nextFollowUp(
    contact: Pick<Contact, "next_follow_up_at" | "follow_up_every_days" | "created_at">,
    lastContact: string | null,
): string | null {
    if (contact.next_follow_up_at) return contact.next_follow_up_at;
    if (!contact.follow_up_every_days) return null;
    const from = Date.parse(lastContact ?? contact.created_at);
    if (Number.isNaN(from)) return null;
    return new Date(from + contact.follow_up_every_days * DAY_MS).toISOString();
}

export function isFollowUpDue(followUpAt: string | null, now = new Date()): boolean {
    if (!followUpAt) return false;
    const at = Date.parse(followUpAt);
    return !Number.isNaN(at) && at <= now.getTime();
}

/** A dashboard reminder for a contact whose follow-up has come, days counting how long it is overdue. */
export function contactReminder(contact: ContactSummary, now = new Date()): ContactReminder | null {
    if (!contact.follow_up_at || !isFollowUpDue(contact.follow_up_at, now)) return null;
    return {
        id: `contact_follow_up_${contact.id}`,
        kind: "contact_follow_up",
        contact_id: contact.id,
        contact_name: contact.name,
        company_name: contact.company,
        date: contact.follow_up_at,
        days: Math.floor((now.getTime() - Date.parse(contact.follow_up_at)) / DAY_MS),
        detail: contact.role,
    };
}
