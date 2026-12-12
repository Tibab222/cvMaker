import { describe, expect, it } from "vitest";
import { JobSourceKind } from "../../../shared/discovery.types";
import { decodeEntities, htmlToText, labelFromToken, parseBoardInput, slugCandidates } from "./boards";

describe("parseBoardInput", () => {
    it("parses the greenhouse:acme shorthand", () => {
        expect(parseBoardInput("greenhouse:acme")).toEqual({ kind: JobSourceKind.GREENHOUSE, token: "acme" });
    });

    it("parses Greenhouse board URLs", () => {
        expect(parseBoardInput("boards.greenhouse.io/acme")).toEqual({ kind: JobSourceKind.GREENHOUSE, token: "acme" });
        expect(parseBoardInput("job-boards.greenhouse.io/acme/jobs/123")).toEqual({ kind: JobSourceKind.GREENHOUSE, token: "acme" });
        expect(parseBoardInput("boards-api.greenhouse.io/v1/boards/acme/jobs")).toEqual({ kind: JobSourceKind.GREENHOUSE, token: "acme" });
        expect(parseBoardInput("https://boards.greenhouse.io/embed?for=acme")).toEqual({ kind: JobSourceKind.GREENHOUSE, token: "acme" });
    });

    it("parses Lever board URLs, including the EU host", () => {
        expect(parseBoardInput("jobs.lever.co/acme")).toEqual({ kind: JobSourceKind.LEVER, token: "acme" });
        expect(parseBoardInput("https://jobs.eu.lever.co/acme")).toEqual({ kind: JobSourceKind.LEVER, token: "eu:acme" });
    });

    it("parses Ashby board URLs", () => {
        expect(parseBoardInput("https://jobs.ashbyhq.com/acme/some/path")).toEqual({ kind: JobSourceKind.ASHBY, token: "acme" });
    });

    it("accepts URLs without a scheme", () => {
        expect(parseBoardInput("jobs.lever.co/acme")).toEqual({ kind: JobSourceKind.LEVER, token: "acme" });
    });

    it("returns null for unknown sites, empty input and invalid slugs", () => {
        expect(parseBoardInput("https://example.com/careers")).toBeNull();
        expect(parseBoardInput("")).toBeNull();
        expect(parseBoardInput("   ")).toBeNull();
        expect(parseBoardInput("not a board")).toBeNull();
        expect(parseBoardInput("greenhouse:bad/slug")).toBeNull();
    });
});

describe("slugCandidates", () => {
    it("returns the joined and hyphenated forms", () => {
        expect(slugCandidates("Wealth Simple Inc.")).toEqual(["wealthsimple", "wealth-simple"]);
    });
});

describe("labelFromToken", () => {
    it("turns a slug into a title-cased label and strips the eu: prefix", () => {
        expect(labelFromToken("eu:acme-corp")).toBe("Acme Corp");
    });
});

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

    it("never leaves more than one empty line in a row", () => {
        expect(htmlToText("<p>a</p><br><br><br><br><p>b</p>")).not.toContain("\n\n\n");
    });

    it("does not keep scripts or styles", () => {
        expect(htmlToText('<script>alert("x")</script><p>ok</p>')).toBe("ok");
        expect(htmlToText("<style>p{}</style>text")).toBe("text");
    });
});
