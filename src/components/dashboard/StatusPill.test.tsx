import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TONE_CLASSES } from "@/lib/dashboard-data";
import StatusPill from "./StatusPill";

describe("StatusPill", () => {
  it("shows its label", () => {
    render(<StatusPill label="Interview" tone="warn" />);

    expect(screen.getByText("Interview")).toBeTruthy();
  });

  it("takes the colors of its tone", () => {
    render(<StatusPill label="Rejected" tone="danger" />);

    expect(screen.getByText("Rejected").className).toContain(TONE_CLASSES.danger);
  });

  it("keeps extra classes", () => {
    render(<StatusPill label="Applied" tone="info" className="ml-2" />);

    expect(screen.getByText("Applied").className).toContain("ml-2");
  });
});
