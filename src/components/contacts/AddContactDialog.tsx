import { useEffect, useState } from "react";
import { Building2, Check, Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { collectSuggestions, type Suggestion } from "@/lib/suggest";
import { MAX_CONTACT_NAME_LENGTH, MAX_CONTACT_NOTES_LENGTH, type ContactInput, type ContactResult, type ContactSummary } from "@shared/contacts.types";
import type { Application } from "@shared/jobApplications.type";
import { parseTags } from "@shared/profileFields";
import { parseDbDate } from "@shared/utils";
import SuggestInput from "../dashboard/SuggestInput";
import { FOLLOW_UP_RHYTHMS } from "./contacts.shared";

const NO_RHYTHM = "none";

const EMPTY_FORM = { name: "", role: "", company: "", email: "", phone: "", linkedin_url: "", how_met: "", tags: "", notes: "", rhythm: NO_RHYTHM };
type FormState = typeof EMPTY_FORM;

const formOf = (contact: ContactSummary): FormState => ({
  ...EMPTY_FORM,
  name: contact.name,
  role: contact.role ?? "",
  company: contact.company ?? "",
  email: contact.email ?? "",
  phone: contact.phone ?? "",
  linkedin_url: contact.linkedin_url ?? "",
  how_met: contact.how_met ?? "",
  tags: contact.tags.join(", "),
});

const TEXT_FIELDS: { key: keyof FormState; label: string; placeholder: string; type?: string }[] = [
  { key: "email", label: "Email", placeholder: "marie@example.com" },
  { key: "phone", label: "Phone", placeholder: "514 555-0123", type: "tel" },
  { key: "linkedin_url", label: "LinkedIn", placeholder: "https://www.linkedin.com/in/…" },
  { key: "how_met", label: "How you met", placeholder: "Meetup, former colleague…" },
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The contact to edit. Its notes and follow-up are changed on its sheet, so they are not in the form. */
  contact?: ContactSummary;
  onSave: (input: ContactInput) => Promise<ContactResult<ContactSummary>>;
}

/** Adds a contact, or edits the given one. */
export default function AddContactDialog({ open, onOpenChange, contact, onSave }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        {/* mounted on each opening, so nothing is left from the last time */}
        {open && <ContactForm contact={contact} onSave={onSave} onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function ContactForm({ contact, onSave, onClose }: Pick<Props, "contact" | "onSave"> & { onClose: () => void }) {
  const [form, setForm] = useState<FormState>(() => (contact ? formOf(contact) : EMPTY_FORM));
  const [companies, setCompanies] = useState<Suggestion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // the spelling used on the applications is what links a contact to them
  useEffect(() => {
    api.getApplications()
      .then((applications: Application[]) => setCompanies(collectSuggestions(applications.map((application) => ({
        value: application.company_name,
        at: parseDbDate(application.applied_at ?? application.created_at)?.getTime() ?? 0,
      })))))
      .catch(() => undefined);
  }, []);

  const set = (key: keyof FormState, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError(null);
  };

  const submit = async () => {
    setSaving(true);
    const { rhythm, notes, tags, ...fields } = form;
    const input: ContactInput = { ...fields, tags: parseTags(tags) };
    if (!contact) Object.assign(input, { notes, follow_up_every_days: rhythm === NO_RHYTHM ? null : Number(rhythm) });
    const result = await onSave(input)
      .catch((reason: Error) => ({ ok: false as const, error: reason.message }));
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    toast.success(contact ? "Contact saved" : `${result.value.name} added to your contacts`);
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{contact ? "Edit the contact" : "Add a contact"}</DialogTitle>
        <DialogDescription>Only the name is needed, the rest can wait.</DialogDescription>
      </DialogHeader>
      <form
        id="contact-form"
        noValidate
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <div className="grid gap-1.5 sm:col-span-2">
          <Label htmlFor="contact-name">Name <span className="text-destructive">*</span></Label>
          <Input id="contact-name" autoFocus required maxLength={MAX_CONTACT_NAME_LENGTH} value={form.name} onChange={(event) => set("name", event.target.value)} placeholder="Marie Tremblay" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="contact-role">Role</Label>
          <Input id="contact-role" value={form.role} onChange={(event) => set("role", event.target.value)} placeholder="Talent partner" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="contact-company">Company</Label>
          <SuggestInput id="contact-company" icon={Building2} value={form.company} onChange={(value) => set("company", value)} suggestions={companies} placeholder="Acme" />
        </div>
        {TEXT_FIELDS.map(({ key, label, placeholder, type }) => (
          <div key={key} className="grid gap-1.5">
            <Label htmlFor={`contact-${key}`}>{label}</Label>
            <Input id={`contact-${key}`} type={type} value={form[key]} onChange={(event) => set(key, event.target.value)} placeholder={placeholder} />
          </div>
        ))}
        <div className="grid gap-1.5">
          <Label htmlFor="contact-tags">Tags</Label>
          <Input id="contact-tags" value={form.tags} onChange={(event) => set("tags", event.target.value)} placeholder="recruiter, react" />
        </div>
        {!contact && (
          <>
            <div className="grid gap-1.5">
              <Label htmlFor="contact-rhythm">Follow up</Label>
              <Select value={form.rhythm} onValueChange={(value) => set("rhythm", value)}>
                <SelectTrigger id="contact-rhythm" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_RHYTHM}>No reminder</SelectItem>
                  {FOLLOW_UP_RHYTHMS.map(({ days, label }) => <SelectItem key={days} value={String(days)}>{label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5 sm:col-span-2">
              <Label htmlFor="contact-notes">Notes</Label>
              <Textarea id="contact-notes" rows={3} maxLength={MAX_CONTACT_NOTES_LENGTH} value={form.notes} onChange={(event) => set("notes", event.target.value)} />
            </div>
          </>
        )}
        {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
      </form>
      <DialogFooter>
        <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
        <Button type="submit" form="contact-form" disabled={saving} className="gap-1.5">
          {saving ? <Loader2 className="size-4 animate-spin" /> : contact ? <Check className="size-4" /> : <UserPlus className="size-4" />}
          {contact ? "Save" : "Add contact"}
        </Button>
      </DialogFooter>
    </>
  );
}
