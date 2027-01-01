import Database from 'better-sqlite3';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { runMigrations } from '../db/migrations';
import { MIGRATIONS } from '../jobApplications/jobApplicationDb';
import { ContactManager } from './ContactManager';

const NOW = new Date('2026-06-01T12:00:00.000Z');
const daysAfter = (iso: string, days: number) => new Date(Date.parse(iso) + days * 86_400_000).toISOString();

let db: Database.Database;
let contacts: ContactManager;

function openDb(migrations = MIGRATIONS) {
  const database = new Database(':memory:');
  runMigrations(database, migrations, 'test');
  database.pragma('foreign_keys = ON');
  return database;
}

function addApplication(id: string, company = 'Acme', title = 'Developer') {
  db.prepare(`INSERT INTO applications (id, job_title, company_name, status) VALUES (?, ?, ?, 'APPLIED')`).run(id, title, company);
}

beforeEach(() => {
  db = openDb();
  contacts = new ContactManager({ getDb: () => db, isReady: () => true });
});

afterEach(() => db.close());

describe('migration 12', () => {
  it('adds the contact tables to a v0.3.0 database without touching its data', () => {
    const old = openDb(MIGRATIONS.slice(0, 11));
    old.prepare(`INSERT INTO applications (id, job_title, company_name, status) VALUES ('a1', 'Developer', 'Acme', 'INTERVIEW')`).run();
    old.prepare(`INSERT INTO application_events (application_id, event_type, description) VALUES ('a1', 'NOTE_ADDED', 'Called back')`).run();
    old.prepare(`INSERT INTO interview_questions (id, question) VALUES ('q1', 'Tell me about yourself')`).run();
    old.prepare(`INSERT INTO interview_question_applications (question_id, application_id) VALUES ('q1', 'a1')`).run();

    runMigrations(old, MIGRATIONS.slice(0, 12), 'test');

    expect(old.pragma('user_version', { simple: true })).toBe(12);
    expect(old.prepare(`SELECT status FROM applications WHERE id = 'a1'`).get()).toEqual({ status: 'INTERVIEW' });
    expect(old.prepare(`SELECT COUNT(*) AS n FROM application_events`).get()).toEqual({ n: 1 });
    expect(old.prepare(`SELECT COUNT(*) AS n FROM interview_question_applications`).get()).toEqual({ n: 1 });
    const tables = (old.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'contact%'`).all() as { name: string }[])
      .map((table) => table.name)
      .sort();
    expect(tables).toEqual(['contact_applications', 'contact_interactions', 'contacts']);
    old.close();
  });
});

describe('create, update, delete', () => {
  it('cleans the fields and keeps the tags unique', () => {
    const contact = contacts.create({
      name: '  Marie   Curie ',
      company: 'Acme',
      how_met: 'React meetup',
      email: 'marie@acme.io',
      linkedin_url: 'https://www.linkedin.com/in/marie',
      tags: ['Recruiter', 'recruiter', ' mentor '],
    }, NOW);

    expect(contact.name).toBe('Marie Curie');
    expect(contact.tags).toEqual(['Recruiter', 'mentor']);
    expect(contact.phone).toBeNull();
    expect(contact.created_at).toBe(NOW.toISOString());
    expect(contact.last_contact_at).toBeNull();
    expect(contact.follow_up_at).toBeNull();
  });

  it('refuses a contact without a name, a bad email or a link that is not a URL', () => {
    expect(() => contacts.create({ name: '   ' })).toThrow(/name/);
    expect(() => contacts.create({ name: 'Paul', email: 'paul@' })).toThrow(/email/);
    expect(() => contacts.create({ name: 'Paul', linkedin_url: 'linkedin.com/in/paul' })).toThrow(/LinkedIn/);
    expect(() => contacts.create({ name: 'Paul', follow_up_every_days: 0 })).toThrow(/rhythm/);
  });

  it('updates only the fields given, and clears a field set to null', () => {
    const contact = contacts.create({ name: 'Paul', company: 'Acme', role: 'Recruiter' }, NOW);
    const later = new Date('2026-06-02T08:00:00.000Z');

    const updated = contacts.update(contact.id, { notes: 'Prefers calls', role: null }, later);

    expect(updated.company).toBe('Acme');
    expect(updated.role).toBeNull();
    expect(updated.notes).toBe('Prefers calls');
    expect(updated.updated_at).toBe(later.toISOString());
  });

  it('deletes the contact with its interactions and links, and keeps the application', () => {
    addApplication('a1');
    const contact = contacts.create({ name: 'Paul' });
    contacts.logInteraction(contact.id, { kind: 'call' });
    contacts.linkApplication(contact.id, 'a1', 'recruiter');

    expect(contacts.delete(contact.id)).toBe(true);

    expect(() => contacts.get(contact.id)).toThrow(/no longer exists/);
    expect(db.prepare(`SELECT COUNT(*) AS n FROM contact_interactions`).get()).toEqual({ n: 0 });
    expect(db.prepare(`SELECT COUNT(*) AS n FROM contact_applications`).get()).toEqual({ n: 0 });
    expect(db.prepare(`SELECT COUNT(*) AS n FROM applications`).get()).toEqual({ n: 1 });
  });
});

describe('interactions and follow-ups', () => {
  it('takes the last contact from the latest interaction and counts the rhythm from it', () => {
    const contact = contacts.create({ name: 'Paul', follow_up_every_days: 30 }, NOW);
    expect(contacts.get(contact.id).follow_up_at).toBe(daysAfter(NOW.toISOString(), 30));

    contacts.logInteraction(contact.id, { kind: 'message', happened_at: '2026-06-10T09:00:00.000Z', note: 'Sent my resume' });
    contacts.logInteraction(contact.id, { kind: 'call', happened_at: '2026-06-05T09:00:00.000Z' });

    const details = contacts.get(contact.id);
    expect(details.last_contact_at).toBe('2026-06-10T09:00:00.000Z');
    expect(details.follow_up_at).toBe(daysAfter('2026-06-10T09:00:00.000Z', 30));
    expect(details.interactions.map((interaction) => interaction.kind)).toEqual(['message', 'call']);
  });

  it('clears the planned follow-up date once an interaction happens on or after it', () => {
    const contact = contacts.create({ name: 'Paul', next_follow_up_at: '2026-06-15', follow_up_every_days: 90 }, NOW);
    contacts.logInteraction(contact.id, { kind: 'call', happened_at: '2026-06-10T09:00:00.000Z' });
    expect(contacts.get(contact.id).next_follow_up_at).not.toBeNull();

    contacts.logInteraction(contact.id, { kind: 'call', happened_at: '2026-06-16T09:00:00.000Z' });

    const details = contacts.get(contact.id);
    expect(details.next_follow_up_at).toBeNull();
    expect(details.follow_up_at).toBe(daysAfter('2026-06-16T09:00:00.000Z', 90));
  });

  it('refuses an unknown kind or application', () => {
    const contact = contacts.create({ name: 'Paul' });
    // @ts-expect-error not a kind
    expect(() => contacts.logInteraction(contact.id, { kind: 'email' })).toThrow(/kind/);
    expect(() => contacts.logInteraction(contact.id, { kind: 'call', application_id: 'missing' })).toThrow(/application/);
  });

  it('deletes one interaction', () => {
    const contact = contacts.create({ name: 'Paul' });
    const interaction = contacts.logInteraction(contact.id, { kind: 'call' });

    expect(contacts.deleteInteraction(interaction.id)).toBe(true);
    expect(contacts.get(contact.id).interactions).toEqual([]);
  });

  it('lists the due follow-ups, most overdue first', () => {
    contacts.create({ name: 'Later', next_follow_up_at: '2026-07-01' }, NOW);
    contacts.create({ name: 'Overdue', next_follow_up_at: '2026-05-01' }, NOW);
    contacts.create({ name: 'Today', next_follow_up_at: '2026-06-01' }, NOW);
    contacts.create({ name: 'Never' }, NOW);

    expect(contacts.dueFollowUps(NOW).map((contact) => contact.name)).toEqual(['Overdue', 'Today']);
  });
});

describe('last note', () => {
  it('is the note of the latest interaction that has one', () => {
    const contact = contacts.create({ name: 'Marie Curie' }, NOW);
    expect(contact.last_note).toBeNull();

    contacts.logInteraction(contact.id, { kind: 'meeting', happened_at: '2026-05-01T09:00:00.000Z', note: 'I owe her a coffee' });
    contacts.logInteraction(contact.id, { kind: 'message', happened_at: '2026-03-01T09:00:00.000Z', note: 'Older' });
    contacts.logInteraction(contact.id, { kind: 'call', happened_at: '2026-05-20T09:00:00.000Z' });

    expect(contacts.list()[0]).toMatchObject({ last_note: 'I owe her a coffee', last_contact_at: '2026-05-20T09:00:00.000Z' });
  });
});

describe('list', () => {
  beforeEach(() => {
    contacts.create({ name: 'bob Martin', company: 'Globex', tags: ['mentor'] }, NOW);
    contacts.create({ name: 'Alice Durand', company: 'Acme', how_met: 'React meetup', tags: ['Recruiter'] }, NOW);
    contacts.create({ name: 'Chloé 100% Dupont', company: 'Initech', notes: 'Former colleague' }, NOW);
  });

  it('sorts by name, ignoring case', () => {
    expect(contacts.list().map((contact) => contact.name)).toEqual(['Alice Durand', 'bob Martin', 'Chloé 100% Dupont']);
  });

  it('searches every word across the fields, and treats % as a character', () => {
    expect(contacts.list({ search: 'react acme' }).map((contact) => contact.name)).toEqual(['Alice Durand']);
    expect(contacts.list({ search: 'colleague' }).map((contact) => contact.name)).toEqual(['Chloé 100% Dupont']);
    expect(contacts.list({ search: '100%' }).map((contact) => contact.name)).toEqual(['Chloé 100% Dupont']);
    expect(contacts.list({ search: '%' })).toHaveLength(1);
  });

  it('filters by tag, ignoring case', () => {
    expect(contacts.list({ tag: 'recruiter' }).map((contact) => contact.name)).toEqual(['Alice Durand']);
  });

  it('sorts by last contact, the most recent first and never-contacted last', () => {
    const [alice, bob] = contacts.list();
    contacts.logInteraction(alice.id, { kind: 'call', happened_at: '2026-05-01T09:00:00.000Z' });
    contacts.logInteraction(bob.id, { kind: 'call', happened_at: '2026-05-20T09:00:00.000Z' });

    expect(contacts.list({ sort: 'last_contact' }).map((contact) => contact.name)).toEqual(['bob Martin', 'Alice Durand', 'Chloé 100% Dupont']);
  });
});

describe('applications', () => {
  it('links a contact to applications, updates the role, and unlinks', () => {
    addApplication('a1', 'Acme', 'Frontend developer');
    addApplication('a2', 'Globex', 'Backend developer');
    const contact = contacts.create({ name: 'Paul' });

    contacts.linkApplication(contact.id, 'a1', 'recruiter');
    contacts.linkApplication(contact.id, 'a2', 'referrer');
    const details = contacts.linkApplication(contact.id, 'a1', 'hiring_manager');

    expect(details.applications.map((application) => [application.id, application.link_role]).sort()).toEqual([['a1', 'hiring_manager'], ['a2', 'referrer']]);
    expect(contacts.contactsForApplication('a1')).toMatchObject([{ name: 'Paul', link_role: 'hiring_manager' }]);

    expect(contacts.unlinkApplication(contact.id, 'a1')).toBe(true);
    expect(contacts.contactsForApplication('a1')).toEqual([]);
  });

  it('refuses a missing application or an unknown role', () => {
    addApplication('a1');
    const contact = contacts.create({ name: 'Paul' });

    expect(() => contacts.linkApplication(contact.id, 'missing', 'recruiter')).toThrow(/application/);
    // @ts-expect-error not a role
    expect(() => contacts.linkApplication(contact.id, 'a1', 'boss')).toThrow(/role/);
  });

  it('suggests the contacts who work where an application is, and not those already linked', () => {
    addApplication('a1', 'Bank of Montreal Inc.');
    const recent = contacts.create({ name: 'Recent', company: 'bank of montréal' });
    const older = contacts.create({ name: 'Older', company: 'Bank of Montreal' });
    const linked = contacts.create({ name: 'Linked', company: 'BMO Bank of Montreal' });
    contacts.create({ name: 'Elsewhere', company: 'Acme' });
    contacts.create({ name: 'No company' });
    contacts.logInteraction(older.id, { kind: 'call', happened_at: '2026-05-01T09:00:00.000Z' });
    contacts.logInteraction(recent.id, { kind: 'call', happened_at: '2026-05-20T09:00:00.000Z' });
    contacts.linkApplication(linked.id, 'a1', 'recruiter');

    expect(contacts.suggestedContactsForApplication('a1').map((contact) => contact.name)).toEqual(['Recent', 'Older']);
    expect(contacts.suggestedContactsForApplication('missing')).toEqual([]);
  });

  it('suggests the applications at a contact\'s company, and not those already linked', () => {
    addApplication('a1', 'Shopify Canada', 'Frontend developer');
    addApplication('a2', 'Shopify', 'Backend developer');
    addApplication('a3', 'Acme');
    const contact = contacts.create({ name: 'Paul', company: 'Shopify' });
    contacts.linkApplication(contact.id, 'a2', 'referrer');

    expect(contacts.suggestedApplicationsForContact(contact.id).map((application) => application.id)).toEqual(['a1']);
    expect(contacts.suggestedApplicationsForContact(contacts.create({ name: 'No company' }).id)).toEqual([]);
  });

  it('keeps the contact when its application is deleted: the link goes, the interaction stays', () => {
    addApplication('a1');
    const contact = contacts.create({ name: 'Paul' });
    contacts.linkApplication(contact.id, 'a1', 'recruiter');
    contacts.logInteraction(contact.id, { kind: 'interview', application_id: 'a1' });

    db.prepare(`DELETE FROM applications WHERE id = 'a1'`).run();

    const details = contacts.get(contact.id);
    expect(details.applications).toEqual([]);
    expect(details.interactions).toMatchObject([{ kind: 'interview', application_id: null }]);
  });
});
