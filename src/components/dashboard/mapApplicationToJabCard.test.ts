import { JobApplicationStatus, type Application } from "@shared/jobApplications.type";
import { describe, expect, it } from "vitest";
import { compactNumber } from "@/lib/utils";
import { mapApplicationToJobCard, STATUS_META } from "./mapApplicationToJabCard";

const base = {
  id: "app-1",
  job_title: "Frontend Engineer",
  company_name: "Data Flow Inc",
  status: JobApplicationStatus.DRAFT,
  keywords: [],
  created_at: "2026-12-01 10:00:00",
  updated_at: "2026-12-01 10:00:00",
};

const application = (overrides: Partial<Application> = {}): Application => ({ ...base, ...overrides });

describe("mapApplicationToJobCard", () => {
  it("gives each status its label, tone and column from STATUS_META", () => {
    for (const status of Object.values(JobApplicationStatus)) {
      const card = mapApplicationToJobCard(application({ status }));
      expect(card.statusLabel).toBe(STATUS_META[status].label);
      expect(card.tone).toBe(STATUS_META[status].tone);
      expect(card.column).toBe(STATUS_META[status].column);
    }
  });

  it("maps REJECTED to Rejected / danger / archived", () => {
    const card = mapApplicationToJobCard(application({ status: JobApplicationStatus.REJECTED }));
    expect(card).toMatchObject({ statusLabel: "Rejected", tone: "danger", column: "archived" });
  });

  it("falls back to Backlog for an unknown status", () => {
    const card = mapApplicationToJobCard(application({ status: "WEIRD" as JobApplicationStatus }));
    expect(card).toMatchObject({ statusLabel: "Backlog", tone: "muted", column: "backlog" });
  });

  it("builds logo initials from the company name", () => {
    expect(mapApplicationToJobCard(application({ company_name: "Data Flow Inc" })).logo).toBe("DF");
  });

  it("uses ? as initials for an empty company name", () => {
    expect(mapApplicationToJobCard(application({ company_name: "  " })).logo).toBe("?");
  });

  it("formats the salary with compactNumber plus / year", () => {
    const card = mapApplicationToJobCard(application({ salary: 85000 }));
    expect(card.salary).toBe(`${compactNumber(85000)} / year`);
  });

  it("leaves salary undefined when there is none", () => {
    expect(mapApplicationToJobCard(application({ salary: null })).salary).toBeUndefined();
    expect(mapApplicationToJobCard(application({ salary: undefined })).salary).toBeUndefined();
  });

  it("keeps only the file name of resume and cover letter paths", () => {
    const card = mapApplicationToJobCard(
      application({
        pdf_file_path: "C:\\Users\\me\\Documents\\resume.pdf",
        motivation_letter_file_path: "/home/me/docs/cover-letter.pdf",
      }),
    );
    expect(card.resume).toBe("resume.pdf");
    expect(card.coverLetter).toBe("cover-letter.pdf");
  });

  it("leaves resume and cover letter undefined without paths", () => {
    const card = mapApplicationToJobCard(application({}));
    expect(card.resume).toBeUndefined();
    expect(card.coverLetter).toBeUndefined();
  });

  it("sets hasResumeSession from json_file_path", () => {
    expect(mapApplicationToJobCard(application({ json_file_path: "/data/session.json" })).hasResumeSession).toBe(true);
    expect(mapApplicationToJobCard(application({ json_file_path: null })).hasResumeSession).toBe(false);
    expect(mapApplicationToJobCard(application({ json_file_path: undefined })).hasResumeSession).toBe(false);
  });
});
