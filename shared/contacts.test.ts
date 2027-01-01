import { describe, expect, it } from "vitest";
import { contactTags, isFollowUpDue, selectContacts } from "./contacts";
import type { ContactSummary } from "./contacts.types";

const NOW = new Date("2026-03-15T12:00:00.000Z");

const contact = (name: string, overrides: Partial<ContactSummary> = {}): ContactSummary => ({
    id: name,
    name,
    company: null,
    role: null,
    email: null,
    phone: null,
    linkedin_url: null,
    how_met: null,
    tags: [],
    notes: "",
    follow_up_every_days: null,
    next_follow_up_at: null,
    created_at: "2026-01-01T09:00:00.000Z",
    updated_at: "2026-01-01T09:00:00.000Z",
    last_contact_at: null,
    last_note: null,
    follow_up_at: null,
    ...overrides,
});

const names = (contacts: ContactSummary[]) => contacts.map(({ name }) => name);

describe("isFollowUpDue", () => {
    it("is due in the past and right now", () => {
        expect(isFollowUpDue("2026-03-14T12:00:00.000Z", NOW)).toBe(true);
        expect(isFollowUpDue(NOW.toISOString(), NOW)).toBe(true);
    });

    it("is not due in the future, even by a millisecond", () => {
        expect(isFollowUpDue("2026-03-15T12:00:00.001Z", NOW)).toBe(false);
        expect(isFollowUpDue("2026-03-16T12:00:00.000Z", NOW)).toBe(false);
    });

    it("is not due without a date, or with one that cannot be read", () => {
        expect(isFollowUpDue(null, NOW)).toBe(false);
        expect(isFollowUpDue("", NOW)).toBe(false);
        expect(isFollowUpDue("not a date", NOW)).toBe(false);
    });
});

describe("selectContacts", () => {
    const elodie = contact("Élodie Roy", { company: "Boréal", role: "Recruiter", tags: ["Tech"], last_contact_at: "2026-03-01T09:00:00.000Z" });
    const omar = contact("omar Beckett", { company: "Oak & Vale", role: "Designer", tags: ["design"], follow_up_at: "2026-04-01T09:00:00.000Z" });
    const zoe = contact("Zoe Hart", { company: "Boreal", last_contact_at: "2026-03-10T09:00:00.000Z", follow_up_at: "2026-03-02T09:00:00.000Z" });
    const all = [zoe, omar, elodie];

    it("sorts by name by default, accents and case ignored, and leaves the given list as it is", () => {
        expect(names(selectContacts(all))).toEqual(["Élodie Roy", "omar Beckett", "Zoe Hart"]);
        expect(all[0]).toBe(zoe);
    });

    it("finds a name, a company or a role without its accents", () => {
        expect(names(selectContacts(all, { search: "elodie" }))).toEqual(["Élodie Roy"]);
        expect(names(selectContacts(all, { search: "BORÉAL" }))).toEqual(["Élodie Roy", "Zoe Hart"]);
        expect(names(selectContacts(all, { search: "design" }))).toEqual(["omar Beckett"]);
    });

    it("needs every word, in any order and field", () => {
        expect(names(selectContacts(all, { search: "  recruiter  boreal " }))).toEqual(["Élodie Roy"]);
        expect(selectContacts(all, { search: "recruiter oak" })).toEqual([]);
    });

    it("does not find empty fields under the word null", () => {
        expect(selectContacts(all, { search: "null" })).toEqual([]);
    });

    it("filters by a whole tag, whatever its case, along with the search", () => {
        expect(names(selectContacts(all, { tag: "tech" }))).toEqual(["Élodie Roy"]);
        expect(selectContacts(all, { tag: "tec" })).toEqual([]);
        expect(selectContacts(all, { tag: "tech", search: "omar" })).toEqual([]);
    });

    it("puts the latest contact first and the never contacted last", () => {
        expect(names(selectContacts(all, { sort: "last_contact" }))).toEqual(["Zoe Hart", "Élodie Roy", "omar Beckett"]);
    });

    it("puts the most urgent follow-up first and those without one last", () => {
        expect(names(selectContacts(all, { sort: "follow_up" }))).toEqual(["Zoe Hart", "omar Beckett", "Élodie Roy"]);
    });
});

describe("contactTags", () => {
    it("lists each tag once, in alphabetical order", () => {
        expect(contactTags([{ tags: ["tech", "Alumni"] }, { tags: ["Tech", "meetup"] }, { tags: [] }])).toEqual(["Alumni", "meetup", "tech"]);
    });
});
