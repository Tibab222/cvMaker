import { describe, expect, it } from "vitest";
import { keywordScore, newNumbers, terms } from "./text";
import { clip, clipLong } from "./format";

describe("terms", () => {
  it("keeps c++, c# and node.js whole, drops stop words and duplicates", () => {
    expect(terms("c++ and c# node.js and node.js")).toEqual(["c++", "c#", "node.js"]);
  });
});

describe("keywordScore", () => {
  it("is 0 when there are no terms", () => {
    expect(keywordScore([], "anything")).toBe(0);
  });

  it("is 1 when all terms are mentioned", () => {
    expect(keywordScore(["react", "typescript"], "I use react and typescript")).toBe(1);
  });

  it("is 0.5 when half the terms are mentioned", () => {
    expect(keywordScore(["react", "vue"], "react only")).toBe(0.5);
  });
});

describe("newNumbers", () => {
  it("lists figures the text has and the source has not", () => {
    expect(newNumbers("led 5 people for 3 years", "3 years")).toEqual(["5"]);
  });

  it("treats 1,5 and 1.5 as the same figure", () => {
    expect(newNumbers("about 1,5 x", "about 1.5 x")).toEqual([]);
    expect(newNumbers("about 1.5 x", "about 1,5 x")).toEqual([]);
  });
});

describe("clip", () => {
  it("collapses whitespace and cuts with an ellipsis at max characters", () => {
    expect(clip("  a   b  c ", 5)).toBe("a b c");
    expect(clip("hello world", 8)).toBe("hello w…");
    expect(clip(null, 5)).toBe("");
  });
});

describe("clipLong", () => {
  it("keeps line breaks", () => {
    expect(clipLong("line one\n\n\nline two", 100, "more")).toBe("line one\n\nline two");
  });

  it("cuts and says how much is left and how to get it", () => {
    expect(clipLong("0123456789", 5, "ask me")).toBe("01234… [+5 chars: ask me]");
  });
});
