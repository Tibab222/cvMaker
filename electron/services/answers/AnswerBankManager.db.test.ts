import Database from 'better-sqlite3';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { runMigrations } from '../db/migrations';
import { InterviewQuestionsManager } from '../interviewQuestions/InterviewQuestionsManager';
import { MIGRATIONS } from '../jobApplications/jobApplicationDb';
import { AnswerBankManager, pickOption, questionKey, specifics } from './AnswerBankManager';

const NOW = new Date('2026-06-01T12:00:00.000Z');

let db: Database.Database;
let bank: AnswerBankManager;

function openDb(migrations = MIGRATIONS) {
  const database = new Database(':memory:');
  runMigrations(database, migrations, 'test');
  database.pragma('foreign_keys = ON');
  return database;
}

const makeBank = (embed: ((text: string) => Promise<Float32Array>) | null = null) =>
  new AnswerBankManager({ getDb: () => db, isReady: () => true, embed });

beforeEach(() => {
  db = openDb();
  bank = makeBank(null);
});

afterEach(() => db.close());

describe('questionKey', () => {
  it('keeps language suffixes but ignores ordinary punctuation and required markers', () => {
    expect(questionKey('C++/C# (required) *')).toBe('c++ c#');
    expect(questionKey('c++17, C# 12?')).toBe('c++ 17 c# 12');
    expect(questionKey('5+ years in Canada?')).toBe('5 years in canada');
    expect(questionKey('Ticket #42')).toBe('ticket 42');
    expect(questionKey('++ #!?')).toBe('');
    expect(pickOption('C#', ['C', 'C++', 'C#'])).toBe('C#');
  });

  it('lets interview questions differ by language but still catches duplicates', () => {
    const library = new InterviewQuestionsManager({ getDb: () => db, isReady: () => true });
    const add = (language: string) =>
      library.add({ question: `Experience with ${language}?`, answer: '', applicationIds: [] });
    for (const language of ['C', 'C++', 'C#']) add(language);
    expect(library.list()).toHaveLength(3);
    expect(() => add('c++')).toThrow(/already in your library/);
  });

  it('ignores case, accents, punctuation and "(required)" markers', () => {
    expect(questionKey('Are you legally eligible to work in Canada? (required) *')).toBe(
      'are you legally eligible to work in canada',
    );
    expect(questionKey('Êtes-vous autorisé à travailler au Québec ? (obligatoire)')).toBe(
      'etes vous autorise a travailler au quebec',
    );
    expect(questionKey('GitHub URL (optional)')).toBe('github url');
    expect(questionKey('Site web (facultatif)')).toBe('site web');
    expect(questionKey('  What   is   your   salary?  ')).toBe('what is your salary');
  });
});

describe('specifics', () => {
  it('keeps countries, numbers and negations distinct', () => {
    expect(specifics('Are you eligible to work in Canada?')).toBe('canada');
    expect(specifics('Are you eligible to work in the US?')).toBe('us');
    expect(specifics('Are you eligible to work in Canada?')).not.toBe(
      specifics('Are you eligible to work in the US?'),
    );

    expect(specifics('Do you have 5 years of experience?')).toBe('5');
    expect(specifics('Do you have 3 years of experience?')).toBe('3');
    expect(specifics('Do you have 5 years of experience?')).not.toBe(
      specifics('Do you have 3 years of experience?'),
    );

    expect(specifics('Do you require sponsorship?')).toBe('');
    expect(specifics("Don't you require sponsorship?")).toBe('(not)');
    expect(specifics('Do you not work in Canada?')).toBe('(not) canada');
    expect(specifics('Have you never worked in France?')).toBe('(not) france');
  });

  it('keeps acronyms while ignoring ordinary capitalized words in Title Case', () => {
    expect(specifics('Do You Have Experience With SQL?')).toBe('sql');
    expect(specifics('Do you speak French?')).toBe('french');
  });

  it('treats known technologies as names whatever their case, except common short words', () => {
    expect(specifics('How many years of experience in python?')).toBe('python');
    expect(specifics('How many years of experience in Python?')).toBe('python');
    expect(specifics('How many years of experience in java?')).toBe('java');
    expect(specifics('Do you know Go?')).toBe('go');
    expect(specifics('Are you ready to go?')).toBe('');
    expect(specifics('Do you need rest breaks?')).toBe('');
    expect(specifics('Do you know REST?')).toBe('rest');
  });
});

describe('pickOption', () => {
  it('picks exact matches ignoring case, accents and punctuation', () => {
    expect(pickOption('Canada', ['United States', 'Canada!', 'France'])).toBe('Canada!');
    expect(pickOption('Quebec', ['Ontario', 'Québec'])).toBe('Québec');
  });

  it('maps yes/no answers across English and French and handles expanded labels', () => {
    expect(pickOption('Oui', ['Yes', 'No'])).toBe('Yes');
    expect(pickOption('Yes', ['Yes, I am', 'No, I am not'])).toBe('Yes, I am');
    expect(pickOption('Non', ['Yes, I am eligible', 'No, I require sponsorship'])).toBe(
      'No, I require sponsorship',
    );
    expect(pickOption('No', ['Yes', 'I do not'])).toBe('I do not');
  });

  it('returns null when two options could match or none fit', () => {
    expect(pickOption('Yes', ['Yes, permanently', 'Yes, with a permit', 'No'])).toBeNull();
    expect(pickOption('No', ['No, not now', 'No, never', 'Yes'])).toBeNull();
    expect(pickOption('Maybe', ['Yes', 'No'])).toBeNull();
  });
});

