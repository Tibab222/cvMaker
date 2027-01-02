import { describe, expect, it, vi } from 'vitest';
import { Language } from '../../../shared/profile.interface';
import { KeywordsAffinityDatabase } from './KeywordsAffinityDatabase';
import { LocalkeywordsExtractor } from './localKeywordsExtract';

// recordAffinity: false keeps these tests off the affinity database: the
// keyword statistics are a side effect, and the extraction is what is under test.
const extract = (text: string, language: Language = Language.ENGLISH) =>
    LocalkeywordsExtractor.extractKeywords(text, language, { recordAffinity: false });

describe('extractKeywords', () => {
    it('returns an empty list for an empty text', () => {
        expect(extract('')).toEqual([]);
        expect(extract('   \n\t ')).toEqual([]);
    });

    it('finds the skills of an English posting once each, 25 at most', () => {
        const keywords = extract(
            'We are looking for a developer. You will work with React, TypeScript, Docker and PostgreSQL every day.',
        );

        for (const skill of ['React', 'TypeScript', 'Docker', 'PostgreSQL']) {
            expect(keywords).toContain(skill);
        }
        expect(new Set(keywords).size).toBe(keywords.length);
        expect(keywords.length).toBeLessThanOrEqual(25);
    });

    it('stops at 25 keywords for a posting longer than that', () => {
        const keywords = extract(
            'We use React, Angular, Vue, Node, Express, Django, Flask, Spring, Laravel, Rails, Docker, ' +
                'Kubernetes, PostgreSQL, MySQL, MongoDB, Redis, Elasticsearch, RabbitMQ, TensorFlow, PyTorch, ' +
                'Keras, OpenCV, Rust, Dart, Flutter, Unity, GraphQL, Websocket, Serverless and Microservices.',
        );

        // 30 skills named, 25 kept: the cap, and never a duplicate
        expect(keywords).toHaveLength(25);
        expect(new Set(keywords).size).toBe(25);
    });

    it('keeps "java" when "javascript" is in the text too', () => {
        const keywords = extract('Our backend runs on Java and JavaScript.');

        expect(keywords).toContain('Java');
        expect(keywords).toContain('JavaScript');
    });

    it('keeps the symbols of C#, C++ and CI/CD', () => {
        const keywords = extract(
            'Our stack uses C# and C++ on the server, deployed with CI/CD pipelines every day.',
        );

        expect(keywords).toContain('C#');
        expect(keywords).toContain('C++');
        expect(keywords.some((keyword) => keyword.includes('CI/CD'))).toBe(true);
    });

    it('leaves English common words out', () => {
        const keywords = extract('We value experience and team work. We are looking for React.');

        expect(keywords).toContain('React');
        expect(keywords).not.toContain('experience');
        expect(keywords).not.toContain('team');
    });

    it('leaves French common words out', () => {
        const keywords = extract('Nous cherchons une personne avec React.', Language.FRENCH);

        expect(keywords).toContain('React');
        expect(keywords).not.toContain('nous');
        expect(keywords).not.toContain('avec');
    });

    it('leaves accented French common words out', () => {
        const keywords = extract('Vous même connaître React', Language.FRENCH);

        expect(keywords).toEqual(['React']);
    });

    it('ignores the company introduction and the benefits block around the requirements', () => {
        const posting = [
            'Acme is a company that builds interactive maps for cities all over the world.',
            'We have been doing this for twelve years with a small team of engineers.',
            'Responsibilities',
            'You will work with React and Docker.',
            'Benefits & perks',
            'Free lunch and a gym membership.',
        ].join('\n');

        const keywords = extract(posting);

        expect(keywords).toContain('React');
        expect(keywords).toContain('Docker');
        expect(keywords).not.toContain('Acme');
        expect(keywords).not.toContain('lunch');
        expect(keywords).not.toContain('gym');
    });

    it('records the keyword statistics by default and leaves them alone when asked', () => {
        const database = {
            incrementKeywords: vi.fn(),
            runEvictionPolicy: vi.fn(),
            getKeywordGlobalCount: vi.fn(() => 0),
        };
        const instance = vi
            .spyOn(KeywordsAffinityDatabase, 'getInstance')
            .mockReturnValue(database as unknown as KeywordsAffinityDatabase);

        try {
            LocalkeywordsExtractor.extractKeywords('We use React and Docker.');
            expect(database.incrementKeywords).toHaveBeenCalledTimes(1);
            expect(database.runEvictionPolicy).toHaveBeenCalledTimes(1);

            database.incrementKeywords.mockClear();
            database.runEvictionPolicy.mockClear();

            LocalkeywordsExtractor.extractKeywords('We use React and Docker.', Language.ENGLISH, {
                recordAffinity: false,
            });
            expect(database.incrementKeywords).not.toHaveBeenCalled();
            expect(database.runEvictionPolicy).not.toHaveBeenCalled();
        } finally {
            instance.mockRestore();
        }
    });

    it('keeps a skill that stands next to a common word', () => {
        const keywords = extract('Write React and Docker code.');

        expect(keywords).toHaveLength(2);
        expect(keywords).toContain('React');
        expect(keywords).toContain('Docker');
    });

    it('keeps whole technology names without collecting fragments of rejected phrases', () => {
        const keywords = extract('Build Node.js and CI/CD tools. Extensive experience. Build React-based solutions.');

        expect(keywords.sort()).toEqual(['CI/CD', 'Node.js']);
    });

    it('keeps the case of recovered skills and ignores lowercase single letters', () => {
        expect(extract('Build C and R code.').sort()).toEqual(['C', 'R']);
        expect(extract('Build c and r code.')).toEqual([]);
        expect(extract('Use docker and redis tools.').sort()).toEqual(['docker', 'redis']);
        expect(extract('write react and docker code.').sort()).toEqual(['docker', 'react']);
    });

    it('keeps non-technical compounds and does not promote ordinary verbs to skills', () => {
        expect(extract('Write access.')).toContain('Write access');
        expect(extract('Help teams go. Teams react. Teams rest.')).toEqual([]);
        expect(extract('Use react.')).toEqual(['react']);
        expect(extract('Go experience. React skills.').sort()).toEqual(['Go', 'React']);
    });

    it('keeps skills next to accented French common words', () => {
        expect(extract('Expérience Docker et compétences React.', Language.FRENCH).sort()).toEqual(['Docker', 'React']);
    });

    it('still prefers useful compounds to their individual words', () => {
        expect(extract('Use React Native and REST APIs.').sort()).toEqual(['REST APIs', 'React Native']);
    });

    it('keeps the requirements after a leading "About the company"', () => {
        const keywords = extract(
            'Senior Developer\nAbout the company\nAcme builds maps. You will use React, TypeScript and Docker every day, with PostgreSQL.',
        );

        expect(keywords).toEqual(
            expect.arrayContaining(['React', 'TypeScript', 'Docker', 'PostgreSQL']),
        );
    });

    it('still cuts an "About the company" block that closes the offer', () => {
        const posting = [
            'Acme has been building interactive maps for cities all over the world for twelve years.',
            'We are a small team of engineers and we care about the product we ship together.',
            'Responsibilities',
            'You will work with React and Docker.',
            'About the company',
            'Acme runs on PostgreSQL and Kubernetes behind a GraphQL gateway.',
        ].join('\n');

        const keywords = extract(posting);

        expect(keywords).toContain('React');
        expect(keywords).toContain('Docker');
        expect(keywords).not.toContain('PostgreSQL');
        expect(keywords).not.toContain('Kubernetes');
    });

    // The bugs below are open. Each test states the right result, so it starts
    // passing, and tells us, on the day the bug is fixed.
    describe('known bugs', () => {
        it('keeps a dotted product name whole', () => {
            const keywords = extract('Node.js and Next.js');

            expect(keywords).toContain('Node.js');
            expect(keywords).toContain('Next.js');
        });

        it('keeps other dotted names whole, also at the end of a sentence', () => {
            const keywords = extract('Stack: ASP.NET, Socket.IO, D3.js. Knowledge of Vue.js.');

            for (const name of ['ASP.NET', 'Socket.IO', 'D3.js', 'Vue.js']) {
                expect(keywords).toContain(name);
            }
            for (const piece of ['js', 'ASP', 'NET', 'IO', 'Vue']) {
                expect(keywords).not.toContain(piece);
            }
        });

        it('leaves abbreviations made of single letters out', () => {
            const keywords = extract('Cloud providers (e.g. AWS), based in the U.S. We use Node.js, i.e. JavaScript.');

            expect(keywords).toContain('AWS');
            expect(keywords).toContain('Node.js');
            for (const abbreviation of ['e.g', 'i.e', 'U.S', 'e.g.', 'i.e.', 'U.S.']) {
                expect(keywords).not.toContain(abbreviation);
            }
            expect(keywords.every((keyword) => keyword.length > 1)).toBe(true);
        });

        it('still splits two sentences that have no space between them', () => {
            const keywords = extract('You will build pages with React.You will deploy them with Docker.');

            expect(keywords).toContain('React');
            expect(keywords).toContain('Docker');
            expect(keywords.some((keyword) => keyword.includes('React.'))).toBe(false);
        });
    });
});
