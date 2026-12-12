import { describe, expect, it } from "vitest";
import { normalizeUrl, sameCompany, wordOverlap } from "./DiscoveryManager";

describe("sameCompany", () => {
    it("ignores legal words and accents", () => {
        expect(sameCompany("Bank of Montreal Inc.", "bank of montréal")).toBe(true);
    });

    it("matches a short name inside a longer one", () => {
        expect(sameCompany("Shopify", "Shopify Canada")).toBe(true);
    });

    it("rejects different companies and empty names", () => {
        expect(sameCompany("Shopify", "Amazon")).toBe(false);
        expect(sameCompany("", "Shopify")).toBe(false);
        expect(sameCompany("Shopify", "")).toBe(false);
    });

    it("does not match a very short name inside a longer one", () => {
        expect(sameCompany("UI", "UI Design GmbH")).toBe(false);
    });
});

describe("wordOverlap", () => {
    it("is 1 for the same title", () => {
        expect(wordOverlap("Senior Developer", "Senior Developer")).toBe(1);
    });

    it("is 0 with nothing in common", () => {
        expect(wordOverlap("Software Engineer", "Boat Captain")).toBe(0);
    });

    it("is between 0 and 1 for partial overlap", () => {
        const score = wordOverlap("Software Engineer", "Senior Software Engineer");
        expect(score).toBeGreaterThan(0);
        expect(score).toBeLessThan(1);
    });

    it("ignores small words and case", () => {
        expect(wordOverlap("Head of Engineering", "HEAD engineering")).toBe(1);
    });
});

describe("normalizeUrl", () => {
    it("drops the query string and trailing slash and lowercases the host", () => {
        expect(normalizeUrl("https://Example.com/Jobs/?utm_source=x&utm_medium=y")).toBe("https://example.com/Jobs");
    });

    it("returns an invalid URL trimmed without throwing", () => {
        expect(normalizeUrl("  not a url  ")).toBe("not a url");
    });
});
