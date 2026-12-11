import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { scoreTone } from "@/lib/opportunities";
import ScoreRing from "./ScoreRing";

describe("scoreTone", () => {
  it("says Not scored for null", () => {
    expect(scoreTone(null).label).toBe("Not scored");
  });

  it("says Strong match from 70 up", () => {
    expect(scoreTone(70).label).toBe("Strong match");
    expect(scoreTone(100).label).toBe("Strong match");
  });

  it("says Partial match between 45 and 69", () => {
    expect(scoreTone(45).label).toBe("Partial match");
    expect(scoreTone(69).label).toBe("Partial match");
  });

  it("says Weak match below 45", () => {
    expect(scoreTone(44).label).toBe("Weak match");
    expect(scoreTone(0).label).toBe("Weak match");
  });
});

describe("ScoreRing", () => {
  it("shows the score and a title with the label and score/100", () => {
    render(<ScoreRing score={72} />);

    expect(screen.getByText("72")).toBeTruthy();
    expect(screen.getByTitle("Strong match · 72/100")).toBeTruthy();
  });

  it("shows a dash and a Not scored title without a score", () => {
    render(<ScoreRing score={null} />);

    expect(screen.getByText("–")).toBeTruthy();
    expect(screen.getByTitle("Not scored")).toBeTruthy();
  });

  it("applies the size prop to the box and the SVG", () => {
    render(<ScoreRing score={50} size={80} />);

    const ring = screen.getByTitle("Partial match · 50/100");
    expect(ring.style.width).toBe("80px");
    expect(ring.style.height).toBe("80px");
    expect(ring.querySelector("svg")?.getAttribute("width")).toBe("80");
    expect(ring.querySelector("svg")?.getAttribute("height")).toBe("80");
  });

  it("keeps an extra className", () => {
    render(<ScoreRing score={10} className="ml-2" />);

    expect(screen.getByTitle("Weak match · 10/100").className).toContain("ml-2");
  });
});
