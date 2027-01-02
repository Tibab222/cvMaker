import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GeminiManager } from './GeminiManager';

const generateContent = vi.fn();

vi.mock('@google/genai', () => ({
    GoogleGenAI: class {
        models = {
            generateContent,
            generateContentStream: vi.fn(),
        };
    },
}));

describe('GeminiManager.parseGeminiJson', () => {
    let manager: GeminiManager;

    beforeEach(() => {
        generateContent.mockReset();
        manager = new GeminiManager('fake-key', 'gemini-2.5-flash');
    });

    it('parses plain JSON and fenced JSON blocks', () => {
        expect(manager.parseGeminiJson('{"rewritten_bullets":["Cut gears"]}')).toEqual({
            rewritten_bullets: ['Cut gears'],
        });
        expect(manager.parseGeminiJson('```json\n{"rewritten_bullets":["Cut gears"]}\n```')).toEqual({
            rewritten_bullets: ['Cut gears'],
        });
    });

    it('ignores leading or trailing prose around JSON objects and arrays', async () => {
        vi.spyOn(console, 'log').mockImplementation(() => undefined);
        expect(
            manager.parseGeminiJson('Here is the result: {"rewritten_bullets": ["Cut {gears}", "Fitted [hands]"]}')
        ).toEqual({
            rewritten_bullets: ['Cut {gears}', 'Fitted [hands]'],
        });

        expect(
            manager.parseGeminiJson('Sure (draft {1}):\n```json\n{"paragraph": "Built clocks"}\n```\nHope this helps!')
        ).toEqual({
            paragraph: 'Built clocks',
        });

        expect(manager.parseGeminiJson('Output array: ["one", "two"] thanks!')).toEqual(['one', 'two']);

        generateContent.mockResolvedValueOnce({
            text: 'Here is your rewritten section:\n{"rewritten_bullets": ["Aligned gears"]}',
        });
        await expect(manager.prompt('Rewrite this')).resolves.toEqual({
            rewritten_bullets: ['Aligned gears'],
        });
    });

    it('throws when the response contains no valid JSON', () => {
        expect(() => manager.parseGeminiJson('')).toThrow();
        expect(() => manager.parseGeminiJson('Sorry, I cannot rewrite this resume right now.')).toThrow();
        expect(() => manager.parseGeminiJson('It is true that 42 items failed.')).toThrow();
        expect(() => manager.parseGeminiJson('Here is broken JSON: {"rewritten_bullets": [')).toThrow();
    });
});
