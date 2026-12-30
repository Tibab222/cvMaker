import Database from 'better-sqlite3';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CONTACTS_API_METHODS, type ContactResult } from '../../../shared/contacts.types';
import { runMigrations } from '../db/migrations';
import { MIGRATIONS } from '../jobApplications/jobApplicationDb';
import { ContactManager } from './ContactManager';
import { contactHandlers } from './contactsIpc';

let db: Database.Database;
let ready: boolean;
let handlers: ReturnType<typeof contactHandlers>;

function addApplication(id: string, company = 'Acme', title = 'Developer') {
  db.prepare(`INSERT INTO applications (id, job_title, company_name, status) VALUES (?, ?, ?, 'APPLIED')`).run(id, title, company);
}

function valueOf<T>(result: ContactResult<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

beforeEach(() => {
  db = new Database(':memory:');
  runMigrations(db, MIGRATIONS, 'test');
  db.pragma('foreign_keys = ON');
  ready = true;
  handlers = contactHandlers(new ContactManager({ getDb: () => db, isReady: () => ready }));
});

afterEach(() => db.close());

it('has a handler for every contacts API method, and nothing more', () => {
  expect(Object.keys(handlers).sort()).toEqual([...CONTACTS_API_METHODS].sort());
});

describe('create', () => {
  it('returns the message instead of throwing when the name is blank', () => {
    expect(handlers.create({ name: '  ' })).toEqual({ ok: false, error: 'Give the contact a name.' });
    expect(handlers.list()).toEqual([]);
  });

  it('returns the saved contact, which list() then contains', () => {
    const created = handlers.create({ name: 'Marie Curie', company: 'Acme' });

    expect(created).toMatchObject({ ok: true, value: { name: 'Marie Curie', company: 'Acme' } });
    expect(handlers.list()).toEqual([valueOf(created)]);
  });
});

describe('get', () => {
  it('returns the message for a contact that does not exist', () => {
    expect(handlers.get('missing')).toEqual({ ok: false, error: 'This contact no longer exists.' });
  });
});

describe('logInteraction', () => {
  it("returns the manager's message for an unknown kind", () => {
    const contact = valueOf(handlers.create({ name: 'Marie Curie' }));

    // @ts-expect-error The window can send anything through IPC.
    const logged = handlers.logInteraction(contact.id, { kind: 'telepathy' });

    expect(logged).toEqual({ ok: false, error: 'Choose what kind of interaction it was.' });
    expect(valueOf(handlers.get(contact.id)).interactions).toEqual([]);
  });
});

describe('applications', () => {
  it('links an application with a role and stops suggesting it', () => {
    addApplication('a1');
    addApplication('a2', 'Acme', 'Designer');
    const contact = valueOf(handlers.create({ name: 'Marie Curie', company: 'Acme' }));
    expect(handlers.suggestedApplications(contact.id).map(({ id }) => id).sort()).toEqual(['a1', 'a2']);

    expect(handlers.linkApplication(contact.id, 'a1', 'recruiter')).toMatchObject({ ok: true });

    expect(handlers.forApplication('a1')).toMatchObject([{ id: contact.id, link_role: 'recruiter' }]);
    expect(handlers.suggestedApplications(contact.id).map(({ id }) => id)).toEqual(['a2']);
  });

  it('suggests nothing for a contact that does not exist', () => {
    addApplication('a1');

    expect(handlers.suggestedApplications('missing')).toEqual([]);
  });
});

describe('with no profile open', () => {
  beforeEach(() => {
    ready = false;
  });

  it('lists nothing', () => {
    expect(handlers.list()).toEqual([]);
  });

  it('refuses a change with a message', () => {
    expect(handlers.create({ name: 'Marie Curie' })).toEqual({ ok: false, error: 'Open a profile first.' });
  });
});
