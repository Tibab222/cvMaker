import { afterEach, describe, expect, it, vi } from 'vitest';

const KEY = 'AIzaSy-not-a-real-key-0000000000000000';

const { config, listMock } = vi.hoisted(() => ({
    config: {
        preferredAiProvider: 'gemini',
        gemini: { apiKey: 'AIzaSy-not-a-real-key-0000000000000000', preferredModel: 'gemini-2.0-flash' },
    },
    listMock: vi.fn(),
}));

vi.mock('@google/genai', () => ({
    GoogleGenAI: class {
        models = { list: listMock };
    },
}));

vi.mock('../../config/ConfigurationManager', () => ({
    ConfigurationManager: {
        getInstance: () => ({
            getConfig: () => config,
            get: (key: string) => (key === 'gemini' ? config.gemini : undefined),
            updateConfig: vi.fn(),
        }),
    },
}));

vi.mock('./GeminiManager', () => ({ GeminiManager: class {} }));

import { GeminiSetup, redact } from './setup';

/** Everything the code printed while the callback ran. */
async function printed(run: () => Promise<unknown> | unknown): Promise<string> {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((level) =>
        vi.spyOn(console, level).mockImplementation(() => undefined),
    );
    try {
        await run();
        return spies.flatMap((spy) => spy.mock.calls.flat()).map(String).join(' ');
    } finally {
        spies.forEach((spy) => spy.mockRestore());
    }
}

const setup = () =>
    new GeminiSetup({
        get: (key: string) => (key === 'gemini' ? config.gemini : undefined),
        updateConfig: vi.fn(),
    } as never);

describe('GeminiSetup.detect', () => {
    afterEach(() => {
        listMock.mockReset();
    });

    it('keeps the key out of the console when the key works', async () => {
        listMock.mockResolvedValue({ pageLength: 1, getItem: () => ({ name: 'models/gemini-2.0-flash' }) });

        const output = await printed(() => setup().detect(KEY));

        expect(output).not.toContain(KEY);
    });

    it('keeps the key out of the console when the key is refused', async () => {
        // an SDK error that carries the key, as a URL with ?key= does
        listMock.mockRejectedValue(
            new Error(`400 INVALID_ARGUMENT: https://generativelanguage.googleapis.com/v1beta/models?key=${KEY}`),
        );

        const output = await printed(() => setup().detect(KEY));

        expect(output).toContain('Failed to detect Gemini');
        expect(output).toContain('[redacted]');
        expect(output).not.toContain(KEY);
    });

    it('replaces every copy of the key, not only the first one', () => {
        const text = `a=${KEY} b=${KEY}`;

        expect(redact(new Error(text), KEY)).toBe('a=[redacted] b=[redacted]');
        expect(redact('plain', KEY)).toBe('plain');
        expect(redact(new Error(`x=${KEY}`), '')).toBe(`x=${KEY}`);
    });
});
