import type { Reminder } from "../../shared/jobApplications.type";
import { getContactManager } from "./contacts";
import { contactReminder } from "./contacts/followUp";
import { JobApplicationManager, sortReminders } from "./jobApplications/jobApplicationManager";

/** Dashboard and Claude reminders: the applications' ones and the contacts to follow up, most urgent first. */
export function getReminders(limit = 8, at = new Date()): Reminder[] {
    const contacts = getContactManager().dueFollowUps(at).flatMap((contact) => contactReminder(contact, at) ?? []);
    return sortReminders<Reminder>([...JobApplicationManager.getInstance().getReminders(Infinity, at), ...contacts]).slice(0, limit);
}
