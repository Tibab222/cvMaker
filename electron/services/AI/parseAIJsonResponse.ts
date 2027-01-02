function findBalancedJsonEnd(source: string, start: number): number {
    const open = source[start];
    const close = open === '{' ? '}' : ']';
    const stack: string[] = [close];
    let inString = false;
    let escaped = false;

    for (let i = start + 1; i < source.length; i++) {
        const ch = source[i];
        if (inString) {
            if (escaped) {
                escaped = false;
            } else if (ch === '\\') {
                escaped = true;
            } else if (ch === '"') {
                inString = false;
            }
            continue;
        }
        if (ch === '"') {
            inString = true;
            continue;
        }
        if (ch === '{') {
            stack.push('}');
        } else if (ch === '[') {
            stack.push(']');
        } else if (ch === '}' || ch === ']') {
            if (stack.at(-1) !== ch) return -1;
            stack.pop();
            if (stack.length === 0) return i;
        }
    }
    return -1;
}

function tryExtractStructuredJson<T>(text: string): { ok: true; value: T } | { ok: false } {
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch !== '{' && ch !== '[') continue;
        const end = findBalancedJsonEnd(text, i);
        if (end === -1) return { ok: false };
        try {
            return { ok: true, value: JSON.parse(text.slice(i, end + 1)) as T };
        } catch {
            // Skip the entire balanced block so malformed outer JSON cannot fall through to an inner slice.
            i = end;
        }
    }
    return { ok: false };
}

export function parseAIJsonString<T = unknown>(rawText: string): T {
    const trimmed = rawText.trim();

    for (const match of trimmed.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)) {
        const fenced = match[1].trim();
        if (!fenced) continue;
        try {
            return JSON.parse(fenced) as T;
        } catch {
            const extracted = tryExtractStructuredJson<T>(fenced);
            if (extracted.ok) return extracted.value;
        }
    }

    const stripped = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    const extracted = tryExtractStructuredJson<T>(stripped);
    if (extracted.ok) {
        return extracted.value;
    }

    const parsed = JSON.parse(stripped) as unknown;
    if (typeof parsed !== 'object' || parsed === null) {
        throw new SyntaxError('AI response did not contain a JSON object or array');
    }
    return parsed as T;
}

export function parseAIJsonResponse<T = unknown>(rawResponse: unknown): T {
    if (typeof rawResponse === 'object' && rawResponse !== null) {
        return rawResponse as T;
    }

    if (typeof rawResponse === 'string') {
        return parseAIJsonString<T>(rawResponse);
    }

    throw new Error(`Unexpected response type from AI service: ${typeof rawResponse}`);
}
