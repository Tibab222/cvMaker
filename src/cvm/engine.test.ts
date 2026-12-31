import type { CvmMeta, CvmTemplate } from "@shared/cvm/format";
import { describe, expect, it } from "vitest";
import { compileCvm, formatText, splitLines, staticFieldHtml, type RenderMode } from "./engine";

const template = (source: string, meta: Partial<CvmMeta> = {}): CvmTemplate => ({
  meta: { id: "t", name: "T", page: { size: "A4", margin: "15mm" }, ...meta },
  template: source,
  css: "",
  source,
});

const render = (
  source: string,
  context: Record<string, unknown> = {},
  { mode = "static", meta }: { mode?: RenderMode; meta?: Partial<CvmMeta> } = {},
) => compileCvm(template(source, meta)).render(context, mode);

const html = (source: string, context?: Record<string, unknown>) => {
  const output = render(source, context);
  expect(output.error).toBeUndefined();
  return output.html;
};

describe("text formatting", () => {
  it("escapes the text and renders the bold marks", () => {
    expect(formatText("a **b** <i>")).toBe("a <strong>b</strong> &lt;i&gt;");
  });

  it("splits lines without the typed bullet characters and the empty lines", () => {
    expect(splitLines("- one\n\n• two\r\n  three ")).toEqual(["one", "two", "three"]);
  });

  it("renders a static field as bullets or lines", () => {
    expect(staticFieldHtml("a\nb", "bullets")).toBe('<ul class="cv-bullets"><li>a</li><li>b</li></ul>');
    expect(staticFieldHtml("a\nb", "lines")).toBe("a<br>b");
  });
});

describe("dates", () => {
  it("formats periods and keeps a bare year", () => {
    const period = '{{period s e "MMM yyyy"}}';

    expect(html(period, { lang: "en", s: "2024-04", e: "Present" })).toBe("Apr 2024 – Present");
    expect(html(period, { lang: "en", s: "2024-04", e: "2024-04" })).toBe("Apr 2024");
    expect(html('{{date "2023"}}')).toBe("2023");
  });

  it("formats dates in French, without the dot of short months", () => {
    expect(html('{{date "2024-01" "MMM yyyy"}}', { lang: "fr" })).toBe("janv 2024");
  });

  it("uses the separator it is given", () => {
    expect(html('{{period "2022" "2023" "yyyy" sep=" / "}}')).toBe("2022 / 2023");
  });
});

describe("lists", () => {
  const skills = [
    { name: "React", category: "Front" },
    { name: "Chess" },
    { name: "Node", category: "Back" },
    { name: "Vue", category: "Front" },
  ];

  it("groups in first-seen order, with a group for the items without a category", () => {
    expect(html('{{#each (groupBy skills "category")}}{{key}}: {{join items ", " "name"}};{{/each}}', { lang: "en", skills }))
      .toBe("Front: React, Vue;Other: Chess;Back: Node;");
    expect(html('{{#each (groupBy skills "category" fallback="Misc")}}{{key}};{{/each}}', { skills })).toBe("Front;Misc;Back;");
  });

  it("filters, limits, counts and joins", () => {
    expect(html('{{join (where skills "category" "Front") ", " "name"}}', { skills })).toBe("React, Vue");
    expect(html('{{join (whereNot skills "category" "Front") ", " "name"}}', { skills })).toBe("Chess, Node");
    expect(html('{{join (limit skills 2) ", " "name"}}', { skills })).toBe("React, Chess");
    expect(html("{{count skills}}", { skills })).toBe("4");
    expect(html('{{join list " | "}}', { list: ["a", "", null, "  ", "b"] })).toBe("a | b");
  });
});

describe("links and labels", () => {
  it("shortens links and adds a missing protocol", () => {
    expect(html("{{shortUrl link}}", { link: "https://www.site.com/a/" })).toBe("site.com/a");
    expect(html("{{href link}}", { link: "site.com" })).toBe("https://site.com");
    expect(html("{{href link}}", { link: "http://site.com" })).toBe("http://site.com");
  });

  it("uses the labels of the template before the built-in ones", () => {
    const meta = { i18n: { fr: { stack: "Technologies" } } };

    expect(render('{{t "stack"}} / {{t "present"}}', { lang: "fr" }, { meta }).html).toBe("Technologies / Présent");
    expect(render('{{t "stack"}}', { lang: "fr" }).html).toBe("Stack");
  });
});

describe("editable fields", () => {
  const e = { __type: "experience", id: "e1", jobTitle: "Lead <Dev>", __orig: { jobTitle: "Developer" } };

  it("are slots in interactive mode and escaped text in static mode", () => {
    const interactive = render('{{edit e "jobTitle"}}', { e }, { mode: "interactive" });

    expect(interactive.html).toBe('<cv-slot data-slot="0"></cv-slot>');
    expect(interactive.slots).toHaveLength(1);
    expect(interactive.slots[0]).toMatchObject({
      kind: "field",
      entityType: "experience",
      id: "e1",
      field: "jobTitle",
      defaultValue: "Developer",
      multiline: false,
    });

    const fixed = render('{{edit e "jobTitle"}}', { e });
    expect(fixed.html).toBe("Lead &lt;Dev&gt;");
    expect(fixed.slots).toEqual([]);
  });

  it("can be free text, on several lines when shown as bullets", () => {
    const { slots } = render(
      '{{edit "section:skills" "title" "Skills"}}{{edit "section:skills" "intro" "A" display="bullets"}}',
      {},
      { mode: "interactive" },
    );

    expect(slots).toMatchObject([
      { entityType: "section", id: "skills", field: "title", defaultValue: "Skills", multiline: false, display: "text" },
      { entityType: "section", id: "skills", field: "intro", defaultValue: "A", multiline: true, display: "bullets" },
    ]);
  });

  it("skips the empty sentences of a static summary", () => {
    const summary = ["One", "", "Two"];

    expect(html("{{editSummary}}", { summary })).toBe('<ul class="cv-summary cv-bullets"><li>One</li><li>Two</li></ul>');
    expect(html('{{editSummary style="paragraph"}}', { summary })).toBe('<p class="cv-summary">One Two</p>');
  });
});

describe("safety", () => {
  it("removes scripts, event handlers and remote images, and keeps links", () => {
    const root = document.createElement("div");
    root.innerHTML = html(
      '<p onclick="alert(1)">Hi</p><script>alert(1)</script><img src="https://example.com/a.png"><a href="https://example.com">Site</a>',
    );

    expect(root.querySelector("script")).toBeNull();
    expect(root.querySelector("p")?.hasAttribute("onclick")).toBe(false);
    expect(root.querySelector("img")?.hasAttribute("src")).toBe(false);
    expect(root.querySelector("a")?.getAttribute("href")).toBe("https://example.com");
  });

  it.each(["{{#if}}", "{{nope a}}"])("returns the error of %s instead of throwing", (source) => {
    const output = render(source, { a: 1 });

    expect(output.html).toBe("");
    expect(output.slots).toEqual([]);
    expect(output.error).toBeTruthy();
  });
});
