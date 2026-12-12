import type { JobApplicationStatus } from "./jobApplications.type";

/**
 * Contacts: the people of a job search and a career (recruiters, referrers, managers, mentors), what was said to them,
 * and when to reach out again. Optionally linked to applications.
 */

export const CONTACT_INTERACTION_KINDS = ["message", "call", "meeting", "interview", "referral", "other"] as const;
export type ContactInteractionKind = (typeof CONTACT_INTERACTION_KINDS)[number];

export const CONTACT_APPLICATION_ROLES = ["recruiter", "hiring_manager", "referrer", "interviewer", "other"] as const;
export type ContactApplicationRole = (typeof CONTACT_APPLICATION_ROLES)[number];

export interface Contact {
    id: string;
    name: string;
    company: string | null;
    role: string | null;
    email: string | null;
    phone: string | null;
    linkedin_url: string | null;
    how_met: string | null;
    tags: string[];
    notes: string;
    /** Rhythm: reach out again this many days after the last contact. */
    follow_up_every_days: number | null;
    /** Explicit next follow-up; wins over the rhythm. */
    next_follow_up_at: string | null;
    created_at: string;
    updated_at: string;
}

/** Fields the user edits. On update, the fields left out keep their value. */
export type ContactInput = { name: string } & Partial<Omit<Contact, "id" | "name" | "created_at" | "updated_at">>;

export interface ContactInteraction {
    id: number;
    contact_id: string;
    kind: ContactInteractionKind;
    happened_at: string;
    note: string;
    /** The application it was about, if any. */
    application_id: string | null;
}

export interface ContactInteractionInput {
    kind: ContactInteractionKind;
    /** Defaults to now. */
    happened_at?: string;
    note?: string;
    application_id?: string | null;
}

/** A contact with what is computed from its interactions. */
export interface ContactSummary extends Contact {
    /** Latest interaction, null before the first one. */
    last_contact_at: string | null;
    /** When to reach out again: the explicit date, else the rhythm counted from the last contact. */
    follow_up_at: string | null;
}

/** An application a contact is linked to, as shown on the contact. */
export interface ContactLinkedApplication {
    id: string;
    company_name: string;
    job_title: string;
    status: JobApplicationStatus;
    link_role: ContactApplicationRole;
}

export interface ContactDetails extends ContactSummary {
    /** Most recent first. */
    interactions: ContactInteraction[];
    applications: ContactLinkedApplication[];
}

/** A contact as shown on an application. */
export interface ApplicationContact extends ContactSummary {
    link_role: ContactApplicationRole;
}

export type ContactSort = "name" | "last_contact" | "follow_up";

export interface ContactListQuery {
    /** Matches name, company, role, how you met, notes and tags. */
    search?: string;
    tag?: string;
    sort?: ContactSort;
}

export const MAX_CONTACT_NAME_LENGTH = 200;
export const MAX_CONTACT_NOTES_LENGTH = 10000;
export const MAX_CONTACT_TAGS = 20;
export const MAX_CONTACT_TAG_LENGTH = 40;
export const MAX_INTERACTION_NOTE_LENGTH = 5000;
export const MAX_FOLLOW_UP_EVERY_DAYS = 3650;
