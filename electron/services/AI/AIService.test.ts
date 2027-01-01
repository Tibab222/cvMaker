import { describe, expect, it, vi } from 'vitest';

const KEY = 'AIzaSy-not-a-real-key-0000000000000000';

const { config } = vi.hoisted(() => ({
    config: {
        preferredAiProvider: 'gemini',
        gemini: { apiKey: 'AIzaSy-not-a-real-key-0000000000000000', preferredModel: 'gemini-2.0-flash' },
    },
}));

vi.mock('../config/ConfigurationManager', () => ({
    ConfigurationManager: {
        getInstance: () => ({
            getConfig: () => config,
            get: (key: string) => (key === 'gemini' ? config.gemini : undefined),
            updateConfig: vi.fn(),
        }),
    },
}));

vi.mock('./gemini/setup', () => ({ GeminiSetup: class { getManager() { return null; } } }));
vi.mock('./ollama/setup', () => ({ OllamaSetup: class { getManager() { return null; } } }));

import { AIService } from './AIService';

describe('AIService', () => {
    it('names the provider without printing its API key', () => {
        const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((level) =>
            vi.spyOn(console, level).mockImplementation(() => undefined),
        );
        try {
            AIService.getInstance().start();
            const printed = spies.flatMap((spy) => spy.mock.calls.flat()).map(String).join(' ');

            expect(printed).toContain('Using Gemini');
            expect(printed).not.toContain(KEY);
        } finally {
            spies.forEach((spy) => spy.mockRestore());
        }
    });
});
