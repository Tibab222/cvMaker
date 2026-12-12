import type { ContactResult, ContactsApi } from "../../../shared/contacts.types";
import type { ContactManager } from "./ContactManager";

type ContactHandlers = { [Method in keyof ContactsApi]: (...args: Parameters<ContactsApi[Method]>) => Awaited<ReturnType<ContactsApi[Method]>> };

function result<T>(change: () => T): ContactResult<T> {
    try {
        return { ok: true, value: change() };
    } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
}

/** What each `contacts:<method>` IPC call runs. Changes return the manager's message instead of rejecting. */
export function contactHandlers(contacts: ContactManager): ContactHandlers {
    return {
        list: (query) => contacts.list(query),
        get: (id) => result(() => contacts.get(id)),
        create: (input) => result(() => contacts.create(input)),
        update: (id, patch) => result(() => contacts.update(id, patch)),
        remove: (id) => contacts.delete(id),
        logInteraction: (contactId, input) => result(() => contacts.logInteraction(contactId, input)),
        removeInteraction: (id) => contacts.deleteInteraction(id),
        linkApplication: (contactId, applicationId, role) => result(() => contacts.linkApplication(contactId, applicationId, role)),
        unlinkApplication: (contactId, applicationId) => contacts.unlinkApplication(contactId, applicationId),
        forApplication: (applicationId) => contacts.contactsForApplication(applicationId),
        suggestedForApplication: (applicationId) => contacts.suggestedContactsForApplication(applicationId),
        suggestedApplications: (contactId) => contacts.suggestedApplicationsForContact(contactId),
        dueFollowUps: () => contacts.dueFollowUps(),
    };
}
