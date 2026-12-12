import { JobApplicationManager } from "../jobApplications/jobApplicationManager";
import { ContactManager } from "./ContactManager";

let instance: ContactManager | null = null;

/** App-wide contacts, stored in the open profile's database. */
export function getContactManager(): ContactManager {
    if (!instance) {
        const jobs = JobApplicationManager.getInstance();
        instance = new ContactManager({
            getDb: () => jobs.getDb(),
            isReady: () => jobs.isConnected(),
        });
    }
    return instance;
}
