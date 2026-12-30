import type { ContactListQuery, ContactSummary } from "./contacts.types";
import { foldText } from "./text";

export function isFollowUpDue(followUpAt: string | null, now = new Date()): boolean {
    if (!followUpAt) return false;
    const at = Date.parse(followUpAt);
    return !Number.isNaN(at) && at <= now.getTime();
}

const byName = (a: ContactSummary, b: ContactSummary) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" });

/** Missing dates go last in both directions. */
const byDate = (a: string | null, b: string | null, direction: 1 | -1) =>
    a && b ? direction * (Date.parse(a) - Date.parse(b)) : a ? -1 : b ? 1 : 0;

/**
 * The contacts matching a query. Every word searched must appear somewhere, accents and case ignored.
 * Sorted by name unless asked otherwise; "last contact" puts the most recent first, "follow-up" the most urgent.
 */
export function selectContacts(contacts: ContactSummary[], { search = "", tag, sort }: ContactListQuery = {}): ContactSummary[] {
    const words = foldText(search).split(/\s+/).filter(Boolean);
    const wantedTag = tag ? foldText(tag) : null;
    const matching = contacts.filter((contact) => {
        if (wantedTag && !contact.tags.some((own) => foldText(own) === wantedTag)) return false;
        const text = foldText([contact.name, contact.company, contact.role, contact.how_met, contact.notes, ...contact.tags].join(" "));
        return words.every((word) => text.includes(word));
    });
    switch (sort) {
        case "last_contact":
            return matching.sort((a, b) => byDate(a.last_contact_at, b.last_contact_at, -1) || byName(a, b));
        case "follow_up":
            return matching.sort((a, b) => byDate(a.follow_up_at, b.follow_up_at, 1) || byName(a, b));
        default:
            return matching.sort(byName);
    }
}

/** Every tag in use, once whatever its case, in alphabetical order. */
export function contactTags(contacts: Pick<ContactSummary, "tags">[]): string[] {
    const byKey = new Map<string, string>();
    for (const tag of contacts.flatMap((contact) => contact.tags)) {
        if (!byKey.has(foldText(tag))) byKey.set(foldText(tag), tag);
    }
    return [...byKey.values()].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}
