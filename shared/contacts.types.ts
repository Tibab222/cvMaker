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
    /** What was last written about them, in the latest interaction that has a note. */
    last_note: string | null;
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

/** An application at a contact's company, as suggested on the contact. */
export type ContactSuggestedApplication = Omit<ContactLinkedApplication, "link_role">;

/** What a change returns to the UI: the saved value, or the message to show. */
export type ContactResult<T> = { ok: true; value: T } | { ok: false; error: string };

/** Contacts as the UI calls them (`window.api.contacts`). Each method is the IPC channel `contacts:<method>`. */
export interface ContactsApi {
    list(query?: ContactListQuery): Promise<ContactSummary[]>;
    get(id: string): Promise<ContactResult<ContactDetails>>;
    create(input: ContactInput): Promise<ContactResult<ContactSummary>>;
    /** The fields left out keep their value; null clears one. */
    update(id: string, patch: Partial<ContactInput>): Promise<ContactResult<ContactSummary>>;
    /** Its interactions and links go with it. */
    remove(id: string): Promise<boolean>;
    logInteraction(contactId: string, input: ContactInteractionInput): Promise<ContactResult<ContactInteraction>>;
    removeInteraction(id: number): Promise<boolean>;
    /** Linking again changes the role. */
    linkApplication(contactId: string, applicationId: string, role: ContactApplicationRole): Promise<ContactResult<ContactDetails>>;
    unlinkApplication(contactId: string, applicationId: string): Promise<boolean>;
    forApplication(applicationId: string): Promise<ApplicationContact[]>;
    /** Contacts at the application's company, not linked to it yet. */
    suggestedForApplication(applicationId: string): Promise<ContactSummary[]>;
    /** Applications at the contact's company, not linked to it yet. */
    suggestedApplications(contactId: string): Promise<ContactSuggestedApplication[]>;
    /** Contacts to reach out to now, the most overdue first. */
    dueFollowUps(): Promise<ContactSummary[]>;
}

/** Listed for the preload and the renderer, which build `window.api.contacts` from it. */
export const CONTACTS_API_METHODS = [
    "list", "get", "create", "update", "remove",
    "logInteraction", "removeInteraction",
    "linkApplication", "unlinkApplication",
    "forApplication", "suggestedForApplication", "suggestedApplications", "dueFollowUps",
] as const satisfies readonly (keyof ContactsApi)[];

export const contactsChannel = (method: keyof ContactsApi): string => `contacts:${method}`;

export const MAX_CONTACT_NAME_LENGTH = 200;
export const MAX_CONTACT_NOTES_LENGTH = 10000;
export const MAX_CONTACT_TAGS = 20;
export const MAX_CONTACT_TAG_LENGTH = 40;
export const MAX_INTERACTION_NOTE_LENGTH = 5000;
export const MAX_FOLLOW_UP_EVERY_DAYS = 3650;
