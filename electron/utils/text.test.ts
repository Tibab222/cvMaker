import { describe, expect, it } from "vitest";
import { foldText, mentions } from "./text";

describe("foldText", () => {
    it("removes accents and lowercases", () => {
        expect(foldText("Montréal")).toBe("montreal");
    });
});

describe("mentions", () => {
    it("matches a whole word", () => {
        expect(mentions("Senior Developer", "developer")).toBe(true);
    });

    it("matches plurals", () => {
        expect(mentions("Developers", "developer")).toBe(true);
    });

    it("does not match inside a word", () => {
        expect(mentions("Internal Tools", "intern")).toBe(false);
    });

    it("matches hyphenated compounds in all three forms", () => {
        expect(mentions("front-end", "front-end")).toBe(true);
        expect(mentions("front end", "front-end")).toBe(true);
        expect(mentions("frontend", "front-end")).toBe(true);
        expect(mentions("front-end", "front end")).toBe(true);
        expect(mentions("front-end", "frontend")).toBe(true);
    });

    it("matches a spaced haystack against an unsplit term", () => {
        expect(mentions("front end", "frontend")).toBe(true);
        expect(mentions("Senior Front End Developer", "frontend")).toBe(true);
        expect(mentions("frontend", "front end")).toBe(true);
        expect(mentions("back end", "backend")).toBe(true);
    });

    it("does not join words past a word boundary", () => {
        expect(mentions("front endpoint", "frontend")).toBe(false);
    });

    it("is accent and case insensitive", () => {
        expect(mentions("INGÉNIEUR", "ingenieur")).toBe(true);
    });

    it("never matches an empty term", () => {
        expect(mentions("Senior Developer", "")).toBe(false);
        expect(mentions("Senior Developer", "   ")).toBe(false);
    });
});