describe('migration 13', () => {
  it.each(['C++', 'C#'])('keeps the saved %s answer and frees the old C key', async (language) => {
    db.close();
    db = openDb(MIGRATIONS.slice(0, 12));
    const question = `Experience with ${language}?`;
    db.prepare(`INSERT INTO form_answers (id, question, question_key, answer, uses, embedding)
                VALUES ('saved', ?, 'experience with c', 'six years', 3, X'01020304')`).run(question);
    const saved = db.prepare('SELECT * FROM form_answers').get() as object;

    runMigrations(db, MIGRATIONS, 'test');
    expect(db.prepare('SELECT * FROM form_answers').get()).toEqual({
      ...saved,
      question_key: `experience with ${language.toLowerCase()}`,
    });
    bank.add({ question: 'Experience with C?', answer: 'two years' });
    const found = await bank.match([{ ref: 'original', question, kind: 'text' }]);
    expect(found).toMatchObject([{ answerId: 'saved', answer: 'six years', score: 1 }]);
  });
});

describe('capture', () => {
  it('keeps a new question and replaces the answer of a known one', () => {
    const kept = bank.capture(
      [
        {
          question: 'Are you eligible to work in Canada? *',
          answer: 'Yes',
          kind: 'choice',
          options: ['Yes', 'No'],
          host: 'jobs.example.test',
        },
      ],
      NOW,
    );
    expect(kept).toBe(1);
    expect(bank.list()).toHaveLength(1);
    expect(bank.list()[0]).toMatchObject({
      question: 'Are you eligible to work in Canada? *',
      answer: 'Yes',
      kind: 'choice',
      options: ['Yes', 'No'],
      source_host: 'jobs.example.test',
      uses: 1,
    });

    const later = new Date('2026-06-02T12:00:00.000Z');
    bank.capture(
      [
        {
          question: 'are you eligible to work in canada (required)',
          answer: 'No',
          kind: 'choice',
          options: ['Yes', 'No', 'Needs sponsorship'],
          host: 'other.example.test',
        },
      ],
      later,
    );

    const saved = bank.list();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      answer: 'No',
      options: ['Yes', 'No', 'Needs sponsorship'],
      uses: 2,
      last_used_at: later.toISOString(),
      updated_at: later.toISOString(),
    });
  });

  it('ignores identity, secret and consent questions', () => {
    const kept = bank.capture([
      { question: 'What is your gender?', answer: 'Prefer not to say', kind: 'text' },
      { question: 'Date of birth', answer: '1999-01-01', kind: 'text' },
      { question: 'Account password', answer: 'not-a-real-secret', kind: 'text' },
      { question: 'Do you consent to GDPR data processing?', answer: 'Yes', kind: 'choice', options: ['Yes', 'No'] },
      { question: 'Why do you want this role?', answer: 'I like building local-first tools.', kind: 'text' },
    ]);

    expect(kept).toBe(1);
    expect(bank.list().map((entry) => entry.question)).toEqual(['Why do you want this role?']);
  });
});

