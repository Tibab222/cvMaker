import crypto from "node:crypto";
import type Database from "better-sqlite3";
import {
    CONTACT_APPLICATION_ROLES,
    CONTACT_INTERACTION_KINDS,
    MAX_CONTACT_NAME_LENGTH,
    MAX_CONTACT_NOTES_LENGTH,
    MAX_CONTACT_TAG_LENGTH,
    MAX_CONTACT_TAGS,
    MAX_FOLLOW_UP_EVERY_DAYS,
    MAX_INTERACTION_NOTE_LENGTH,
    type ApplicationContact,
    type Contact,
    type ContactApplicationRole,
    type ContactDetails,
    type ContactInput,
    type ContactInteraction,
    type ContactInteractionInput,
    type ContactLinkedApplication,
    type ContactListQuery,
    type ContactSuggestedApplication,
    type ContactSummary,
} from "../../../shared/contacts.types";
import { sameCompany } from "../discovery/DiscoveryManager";
import { isFollowUpDue, nextFollowUp } from "./followUp";

/**
 * Contacts: a small local CRM stored in the open profile's database, next to the applications it can be linked to.
 *
 * Electron-free on purpose (dependencies are injected), so it can be exercised from plain Node.
 */

export interface ContactManagerDeps {
    getDb: () => Database.Database;
    isReady: () => boolean;
}

interface ContactRow extends Omit<Contact, "tags"> {
    tags: string;
    last_contact_at: string | null;
}

type EditableFields = Omit<Contact, "id" | "created_at" | "updated_at">;

const MAX_FIELD_LENGTH = 200;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** One line, single spaces; empty becomes null. */
const line = (text: unknown): string | null => {
    const clean = typeof text === "string" ? text.replace(/\s+/g, " ").trim() : "";
    return clean || null;
};
/** Line breaks kept. */
const multiline = (text: unknown): string => (typeof text === "string" ? text.replace(/\r\n/g, "\n").replace(/[ \t]+$/gm, "").trim() : "");

const isoDate = (value: unknown, label: string): string | null => {
    if (value === null || value === undefined || value === "") return null;
    const at = typeof value === "string" ? Date.parse(value) : NaN;
    if (Number.isNaN(at)) throw new Error(`${label} is not a valid date.`);
    return new Date(at).toISOString();
};

const parseTags = (json: string): string[] => {
    try {
        const tags = JSON.parse(json);
        return Array.isArray(tags) ? tags.filter((tag): tag is string => typeof tag === "string") : [];
    } catch {
        return [];
    }
};

/** For LIKE ... ESCAPE '\' */
const likeTerm = (term: string) => `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

const SUMMARY_SELECT = `
    SELECT c.*, (SELECT MAX(i.happened_at) FROM contact_interactions i WHERE i.contact_id = c.id) AS last_contact_at
    FROM contacts c
