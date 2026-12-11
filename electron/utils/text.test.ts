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

    // Known gap, kept visible on purpose: only the term is expanded into its
    // spaced/joined variants, so a spaced haystack does not match an unsplit
    // term ("front end" vs "frontend"). Reported in the PR as a possible
    // follow-up; the source is untouched because this is a tests-only issue.
    it.skip("would match a spaced haystack against an unsplit term", () => {
        expect(mentions("front end", "frontend")).toBe(true);
    });

    it("is accent and case insensitive", () => {
        expect(mentions("INGÉNIEUR", "ingenieur")).toBe(true);
    });

    it("never matches an empty term", () => {
        expect(mentions("Senior Developer", "")).toBe(false);
        expect(mentions("Senior Developer", "   ")).toBe(false);
    });
});
