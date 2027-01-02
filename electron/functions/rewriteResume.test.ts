import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AIAnalysisStatus as Status } from '../../shared/AIAnalysisStatus';
import { JobApplicationStatus } from '../../shared/jobApplications.type';
import { Language } from '../../shared/profile.interface';
import type { RewriteResumeOptions } from '../../shared/RewriteResume.type';
import type { JobApplicationManager } from '../services/jobApplications/jobApplicationManager';
import { rewriteResume, type RewriteResumeProps } from './rewriteResume';

const { available, prompt, save } = vi.hoisted(() => ({
    available: vi.fn<() => boolean>(),
    prompt: vi.fn<(input: string) => Promise<unknown>>(),
    save: vi.fn<JobApplicationManager['saveOrUpdateApplication']>(),
}));

vi.mock('../ipcHandlers', () => ({ aiService: { getAvailability: available, prompt } }));
vi.mock('../services/jobApplications/jobApplicationManager', () => ({
    JobApplicationManager: { getInstance: () => ({ saveOrUpdateApplication: save }) },
}));

function draft(): RewriteResumeOptions {
    return {
        language: Language.ENGLISH,
        experiences: [
            { experience_id: 'e1', role: 'Maker', company: 'Workshop', description: 'Built a clock', keywords: [] },
            { experience_id: 'e2', role: 'Guide', company: 'Museum', description: 'Led tours', keywords: [] },
        ],
        projects: [{
            project_id: 'p1', title: 'Clock exhibit', keywords: [],
            bullets: [{ bullet_id: 'b1', text: 'Wrote labels' }, { bullet_id: 'b2', text: 'Drew plans' }],
        }],
        resumeData: {
            id: 'draft',
            customTexts: { 'experience:e2:description': 'My tour notes', 'section:skills:title': 'Toolbox' },
        },
    };
}

const clock = { rewritten_bullets: ['Cut gears', 'Fitted hands'] };
const tours = { rewritten_bullets: ['Guided visitors'] };
const exhibit = {
    bullets: [
        { bullet_id: 'b2', rewritten_text: 'Sketched the layout' },
        { bullet_id: 'b1', rewritten_text: 'Captioned the exhibits' },
    ],
};
const summary = { summary_bullets: ['Built and presented clocks'] };

function answers(...replies: unknown[]) {
    for (const reply of replies) prompt.mockResolvedValueOnce(reply);
}

async function run(options = draft()) {
    const send = vi.fn();
    const event = { sender: { send } } as unknown as RewriteResumeProps['event'];
    const result = await rewriteResume({ event, options });
    const updates = send.mock.calls
        .filter(([channel]) => channel === 'analysis-status')
        .map(([, update]) => update);
    return { result, updates };
}

