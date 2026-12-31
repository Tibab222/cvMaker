import { describe, expect, it } from "vitest";
import { collectSuggestions, filterSuggestions, matchRange, type Suggestion } from "./suggest";

const suggestion = (value: string): Suggestion => ({ value, count: 1, lastUsed: 0 });
const values = (suggestions: Suggestion[]) => suggestions.map(({ value }) => value);

describe("collectSuggestions", () => {
  it("merges spellings that differ only by accents, case or spaces, and keeps the most recent one", () => {
    const entries = [
      { value: "Société Générale", at: 1 },
      { value: " societe  generale ", at: 5 },
    ];
    const expected = [{ value: "societe generale", count: 2, lastUsed: 5 }];

    expect(collectSuggestions(entries)).toEqual(expected);
    expect(collectSuggestions(entries.toReversed())).toEqual(expected);
  });

  it('leaves out "Unknown" and empty values', () => {
    const entries = ["Unknown", " unknown ", "", "   ", "Acme"].map((value) => ({ value, at: 1 }));

    expect(values(collectSuggestions(entries))).toEqual(["Acme"]);
  });

  it("sorts by count, then by most recent use", () => {
    const entries = [
      { value: "Old", at: 1 },
      { value: "Recent", at: 9 },
      { value: "Twice", at: 2 },
      { value: "Twice", at: 3 },
    ];

    expect(values(collectSuggestions(entries))).toEqual(["Twice", "Recent", "Old"]);
  });
});

describe("filterSuggestions", () => {
  it("puts values with a word starting with the query before those that only contain it", () => {
    const all = ["Agence Lumen", "Societe Generale", "Acme"].map(suggestion);

    expect(values(filterSuggestions(all, "gen"))).toEqual(["Societe Generale", "Agence Lumen"]);
  });

  it("leaves out an exact match, whatever its accents and case", () => {
    const all = ["Société Générale", "Societe Generale Paris"].map(suggestion);

    expect(values(filterSuggestions(all, "societe generale"))).toEqual(["Societe Generale Paris"]);
  });

  it("returns the first suggestions for an empty query", () => {
    const all = ["Acme", "Globex", "Initech"].map(suggestion);

    expect(values(filterSuggestions(all, "  ", 2))).toEqual(["Acme", "Globex"]);
  });

  it("applies the limit after sorting the matches", () => {
    const all = ["Agence Lumen", "Generali", "Genentech"].map(suggestion);

    expect(values(filterSuggestions(all, "gen", 2))).toEqual(["Generali", "Genentech"]);
  });

  it("returns at most 8 suggestions by default", () => {
    const all = Array.from({ length: 10 }, (_, i) => suggestion(`Acme ${i}`));

    expect(filterSuggestions(all, "acme")).toHaveLength(8);
    expect(filterSuggestions(all, "")).toHaveLength(8);
  });
});

describe("matchRange", () => {
  it("finds the typed text, ignoring case and outer spaces", () => {
    expect(matchRange("Acme Corp", "corp")).toEqual([5, 9]);
    expect(matchRange("Acme Corp", " CORP ")).toEqual([5, 9]);
  });

  it("returns null when only the accents differ", () => {
    expect(matchRange("Générale", "gene")).toBeNull();
  });

  it("returns null for an empty query or when nothing matches", () => {
    expect(matchRange("Acme Corp", "")).toBeNull();
    expect(matchRange("Acme Corp", "   ")).toBeNull();
    expect(matchRange("Acme Corp", "globex")).toBeNull();
  });
});
