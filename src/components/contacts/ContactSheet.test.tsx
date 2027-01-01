import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ContactDetails, ContactsApi } from "@shared/contacts.types";
import { JobApplicationStatus } from "@shared/jobApplications.type";
import ContactSheet from "./ContactSheet";

const contacts = vi.hoisted(() => ({
  get: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  logInteraction: vi.fn(),
  removeInteraction: vi.fn(),
  linkApplication: vi.fn(),
  unlinkApplication: vi.fn(),
  suggestedApplications: vi.fn(),
} satisfies Partial<Record<keyof ContactsApi, unknown>>));
vi.mock("@/api", () => ({ api: { contacts, getApplications: async () => [] } }));

const marie: ContactDetails = {
  id: "c1",
  name: "Marie Tremblay",
  company: "Acme",
  role: "Recruiter",
  email: "marie@example.com",
  phone: null,
  linkedin_url: null,
  how_met: "React meetup",
  tags: ["react"],
  notes: "Prefers email",
  follow_up_every_days: null,
  next_follow_up_at: null,
  created_at: "2026-01-01T09:00:00.000Z",
  updated_at: "2026-01-01T09:00:00.000Z",
  last_contact_at: "2026-02-01T12:00:00.000Z",
  last_note: "I owe her a coffee",
  follow_up_at: null,
  interactions: [{ id: 7, contact_id: "c1", kind: "meeting", happened_at: "2026-02-01T12:00:00.000Z", note: "I owe her a coffee", application_id: null }],
  applications: [],
};

const props = { onClose: vi.fn(), onChanged: vi.fn(), onOpenApplication: vi.fn() };

async function openSheet(overrides: Partial<ContactDetails> = {}) {
  contacts.get.mockResolvedValue({ ok: true, value: { ...marie, ...overrides } });
  render(<ContactSheet contactId="c1" {...props} />);
  await screen.findByText("Marie Tremblay");
}

beforeEach(() => {
  vi.clearAllMocks();
  contacts.suggestedApplications.mockResolvedValue([]);
  for (const change of [contacts.update, contacts.logInteraction, contacts.linkApplication]) change.mockResolvedValue({ ok: true, value: marie });
  for (const change of [contacts.remove, contacts.removeInteraction, contacts.unlinkApplication]) change.mockResolvedValue(true);
});
afterEach(cleanup);

describe("ContactSheet", () => {
  it("shows what to keep in mind and what happened", async () => {
    await openSheet();
    expect(screen.getByText("Recruiter @ Acme")).toBeTruthy();
    expect(screen.getByDisplayValue("Prefers email")).toBeTruthy();
    expect(screen.getByText("I owe her a coffee")).toBeTruthy();
  });

  it("closes when the contact no longer exists", async () => {
    contacts.get.mockResolvedValue({ ok: false, error: "This contact no longer exists." });
    render(<ContactSheet contactId="c1" {...props} />);
    await waitFor(() => expect(props.onClose).toHaveBeenCalled());
  });

  it("logs what happened with Enter, as a note of today, then empties the box", async () => {
    await openSheet();
    const box = screen.getByLabelText<HTMLTextAreaElement>("What happened?");
    fireEvent.keyDown(box, { key: "Enter" });
    fireEvent.change(box, { target: { value: "Sent her my resume" } });
    fireEvent.keyDown(box, { key: "Enter", shiftKey: true });
    expect(contacts.logInteraction).not.toHaveBeenCalled();

    fireEvent.keyDown(box, { key: "Enter" });
    await waitFor(() => expect(box.value).toBe(""));
    expect(contacts.logInteraction.mock.calls).toEqual([["c1", { kind: "other", note: "Sent her my resume", happened_at: undefined }]]);
    expect(props.onChanged).toHaveBeenCalledTimes(1);
  });

  it("logs a call on another day without any text, but not in the future", async () => {
    await openSheet();
    const add = screen.getByRole<HTMLButtonElement>("button", { name: "Add" });
    fireEvent.click(screen.getByRole("button", { name: "Call" }));
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2999-01-01" } });
    expect(add.disabled).toBe(true);

    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2026-03-05" } });
    fireEvent.click(add);
    await waitFor(() => expect(contacts.logInteraction).toHaveBeenCalledWith("c1", { kind: "call", note: "", happened_at: new Date(2026, 2, 5, 12).toISOString() }));
  });

  it("keeps the text when it could not be saved", async () => {
    contacts.logInteraction.mockResolvedValue({ ok: false, error: "Nope" });
    await openSheet();
    const box = screen.getByLabelText<HTMLTextAreaElement>("What happened?");
    fireEvent.change(box, { target: { value: "Important" } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    await waitFor(() => expect(contacts.logInteraction).toHaveBeenCalled());
    expect(box.value).toBe("Important");
    expect(props.onChanged).not.toHaveBeenCalled();
  });

  it("sets a rhythm, which replaces the planned date", async () => {
    await openSheet({ next_follow_up_at: "2999-01-01T09:00:00.000Z", follow_up_at: "2999-01-01T09:00:00.000Z" });
    fireEvent.click(screen.getByRole("button", { name: /^Follow up/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Every month" }));
    await waitFor(() => expect(contacts.update).toHaveBeenCalledWith("c1", { follow_up_every_days: 30, next_follow_up_at: null }));
  });

  it("edits the details without touching the notes or the follow-up", async () => {
    await openSheet();
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    const form = within(await screen.findByRole("dialog", { name: "Edit the contact" }));
    expect(form.queryByLabelText("Notes")).toBeNull();
    fireEvent.change(form.getByLabelText("Role"), { target: { value: "Head of talent" } });
    fireEvent.click(form.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(contacts.update).toHaveBeenCalledTimes(1));
    const [, input] = contacts.update.mock.calls[0];
    expect(input).toMatchObject({ name: "Marie Tremblay", role: "Head of talent", tags: ["react"] });
    expect(input).not.toHaveProperty("notes");
    expect(input).not.toHaveProperty("follow_up_every_days");
  });

  it("links an application of the same company, and opens it", async () => {
    contacts.suggestedApplications.mockResolvedValue([{ id: "a1", company_name: "Acme", job_title: "React developer", status: JobApplicationStatus.APPLIED }]);
    await openSheet();
    expect(screen.getByText("Your applications at Acme")).toBeTruthy();
    fireEvent.click(screen.getByText("React developer"));
    expect(props.onOpenApplication).toHaveBeenCalledWith("a1");

    fireEvent.keyDown(screen.getByRole("button", { name: "Link React developer" }), { key: "Enter" });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Recruiter" }));
    await waitFor(() => expect(contacts.linkApplication).toHaveBeenCalledWith("c1", "a1", "recruiter"));
  });

  it("deletes the contact only on the second click", async () => {
    await openSheet();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(contacts.remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Click again to delete" }));
    await waitFor(() => expect(props.onClose).toHaveBeenCalled());
    expect(contacts.remove).toHaveBeenCalledWith("c1");
    expect(props.onChanged).toHaveBeenCalled();
  });
});
