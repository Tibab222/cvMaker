import { afterEach, describe, expect, it } from "vitest";
import { absoluteUrls, collectDocumentStyles } from "./documentStyles";

describe("absoluteUrls", () => {
  it("resolves font addresses from their stylesheet, in the installed app and in development", () => {
    expect(absoluteUrls('src: url("./inter.woff2") format("woff2");', "file:///C:/CV%20Maker/dist/assets/index.css"))
      .toBe('src: url("file:///C:/CV%20Maker/dist/assets/inter.woff2") format("woff2");');
    expect(absoluteUrls('src: url("/node_modules/inter.woff2");', "http://localhost:5173/"))
      .toBe('src: url("http://localhost:5173/node_modules/inter.woff2");');
  });

  it("resolves every address of a rule", () => {
    expect(absoluteUrls('src: url("a.woff2"), url("b.woff2");', "file:///app/index.css"))
      .toBe('src: url("file:///app/a.woff2"), url("file:///app/b.woff2");');
  });

  it("leaves inline data, page anchors and absolute addresses as they are", () => {
    const css = 'src: url("data:font/woff2;base64,AAAA"); filter: url("#blur"); background: url("https://example.com/a.png");';

    expect(absoluteUrls(css, "file:///app/index.css")).toBe(css);
  });

  it("leaves an address it cannot resolve", () => {
    expect(absoluteUrls('src: url("./inter.woff2");', "not an address")).toBe('src: url("./inter.woff2");');
  });
});

describe("collectDocumentStyles", () => {
  afterEach(() => document.head.replaceChildren());

  it("gathers the rules of every stylesheet of the page", () => {
    for (const css of ["h1 { color: red; }", "h2 { color: blue; }"]) {
      document.head.append(Object.assign(document.createElement("style"), { textContent: css }));
    }

    expect(collectDocumentStyles()).toMatch(/h1[^]*red[^]*h2[^]*blue/);
  });
});