describe('match', () => {
  it('finds the same question and only fills a choice when an option matches the saved answer', async () => {
    bank.capture([
      { question: 'Are you authorized to work in Canada?', answer: 'Yes', kind: 'choice', options: ['Yes', 'No'] },
      { question: 'Notice period', answer: '2 weeks', kind: 'text' },
    ]);

    const matches = await bank.match([
      { ref: 'q1', question: 'are you authorized to work in canada (required)', kind: 'text' },
      { ref: 'q2', question: 'Are you authorized to work in Canada?', kind: 'choice', options: ['Yes, I am', 'No'] },
      { ref: 'q3', question: 'Are you authorized to work in Canada?', kind: 'choice', options: ['Yes, full-time', 'Yes, part-time'] },
      { ref: 'q4', question: 'Notice period', kind: 'choice', options: ['Immediately', '1 month'] },
    ]);

    expect(matches.map((m) => [m.ref, m.answer, m.score])).toEqual([
      ['q1', 'Yes', 1],
      ['q2', 'Yes, I am', 1],
    ]);
  });

  it('ignores never-kept questions even if a matching row is already in the database', async () => {
    db.prepare(`
      INSERT INTO form_answers (id, question, question_key, answer, kind, options, uses, created_at, updated_at)
      VALUES ('a1', 'What is your gender?', 'what is your gender', 'Other', 'text', '[]', 1, ?, ?)
    `).run(NOW.toISOString(), NOW.toISOString());

    const matches = await bank.match([
      { ref: 'g', question: 'What is your gender?', kind: 'text' },
      { ref: 'dob', question: 'Date of birth', kind: 'text' },
      { ref: 'pw', question: 'Password', kind: 'text' },
    ]);

    expect(matches).toEqual([]);
  });

  it('keeps countries and numbers separate when matching without the model', async () => {
    bank.capture([
      { question: 'Are you legally eligible to work in Canada?', answer: 'Yes', kind: 'text' },
      { question: 'Do you have 5 years of TypeScript experience?', answer: 'Yes', kind: 'text' },
    ]);

    const matches = await bank.match([
      { ref: 'us', question: 'Are you legally eligible to work in the US?', kind: 'text' },
      { ref: 'ca', question: 'Are you legally eligible to work in Canada?', kind: 'text' },
      { ref: 'y3', question: 'Do you have 3 years of TypeScript experience?', kind: 'text' },
      { ref: 'y5', question: 'Do you have 5 years of TypeScript experience?', kind: 'text' },
    ]);

    expect(matches.map((m) => m.ref)).toEqual(['ca', 'y5']);
  });

  it('falls back to comparing words when the embedding model is missing or throws', async () => {
    bank.capture([
      { question: 'Are you legally eligible to work in Canada?', answer: 'Yes', kind: 'text' },
    ]);

    const question = 'Are you legally eligible to work in Canada today?';
    const withoutModel = await makeBank(null).match([{ ref: 'a', question, kind: 'text' }]);
    const throwingModel = await makeBank(async () => {
      throw new Error('model crashed');
    }).match([{ ref: 'b', question, kind: 'text' }]);

    expect(withoutModel).toMatchObject([{ ref: 'a', answer: 'Yes' }]);
    expect(throwingModel).toMatchObject([{ ref: 'b', answer: 'Yes' }]);
    expect(withoutModel[0].score).toBe(throwingModel[0].score);
    expect(withoutModel[0].score).toBeGreaterThanOrEqual(0.8);
  });

  it('uses embedding similarity when the model returns normalized vectors', async () => {
    bank.capture([
      { question: 'Are you legally eligible to work in Canada?', answer: 'Yes', kind: 'text' },
    ]);
    const vectors: Record<string, Float32Array> = {
      'Are you legally eligible to work in Canada?': new Float32Array([0.8, 0.6]),
      'Can you legally work in Canada?': new Float32Array([0.8, 0.6]),
      'Unrelated Canada question?': new Float32Array([0, 1]),
    };
    const withModel = makeBank(async (text) => vectors[text] ?? new Float32Array([0, 0]));

    const matches = await withModel.match([
      { ref: 'same', question: 'Can you legally work in Canada?', kind: 'text' },
      { ref: 'diff', question: 'Unrelated Canada question?', kind: 'text' },
    ]);

    expect(matches).toMatchObject([{ ref: 'same', answer: 'Yes', score: 1 }]);
  });

  it('treats C++, C# and C as different programming languages', async () => {
    bank.capture([
      { question: 'How many years of experience with C++?', answer: '6', kind: 'text' },
      { question: 'How many years of experience with C#?', answer: '2', kind: 'text' },
      { question: 'How many years of experience with C?', answer: '1', kind: 'text' },
    ]);

    expect(bank.list()).toHaveLength(3);
    const matches = await bank.match([
      { ref: 'cpp', question: 'How many years of experience with C++?', kind: 'text' },
      { ref: 'cs', question: 'How many years of experience with C#?', kind: 'text' },
      { ref: 'c', question: 'How many years of experience with C?', kind: 'text' },
    ]);
    expect(matches.map((m) => [m.ref, m.answer])).toEqual([
      ['cpp', '6'],
      ['cs', '2'],
      ['c', '1'],
    ]);
  });

  it('never suggests C++ for C# or C, even when embeddings are identical', async () => {
    bank.add({ question: 'How many years of experience with C++?', answer: '6' });
    const withModel = makeBank(async () => new Float32Array([1, 0]));
    for (const matcher of [bank, withModel]) {
      expect(await matcher.match([
        { ref: 'cs', question: 'How many years of experience with C#?', kind: 'text' },
        { ref: 'c', question: 'How many years of experience with C?', kind: 'text' },
        { ref: 'lower', question: 'How many years of experience with c#?', kind: 'text' },
      ])).toEqual([]);
    }
  });

  it('does not match different lowercase language names without the model', async () => {
    bank.capture([
      { question: 'How many years of experience in python?', answer: '4', kind: 'text' },
    ]);

    const matches = await bank.match([
      { ref: 'java', question: 'How many years of experience in java?', kind: 'text' },
    ]);
    expect(matches).toEqual([]);
  });

  it('matches a technology name whatever its case', async () => {
    bank.capture([
      { question: 'Do you have experience in Python?', answer: '4', kind: 'text' },
    ]);

    const matches = await bank.match([
      { ref: 'py', question: 'Have you experience in python?', kind: 'text' },
      { ref: 'java', question: 'Have you experience in java?', kind: 'text' },
    ]);
    expect(matches.map((m) => [m.ref, m.answer])).toEqual([['py', '4']]);
  });
});
