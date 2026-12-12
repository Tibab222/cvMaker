import { describe, expect, it } from 'vitest';
import { parseCvm, parseMarginMm } from './format';

const meta = '<meta>{"id":"my-template","name":"Mine"}</meta>';
const body = '<template><p>hi</p></template>';
const source = `<cvm version="1">${meta}<style>body{}</style>${body}</cvm>`;

describe('parseCvm', () => {
  it('defaults the page and extracts the CSS separately from the template', () => {
    expect(parseCvm(source)).toMatchObject({
      ok: true,
      template: {
        meta: { id: 'my-template', name: 'Mine', page: { size: 'A4', margin: '15mm' } },
        css: 'body{}',
        template: '<p>hi</p>',
      },
    });
  });

  it.each([
    ['', 'The file is empty.'],
    [body, 'Not a .cvm file'],
    [source.replace('version="1"', 'version="2"'), 'This template needs a newer version'],
    [source.replace(meta, ''), 'The <meta> part is missing.'],
    [source.replace(meta, '<meta>{</meta>'), '<meta> is not valid JSON'],
    [source.replace('my-template', 'my template'), 'lowercase letters, digits and dashes'],
    [source.replace('my-template', 'Mine'), 'lowercase letters, digits and dashes'],
    [source.replace(body, ''), 'The <template> part is missing or empty.'],
  ])('returns a readable error for %s', (input, message) => {
    expect(parseCvm(input)).toEqual({ ok: false, error: expect.stringContaining(message) });
  });
});

describe('parseMarginMm', () => {
  it.each([
    ['15mm', 15, 15, 15, 15],
    ['10mm 20mm', 10, 20, 10, 20],
    ['10mm 20mm 30mm', 10, 20, 30, 20],
    ['1mm 2mm 3mm 4mm', 1, 2, 3, 4],
    ['1cm', 10, 10, 10, 10],
    ['1in', 25.4, 25.4, 25.4, 25.4],
  ] as const)('expands %s into millimetres', (margin, top, right, bottom, left) => {
    expect(parseMarginMm(margin)).toEqual({ top, right, bottom, left });
  });
});
