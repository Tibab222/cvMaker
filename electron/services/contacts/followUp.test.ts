import { describe, expect, it } from "vitest";
import type { ContactSummary } from "../../../shared/contacts.types";
import { contactReminder, isFollowUpDue, nextFollowUp } from "./followUp";

const NOW = new Date("2026-03-15T12:00:00.000Z");

function contact(overrides: Partial<ContactSummary> = {}): ContactSummary {
    return {
        id: "c1",
        name: "Alice Martin",
        company: "Acme",
        role: "Recruiter",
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
        follow_up_at: null,
        ...overrides,
    };
}

describe("nextFollowUp", () => {
    it("returns null without a date or a rhythm", () => {
        expect(nextFollowUp(contact(), null)).toBeNull();
        expect(nextFollowUp(contact(), "2026-02-01T09:00:00.000Z")).toBeNull();
    });

    it("prefers the explicit date over the rhythm", () => {
        const both = contact({ next_follow_up_at: "2026-06-01T08:00:00.000Z", follow_up_every_days: 7 });
        expect(nextFollowUp(both, "2026-02-01T09:00:00.000Z")).toBe("2026-06-01T08:00:00.000Z");
    });

    it("counts the rhythm from the contact's creation before any interaction", () => {
        expect(nextFollowUp(contact({ follow_up_every_days: 30 }), null)).toBe("2026-01-31T09:00:00.000Z");
    });

    it("counts the rhythm from the latest interaction once there is one", () => {
        expect(nextFollowUp(contact({ follow_up_every_days: 30 }), "2026-02-01T09:00:00.000Z")).toBe("2026-03-03T09:00:00.000Z");
    });

    it("returns null when the date the rhythm counts from cannot be read", () => {
        expect(nextFollowUp(contact({ follow_up_every_days: 30 }), "not a date")).toBeNull();
    });
});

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

describe("contactReminder", () => {
    it("describes a follow-up due 3 days ago", () => {
        expect(contactReminder(contact({ follow_up_at: "2026-03-12T12:00:00.000Z" }), NOW)).toEqual({
            id: "contact_follow_up_c1",
            kind: "contact_follow_up",
            contact_id: "c1",
            contact_name: "Alice Martin",
            company_name: "Acme",
            date: "2026-03-12T12:00:00.000Z",
            days: 3,
            detail: "Recruiter",
        });
    });

    it("counts only whole days overdue", () => {
        expect(contactReminder(contact({ follow_up_at: "2026-03-12T12:00:00.001Z" }), NOW)?.days).toBe(2);
        expect(contactReminder(contact({ follow_up_at: NOW.toISOString() }), NOW)?.days).toBe(0);
    });

    it("returns null when the follow-up is in the future, or there is none", () => {
        expect(contactReminder(contact({ follow_up_at: "2026-03-16T12:00:00.000Z" }), NOW)).toBeNull();
        expect(contactReminder(contact(), NOW)).toBeNull();
    });

    it("still reminds about a contact without a company", () => {
        const reminder = contactReminder(contact({ company: null, follow_up_at: "2026-03-12T12:00:00.000Z" }), NOW);
        expect(reminder).toMatchObject({ kind: "contact_follow_up", contact_name: "Alice Martin", company_name: null, days: 3 });
    });
});
