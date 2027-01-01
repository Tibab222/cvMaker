import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ContactInput, ContactSummary } from "@shared/contacts.types";
import Contacts from "./Contacts";

const list = vi.fn();
const create = vi.fn();

vi.mock("@/api", () => ({
  api: {
    contacts: {
      list: () => list(),
      create: (input: ContactInput) => create(input),
      get: async (id: string) => ({
        ok: true,
        value: { ...(await list()).find((contact: ContactSummary) => contact.id === id), interactions: [], applications: [] },
      }),
      suggestedApplications: async () => [],
    },
    getApplications: async () => [],
  },
}));

const contact = (name: string, overrides: Partial<ContactSummary> = {}): ContactSummary => ({
  id: name,
  name,
  company: null,
  role: null,
  email: null,
  phone: null,
  linkedin_url: null,
  how_met: null,
  tags: [],
  notes: "",
  follow_up_every_days: null,
  next_follow_up_at: null,
  created_at: "2026-01-01T09:00:00.000Z",
  updated_at: "2026-01-01T09:00:00.000Z",
  last_contact_at: null,
  last_note: null,
  follow_up_at: null,
  ...overrides,
});

beforeEach(() => {
  list.mockReset();
  create.mockReset();
});
afterEach(cleanup);

describe("Contacts", () => {
  it("explains what contacts are for when there are none, and adds the first one", async () => {
    list.mockResolvedValue([]);
    create.mockImplementation(async (input: ContactInput) => ({ ok: true, value: contact(input.name, { role: "Recruiter", company: "Acme" }) }));
    render(<Contacts />);

    fireEvent.click(await screen.findByRole("button", { name: "Add a contact" }));
    const dialog = within(await screen.findByRole("dialog"));
    fireEvent.change(dialog.getByLabelText(/^Name/), { target: { value: "Marie Tremblay" } });
    fireEvent.change(dialog.getByLabelText("Tags"), { target: { value: "recruiter, react" } });
    fireEvent.click(dialog.getByRole("button", { name: "Add contact" }));

    expect(await screen.findByText("Recruiter @ Acme")).toBeTruthy();
    expect(create.mock.calls[0][0]).toMatchObject({ name: "Marie Tremblay", tags: ["recruiter", "react"], follow_up_every_days: null });
  });

  it("keeps the form open with the reason when a contact is refused", async () => {
    list.mockResolvedValue([]);
    create.mockResolvedValue({ ok: false, error: "Give the contact a name." });
    render(<Contacts />);

    fireEvent.click(await screen.findByRole("button", { name: "Add a contact" }));
    fireEvent.click(await screen.findByRole("button", { name: "Add contact" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Give the contact a name.");
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("finds a contact, then opens it", async () => {
    list.mockResolvedValue([contact("Élodie Roy", { notes: "Loves climbing" }), contact("Omar Beckett")]);
    render(<Contacts />);

    fireEvent.change(await screen.findByLabelText("Search contacts"), { target: { value: "elodie" } });
    await waitFor(() => expect(screen.queryByText("Omar Beckett")).toBeNull());
    fireEvent.click(screen.getByText("Élodie Roy"));

    expect(await within(await screen.findByRole("dialog")).findByDisplayValue("Loves climbing")).toBeTruthy();
  });

  it("counts and highlights the follow-ups that are due", async () => {
    list.mockResolvedValue([contact("Élodie Roy", { follow_up_at: "2020-01-01T09:00:00.000Z" }), contact("Omar Beckett")]);
    render(<Contacts />);

    expect(await screen.findByText("2 people · 1 to reach out to")).toBeTruthy();
    expect(screen.getByText(/^Due /)).toBeTruthy();
  });
});
