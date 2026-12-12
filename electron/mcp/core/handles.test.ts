import { createHash } from 'crypto';
import { describe, expect, it } from 'vitest';
import { handleOf, kindOfHandle, resolveHandle } from './handles';
import { ToolError } from './types';

type Item = { id: string };

describe('handleOf', () => {
  it('is stable: the same kind + id always give the same handle', () => {
    const first = handleOf('experience', 'some-uuid');
    const second = handleOf('experience', 'some-uuid');
    expect(second).toBe(first);
  });

  it('prefixes by kind', () => {
    expect(handleOf('experience', 'x').startsWith('e')).toBe(true);
    expect(handleOf('project', 'x').startsWith('p')).toBe(true);
    expect(handleOf('bullet', 'x').startsWith('b')).toBe(true);
    expect(handleOf('application', 'x').startsWith('a')).toBe(true);
  });

  it('opportunities use the raw number', () => {
    expect(handleOf('opportunity', 42)).toBe('o42');
    expect(handleOf('opportunity', '7')).toBe('o7');
  });
});

describe('kindOfHandle', () => {
  it('maps a handle back to its kind', () => {
    expect(kindOfHandle('b3fa9c1')).toBe('bullet');
    expect(kindOfHandle('e1a2b3c')).toBe('experience');
    expect(kindOfHandle('o123')).toBe('opportunity');
  });

  it('returns undefined for garbage', () => {
    expect(kindOfHandle('3fa9c1')).toBeUndefined();
    expect(kindOfHandle('A3fa9c1')).toBeUndefined();
    expect(kindOfHandle('')).toBeUndefined();
  });
});

describe('resolveHandle', () => {
  const items: Item[] = [{ id: 'uuid-1' }, { id: 'uuid-2' }];
  const idOf = (item: Item) => item.id;

  it('finds an item by handle', () => {
    const handle = handleOf('experience', 'uuid-2');
    expect(resolveHandle('experience', handle, items, idOf)).toEqual({ id: 'uuid-2' });
  });

  it('finds an item by raw id', () => {
    expect(resolveHandle('experience', 'uuid-1', items, idOf)).toEqual({ id: 'uuid-1' });
  });

  it('returns undefined for a handle of another kind', () => {
    const experienceHandle = handleOf('experience', 'uuid-1');
    expect(resolveHandle('bullet', experienceHandle, items, idOf)).toBeUndefined();
  });

  it('returns undefined for a handle that matches nothing', () => {
    expect(resolveHandle('experience', handleOf('experience', 'missing'), items, idOf)).toBeUndefined();
  });

  it('throws ToolError "ambiguous" when two items share a handle', () => {
    // Birthday search over 6 hex chars: ~4096 ids on average before a collision.
    const seen = new Map<string, string>();
    let first = '';
    let second = '';
    for (let i = 0; i < 100000; i += 1) {
      const id = `collision-${i}`;
      const digest = createHash('sha1').update(String(id)).digest('hex').slice(0, 6);
      const handle = `b${digest}`;
      const previous = seen.get(handle);
      if (previous !== undefined) {
        first = previous;
        second = id;
        break;
      }
      seen.set(handle, id);
    }
    expect(first).not.toBe('');
    expect(second).not.toBe('');
    expect(handleOf('bullet', first)).toBe(handleOf('bullet', second));

    const collidingItems: Item[] = [{ id: first }, { id: second }];
    const handle = handleOf('bullet', first);
    expect(() => resolveHandle('bullet', handle, collidingItems, idOf)).toThrow(ToolError);
    expect(() => resolveHandle('bullet', handle, collidingItems, idOf)).toThrow(/ambiguous/i);
  });
});