describe('rewriteResume', () => {
    beforeEach(() => {
        available.mockReset().mockReturnValue(true);
        prompt.mockReset().mockRejectedValue(new Error('Unexpected prompt'));
        save.mockReset().mockReturnValue({ id: 'saved', success: true });
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('saves rewrites by ID, keeps unrelated edits and submits the summary for review', async () => {
        answers('```json\n' + JSON.stringify(clock) + '\n```', tours, exhibit, JSON.stringify(summary));

        const { result } = await run();

        expect(result.success).toBe(true);
        expect(prompt.mock.calls.map(([input]) => input)).toEqual([
            expect.stringContaining('Built a clock'),
            expect.stringContaining('Led tours'),
            expect.stringContaining('Clock exhibit'),
            expect.stringContaining('Workshop'),
        ]);
        expect(save).toHaveBeenCalledExactlyOnceWith({
            id: 'draft',
            topResumeSummary: ['Built and presented clocks'],
            customTexts: {
                'experience:e1:description': '- Cut gears\n- Fitted hands',
                'experience:e2:description': '- Guided visitors',
                'bullet:b1:text': 'Captioned the exhibits',
                'bullet:b2:text': 'Sketched the layout',
                'section:skills:title': 'Toolbox',
            },
        }, JobApplicationStatus.REVIEW);
    });

    it('counts each experience and project once, then reports the saved application ID', async () => {
        const options = draft();
        options.projects.push({
            project_id: 'p2', title: 'Tour map', keywords: [],
            bullets: [{ bullet_id: 'b3', text: 'Mapped stops' }],
        });
        const map = { bullets: [{ bullet_id: 'b3', rewritten_text: 'Plotted the route' }] };
        answers(clock, tours, exhibit, map, summary);

        const { updates } = await run(options);

        expect(updates.map(update => update.status)).toEqual([
            Status.Rewriting, Status.Rewrite_Experience_Item, Status.Rewrite_Experience_Item,
            Status.Rewrite_Project_Item, Status.Rewrite_Project_Item, Status.TOP_RESUME, Status.Success,
        ]);
        const items = updates.filter(update => update.progress);
        expect(items.map(item => item.progress)).toEqual([
            { completed: 1, total: 4 }, { completed: 2, total: 4 },
            { completed: 3, total: 4 }, { completed: 4, total: 4 },
        ]);
        expect(items.map(item => item.data)).toEqual([
            { experience_id: 'e1', rewritten_description: '- Cut gears\n- Fitted hands' },
            { experience_id: 'e2', rewritten_description: '- Guided visitors' },
            { project_id: 'p1', bullets: exhibit.bullets },
            { project_id: 'p2', bullets: map.bullets },
        ]);
        expect(updates.at(-1).data.id).toBe('saved');
        expect(save.mock.calls[0][0].customTexts?.['bullet:b3:text']).toBe('Plotted the route');
    });

    it('returns an error without prompting or saving when the AI is unavailable', async () => {
        available.mockReturnValue(false);

        const { result } = await run();

        expect(result.error).toBeTruthy();
        expect(prompt).not.toHaveBeenCalled();
        expect(save).not.toHaveBeenCalled();
    });

    it('reports an AI failure without saving an incomplete application', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        answers(clock);
        prompt.mockRejectedValueOnce(new Error('Model offline'));

        const { result, updates } = await run();

        expect(result.error).toBe('Model offline');
        expect(updates.at(-1)?.status).toBe(Status.Error);
        expect(updates.map(update => update.status)).not.toContain(Status.Success);
        expect(save).not.toHaveBeenCalled();
    });

    it.fails('reports a failed save instead of announcing success', async () => {
        answers(clock, tours, exhibit, summary);
        save.mockReturnValue({ id: 'draft', success: false, error: 'Disk full' });

        const { result, updates } = await run();

        expect(save).toHaveBeenCalledOnce();
        expect(result.error).toBeTruthy();
        expect(result.success).not.toBe(true);
        expect(updates.at(-1)?.status).toBe(Status.Error);
        expect(updates.map(update => update.status)).not.toContain(Status.Success);
    });

    it.fails('accepts a short introduction before the JSON', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        answers('Here is the result: ' + JSON.stringify(clock), tours, exhibit, summary);

        const { result } = await run();

        expect(result.success).toBe(true);
        expect(save.mock.calls[0][0].customTexts?.['experience:e1:description']).toBe('- Cut gears\n- Fitted hands');
    });

    it('keeps the previous text when rewritten_bullets is missing and saves the other items', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        answers(clock, {}, exhibit, summary);

        await run();

        expect(save).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
            customTexts: {
                'experience:e1:description': '- Cut gears\n- Fitted hands',
                'experience:e2:description': 'My tour notes',
                'bullet:b1:text': 'Captioned the exhibits',
                'bullet:b2:text': 'Sketched the layout',
                'section:skills:title': 'Toolbox',
            },
        }), JobApplicationStatus.REVIEW);
    });

    it('keeps the bullets of a project whose answer has no list', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        answers(clock, tours, { bullets: 'none' }, summary);

        const { result } = await run();

        expect(result.success).toBe(true);
        expect(save).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
            customTexts: {
                'experience:e1:description': '- Cut gears\n- Fitted hands',
                'experience:e2:description': '- Guided visitors',
                'section:skills:title': 'Toolbox',
            },
        }), JobApplicationStatus.REVIEW);
    });

    it('reaches the total when items are skipped, and sends no text for them', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        answers(clock, 'null', {}, summary);

        const { updates } = await run();

        const items = updates.filter(update => update.progress);
        expect(items.map(item => item.progress)).toEqual([
            { completed: 1, total: 3 }, { completed: 2, total: 3 }, { completed: 3, total: 3 },
        ]);
        expect(items.map(item => item.data)).toEqual([
            { experience_id: 'e1', rewritten_description: '- Cut gears\n- Fitted hands' }, undefined, undefined,
        ]);
        expect(updates.at(-1)?.status).toBe(Status.Success);
    });

    it('preserves an unselected bullet even if the model includes it in the project reply', async () => {
        const options = draft();
        options.resumeData.customTexts = { 'bullet:other:text': 'My own wording' };
        answers(clock, tours, {
            bullets: [...exhibit.bullets, { bullet_id: 'other', rewritten_text: 'Unexpected edit' }],
        }, summary);

        const { updates } = await run(options);

        const projectUpdate = updates.find(update => update.status === Status.Rewrite_Project_Item);
        expect(projectUpdate?.data).toEqual({
            project_id: 'p1',
            bullets: exhibit.bullets,
        });
        expect(save).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
            customTexts: expect.objectContaining({
                'bullet:b1:text': 'Captioned the exhibits',
                'bullet:other:text': 'My own wording',
            }),
        }), JobApplicationStatus.REVIEW);
    });
});