`;

export class ContactManager {
    private readonly deps: ContactManagerDeps;

    constructor(deps: ContactManagerDeps) {
        this.deps = deps;
    }

    private db(): Database.Database {
        if (!this.deps.isReady()) throw new Error("Open a profile first.");
        return this.deps.getDb();
    }

    private toSummary(row: ContactRow): ContactSummary {
        const contact: Contact = {
            id: row.id,
            name: row.name,
            company: row.company,
            role: row.role,
            email: row.email,
            phone: row.phone,
            linkedin_url: row.linkedin_url,
            how_met: row.how_met,
            tags: parseTags(row.tags),
            notes: row.notes,
            follow_up_every_days: row.follow_up_every_days,
            next_follow_up_at: row.next_follow_up_at,
            created_at: row.created_at,
            updated_at: row.updated_at,
        };
        return { ...contact, last_contact_at: row.last_contact_at, follow_up_at: nextFollowUp(contact, row.last_contact_at) };
    }

    private summary(id: string): ContactSummary {
        const row = this.db().prepare(`${SUMMARY_SELECT} WHERE c.id = ?`).get(id) as ContactRow | undefined;
        if (!row) throw new Error("This contact no longer exists.");
        return this.toSummary(row);
    }

    private checked(input: Partial<ContactInput>): EditableFields {
        const name = line(input.name);
        if (!name) throw new Error("Give the contact a name.");
        if (name.length > MAX_CONTACT_NAME_LENGTH) throw new Error(`Keep the name under ${MAX_CONTACT_NAME_LENGTH} characters.`);

        const short = (value: unknown, label: string) => {
            const text = line(value);
            if (text && text.length > MAX_FIELD_LENGTH) throw new Error(`Keep ${label} under ${MAX_FIELD_LENGTH} characters.`);
            return text;
        };

        const email = short(input.email, "the email");
        if (email && !EMAIL.test(email)) throw new Error("This email address does not look right.");

        const linkedin = short(input.linkedin_url, "the LinkedIn link");
        if (linkedin) {
            let protocol = "";
            try {
                protocol = new URL(linkedin).protocol;
            } catch { /* checked below */ }
            if (protocol !== "https:" && protocol !== "http:") throw new Error("Paste the full LinkedIn link (https://…).");
        }

        const notes = multiline(input.notes);
        if (notes.length > MAX_CONTACT_NOTES_LENGTH) throw new Error(`Keep the notes under ${MAX_CONTACT_NOTES_LENGTH} characters.`);

        const tags: string[] = [];
        for (const tag of Array.isArray(input.tags) ? input.tags : []) {
            const clean = line(tag);
            if (!clean || tags.some((kept) => kept.toLowerCase() === clean.toLowerCase())) continue;
            if (clean.length > MAX_CONTACT_TAG_LENGTH) throw new Error(`Keep each tag under ${MAX_CONTACT_TAG_LENGTH} characters.`);
            tags.push(clean);
        }
        if (tags.length > MAX_CONTACT_TAGS) throw new Error(`Use at most ${MAX_CONTACT_TAGS} tags.`);

        const every = input.follow_up_every_days ?? null;
        if (every !== null && (!Number.isInteger(every) || every < 1 || every > MAX_FOLLOW_UP_EVERY_DAYS)) {
            throw new Error(`The follow-up rhythm is a number of days between 1 and ${MAX_FOLLOW_UP_EVERY_DAYS}.`);
        }

        return {
            name,
            company: short(input.company, "the company"),
            role: short(input.role, "the role"),
            email,
            phone: short(input.phone, "the phone number"),
            linkedin_url: linkedin,
            how_met: short(input.how_met, "how you met"),
            tags,
            notes,
            follow_up_every_days: every,
            next_follow_up_at: isoDate(input.next_follow_up_at, "The follow-up date"),
        };
    }

    private applicationExists(applicationId: string): boolean {
        return Boolean(this.db().prepare(`SELECT 1 FROM applications WHERE id = ?`).get(applicationId));
    }

    /** Sorted by name unless asked otherwise; "last contact" puts the most recent first, "follow-up" the most urgent. */
    public list(query: ContactListQuery = {}): ContactSummary[] {
        if (!this.deps.isReady()) return [];
        const where: string[] = [];
        const params: string[] = [];
        for (const term of (line(query.search) ?? "").split(" ").filter(Boolean)) {
            where.push(`(c.name || ' ' || IFNULL(c.company, '') || ' ' || IFNULL(c.role, '') || ' ' || IFNULL(c.how_met, '') || ' ' || c.notes || ' ' || c.tags) LIKE ? ESCAPE '\\'`);
            params.push(likeTerm(term));
        }
        const tag = line(query.tag);
        if (tag) {
            where.push(`EXISTS (SELECT 1 FROM json_each(c.tags) WHERE json_each.value = ? COLLATE NOCASE)`);
            params.push(tag);
        }
        const rows = this.db().prepare(`${SUMMARY_SELECT} ${where.length ? `WHERE ${where.join(" AND ")}` : ""}`).all(...params) as ContactRow[];
        const contacts = rows.map((row) => this.toSummary(row));

        const byName = (a: ContactSummary, b: ContactSummary) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
        // missing dates go last in both directions
        const byDate = (a: string | null, b: string | null, direction: 1 | -1) =>
            a && b ? direction * (Date.parse(a) - Date.parse(b)) : a ? -1 : b ? 1 : 0;
        switch (query.sort) {
            case "last_contact":
                return contacts.sort((a, b) => byDate(a.last_contact_at, b.last_contact_at, -1) || byName(a, b));
            case "follow_up":
                return contacts.sort((a, b) => byDate(a.follow_up_at, b.follow_up_at, 1) || byName(a, b));
            default:
                return contacts.sort(byName);
        }
    }

    public get(id: string): ContactDetails {
        const contact = this.summary(id);
        const db = this.db();
        const interactions = db.prepare(`
            SELECT * FROM contact_interactions WHERE contact_id = ? ORDER BY happened_at DESC, id DESC
        `).all(id) as ContactInteraction[];
        const applications = db.prepare(`
            SELECT a.id, a.company_name, a.job_title, a.status, l.role AS link_role
            FROM contact_applications l
            JOIN applications a ON a.id = l.application_id
            WHERE l.contact_id = ?
            ORDER BY COALESCE(a.applied_at, a.created_at) DESC
        `).all(id) as ContactLinkedApplication[];
        return { ...contact, interactions, applications };
    }

    public create(input: ContactInput, now = new Date()): ContactSummary {
        const fields = this.checked(input);
        const id = crypto.randomUUID();
        const at = now.toISOString();
        this.db().prepare(`
            INSERT INTO contacts (id, name, company, role, email, phone, linkedin_url, how_met, tags, notes,
                                  follow_up_every_days, next_follow_up_at, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(id, fields.name, fields.company, fields.role, fields.email, fields.phone, fields.linkedin_url, fields.how_met,
            JSON.stringify(fields.tags), fields.notes, fields.follow_up_every_days, fields.next_follow_up_at, at, at);
        return this.summary(id);
    }

    /** Fields left out of `patch` keep their value; pass null to clear one. */
    public update(id: string, patch: Partial<ContactInput>, now = new Date()): ContactSummary {
        const current = this.summary(id);
        const defined = Object.fromEntries(Object.entries(patch ?? {}).filter(([, value]) => value !== undefined));
        const fields = this.checked({ ...current, ...defined });
        this.db().prepare(`
            UPDATE contacts SET name = ?, company = ?, role = ?, email = ?, phone = ?, linkedin_url = ?, how_met = ?, tags = ?,
                                notes = ?, follow_up_every_days = ?, next_follow_up_at = ?, updated_at = ?
            WHERE id = ?
        `).run(fields.name, fields.company, fields.role, fields.email, fields.phone, fields.linkedin_url, fields.how_met,
            JSON.stringify(fields.tags), fields.notes, fields.follow_up_every_days, fields.next_follow_up_at, now.toISOString(), id);
        return this.summary(id);
    }

    public delete(id: string): boolean {
        if (!this.deps.isReady()) return false;
        const db = this.db();
        return db.transaction(() => {
            // explicit, in case foreign keys were off for this connection
            db.prepare(`DELETE FROM contact_interactions WHERE contact_id = ?`).run(id);
            db.prepare(`DELETE FROM contact_applications WHERE contact_id = ?`).run(id);
            return db.prepare(`DELETE FROM contacts WHERE id = ?`).run(id).changes > 0;
        })();
    }

    /** Logging an interaction on or after the planned follow-up date clears that date: the follow-up happened. */
    public logInteraction(contactId: string, input: ContactInteractionInput, now = new Date()): ContactInteraction {
        const contact = this.summary(contactId);
        if (!CONTACT_INTERACTION_KINDS.includes(input?.kind)) throw new Error("Choose what kind of interaction it was.");
        const happenedAt = isoDate(input.happened_at, "The date") ?? now.toISOString();
        const note = multiline(input.note);
        if (note.length > MAX_INTERACTION_NOTE_LENGTH) throw new Error(`Keep the note under ${MAX_INTERACTION_NOTE_LENGTH} characters.`);
        const applicationId = line(input.application_id);
        if (applicationId && !this.applicationExists(applicationId)) throw new Error("This application no longer exists.");

        const db = this.db();
        const id = db.transaction(() => {
            const result = db.prepare(`
                INSERT INTO contact_interactions (contact_id, kind, happened_at, note, application_id) VALUES (?, ?, ?, ?, ?)
            `).run(contactId, input.kind, happenedAt, note, applicationId);
            if (contact.next_follow_up_at && Date.parse(contact.next_follow_up_at) <= Date.parse(happenedAt)) {
                db.prepare(`UPDATE contacts SET next_follow_up_at = NULL, updated_at = ? WHERE id = ?`).run(now.toISOString(), contactId);
            }
            return Number(result.lastInsertRowid);
        })();
        return db.prepare(`SELECT * FROM contact_interactions WHERE id = ?`).get(id) as ContactInteraction;
    }

    public deleteInteraction(id: number): boolean {
        if (!this.deps.isReady()) return false;
        return this.db().prepare(`DELETE FROM contact_interactions WHERE id = ?`).run(id).changes > 0;
    }

    /** Links the contact to an application, or changes its role on it. */
    public linkApplication(contactId: string, applicationId: string, role: ContactApplicationRole): ContactDetails {
        this.summary(contactId);
        if (!CONTACT_APPLICATION_ROLES.includes(role)) throw new Error("Choose the contact's role on this application.");
        if (typeof applicationId !== "string" || !this.applicationExists(applicationId)) throw new Error("This application no longer exists.");
        this.db().prepare(`
            INSERT INTO contact_applications (contact_id, application_id, role) VALUES (?, ?, ?)
            ON CONFLICT (contact_id, application_id) DO UPDATE SET role = excluded.role
        `).run(contactId, applicationId, role);
        return this.get(contactId);
    }

    public unlinkApplication(contactId: string, applicationId: string): boolean {
        if (!this.deps.isReady()) return false;
        return this.db().prepare(`DELETE FROM contact_applications WHERE contact_id = ? AND application_id = ?`)
            .run(contactId, applicationId).changes > 0;
    }

    /** By name. */
    public contactsForApplication(applicationId: string): ApplicationContact[] {
        if (!this.deps.isReady() || typeof applicationId !== "string") return [];
        const rows = this.db().prepare(`
            SELECT c.*, l.role AS link_role,
                   (SELECT MAX(i.happened_at) FROM contact_interactions i WHERE i.contact_id = c.id) AS last_contact_at
            FROM contact_applications l
            JOIN contacts c ON c.id = l.contact_id
            WHERE l.application_id = ?
        `).all(applicationId) as (ContactRow & { link_role: ContactApplicationRole })[];
        return rows
            .map((row) => ({ ...this.toSummary(row), link_role: row.link_role }))
            .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
    }

    /**
     * Contacts who work where the application is and are not linked to it yet: people worth reaching out to about it.
     * The most recently contacted first.
     */
    public suggestedContactsForApplication(applicationId: string): ContactSummary[] {
        if (!this.deps.isReady() || typeof applicationId !== "string") return [];
        const application = this.db().prepare(`SELECT company_name FROM applications WHERE id = ?`).get(applicationId) as { company_name: string } | undefined;
        if (!application) return [];
        const linked = new Set(this.contactsForApplication(applicationId).map((contact) => contact.id));
        return this.list({ sort: "last_contact" })
            .filter((contact) => !linked.has(contact.id) && contact.company && sameCompany(contact.company, application.company_name));
    }

    /** Applications at the contact's company that the contact is not linked to yet, the most recent first. */
    public suggestedApplicationsForContact(contactId: string): ContactSuggestedApplication[] {
        if (!this.deps.isReady() || typeof contactId !== "string") return [];
        const company = (this.db().prepare(`SELECT company FROM contacts WHERE id = ?`).get(contactId) as { company: string | null } | undefined)?.company;
        if (!company) return [];
        const linked = new Set((this.db().prepare(`SELECT application_id FROM contact_applications WHERE contact_id = ?`)
            .all(contactId) as { application_id: string }[]).map((row) => row.application_id));
        const applications = this.db().prepare(`
            SELECT id, company_name, job_title, status FROM applications ORDER BY COALESCE(applied_at, created_at) DESC
        `).all() as ContactSuggestedApplication[];
        return applications.filter((application) => !linked.has(application.id) && sameCompany(application.company_name, company));
    }

    /** Contacts to reach out to by `at`, the most overdue first. */
    public dueFollowUps(at = new Date()): ContactSummary[] {
        return this.list({ sort: "follow_up" }).filter((contact) => isFollowUpDue(contact.follow_up_at, at));
    }
}
