import { describe, expect, it } from "vitest";
import { decodeEntities, htmlToText } from "./boards";

describe("decodeEntities", () => {
  it("decodes named entities", () => {
    expect(decodeEntities("R&amp;D &nbsp; caf&eacute; &rsquo;")).toBe("R&D   café ’");
  });

  it("decodes decimal and hexadecimal numeric entities", () => {
    expect(decodeEntities("&#233; &#xE9;")).toBe("é é");
  });

  it("leaves an unknown entity as it is", () => {
    expect(decodeEntities("a &unknown; &nope; b")).toBe("a &unknown; &nope; b");
  });
});

describe("htmlToText", () => {
  it("turns block ends into line breaks and list items into bullets", () => {
    expect(htmlToText("<p>Hello</p><p>World</p>")).toBe("Hello\nWorld");
    expect(htmlToText("a<br>b")).toBe("a\nb");
    expect(htmlToText("<ul><li>one</li><li>two</li></ul>")).toBe("- one\n- two");
  });

  it("decodes double-escaped HTML", () => {
    expect(htmlToText("&lt;p&gt;Hello&lt;/p&gt;")).toBe("Hello");
  });

  it("does not keep scripts or styles", () => {
    expect(htmlToText('<script>alert("x")</script><p>ok</p>')).toBe("ok");
    expect(htmlToText("<style>p{}</style>text")).toBe("text");
  });
});
