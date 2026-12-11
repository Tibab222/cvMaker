import { describe, expect, it } from 'vitest';
import { Args } from './args';
import { ToolError } from './types';

const toolError = (message: string) => expect.objectContaining({ message });

describe('Args.string', () => {
  it('trims the value', () => {
    expect(new Args({ name: '  Ada Lovelace  ' }).string('name')).toBe('Ada Lovelace');
  });

  it('returns undefined for missing, null or blank values', () => {
    expect(new Args({}).string('name')).toBeUndefined();
    expect(new Args({ name: null }).string('name')).toBeUndefined();
    expect(new Args({ name: '' }).string('name')).toBeUndefined();
    expect(new Args({ name: '   ' }).string('name')).toBeUndefined();
  });

  it('throws when a required value is missing', () => {
    expect(() => new Args({}).string('name', { required: true })).toThrow(toolError('"name" is required.'));
  });

  it('throws when the value is too long', () => {
    expect(() => new Args({ name: 'abcd' }).string('name', { max: 3 })).toThrow(toolError('"name" is too long (max 3 characters).'));
  });

  it('throws when the value is not a string', () => {
    expect(() => new Args({ name: 12 }).string('name')).toThrow(toolError('"name" must be a string.'));
  });
});

describe('Args.number', () => {
  it('reads a numeric string as a number', () => {
    expect(new Args({ limit: '12' }).number('limit')).toBe(12);
  });

  it('clamps to min and max', () => {
    expect(new Args({ limit: 1000 }).number('limit', { min: 0, max: 500 })).toBe(500);
    expect(new Args({ limit: -5 }).number('limit', { min: 0, max: 500 })).toBe(0);
  });

  it('uses the fallback when missing', () => {
    expect(new Args({}).number('limit', { fallback: 50 })).toBe(50);
    expect(new Args({ limit: '' }).number('limit', { fallback: 50 })).toBe(50);
  });

  it('throws for a non-numeric value', () => {
    expect(() => new Args({ limit: 'abc' }).number('limit')).toThrow(toolError('"limit" must be a number.'));
  });
});

describe('Args.boolean', () => {
  it('accepts booleans and the strings true/false', () => {
    expect(new Args({ flag: true }).boolean('flag')).toBe(true);
    expect(new Args({ flag: false }).boolean('flag')).toBe(false);
    expect(new Args({ flag: 'true' }).boolean('flag')).toBe(true);
    expect(new Args({ flag: 'false' }).boolean('flag')).toBe(false);
  });

  it('returns undefined when missing', () => {
    expect(new Args({}).boolean('flag')).toBeUndefined();
  });

  it('throws for anything else', () => {
    expect(() => new Args({ flag: 'yes' }).boolean('flag')).toThrow(toolError('"flag" must be true or false.'));
    expect(() => new Args({ flag: 1 }).boolean('flag')).toThrow(toolError('"flag" must be true or false.'));
  });
});

describe('Args.oneOf', () => {
  it('matches case-insensitively and returns the canonical value', () => {
    expect(new Args({ mode: 'FAST' }).oneOf('mode', ['fast', 'slow'] as const)).toBe('fast');
  });

  it('throws for an unknown value, listing the choices', () => {
    expect(() => new Args({ mode: 'turbo' }).oneOf('mode', ['fast', 'slow'] as const)).toThrow(
      toolError('"mode" must be one of: fast, slow.'),
    );
  });

  it('returns the fallback when missing', () => {
    expect(new Args({}).oneOf('mode', ['fast', 'slow'] as const, 'slow')).toBe('slow');
  });
});

describe('Args with a non-object input', () => {
  it('treats null and arrays like an empty object', () => {
    expect(new Args(null).string('name')).toBeUndefined();
    expect(new Args([1, 2]).string('name')).toBeUndefined();
    expect(new Args(null).number('limit', { fallback: 7 })).toBe(7);
    expect(new Args([]).oneOf('mode', ['fast', 'slow'] as const, 'slow')).toBe('slow');
    expect(new Args(null).boolean('flag')).toBeUndefined();
  });
});
