import { useState, type ReactNode } from "react";
import { ExternalLink, Mail, Pencil, Phone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAutosave } from "@/lib/useAutosave";
import { MAX_CONTACT_NOTES_LENGTH, type ContactInteraction } from "@shared/contacts.types";
import AutosaveStatus from "../general/AutosaveStatus";
import AddContactDialog from "./AddContactDialog";
import ContactApplications from "./ContactApplications";
import { initialsOf, roleAtCompany } from "./contacts.shared";
import FollowUpPicker from "./FollowUpPicker";
import InteractionComposer from "./InteractionComposer";
import InteractionTimeline from "./InteractionTimeline";
import TagList from "./TagList";
import { useContact } from "./useContact";

interface Props {
  contactId: string | null;
  onClose: () => void;
  /** After every change, for the page behind. */
  onChanged: () => void;
  onOpenApplication: (applicationId: string) => void;
}

/** A contact: who they are, what to keep in mind, what happened with them and when to reach out again. */
export default function ContactSheet({ contactId, ...props }: Props) {
  return (
    <Sheet open={!!contactId} onOpenChange={(open) => !open && props.onClose()}>
      <SheetContent side="right" className="gap-0 bg-background p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
        {contactId && <ContactBody key={contactId} id={contactId} {...props} />}
      </SheetContent>
    </Sheet>
  );
}

function ContactBody({ id, onClose, onChanged, onOpenApplication }: Omit<Props, "contactId"> & { id: string }) {
  const { contact, suggested, change } = useContact(id, { onChanged, onMissing: onClose });
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!contact) {
    return (
      <div className="space-y-4 p-5">
        <SheetTitle className="sr-only">Loading the contact</SheetTitle>
        <Skeleton className="h-11 w-2/3" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  const remove = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    if (!(await api.contacts.remove(id).catch(() => false))) {
      toast.error("Could not delete this contact");
      return;
    }
    toast.success(`${contact.name} deleted`);
    onChanged();
    onClose();
  };

  const removeInteraction = async ({ id: interactionId, kind, happened_at, note, application_id }: ContactInteraction) => {
    if (!(await change(() => api.contacts.removeInteraction(interactionId)))) return;
    toast.success("Entry deleted", {
      action: { label: "Undo", onClick: () => void change(() => api.contacts.logInteraction(id, { kind, happened_at, note, application_id })) },
    });
  };

  return (
    <>
      <SheetHeader className="gap-3 border-b border-border/70 px-5 py-4">
        <div className="flex items-center gap-3 pr-8">
          <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-muted text-sm font-semibold text-brand">
            {initialsOf(contact.name)}
          </span>
          <div className="min-w-0">
            <SheetTitle className="break-words text-base leading-snug">{contact.name}</SheetTitle>
            <SheetDescription className="text-xs">{roleAtCompany(contact) || "No role or company yet"}</SheetDescription>
          </div>
        </div>
        {(contact.how_met || contact.tags.length > 0) && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            {contact.how_met && <span>Met: {contact.how_met}</span>}
            <TagList tags={contact.tags} />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-1.5">
          {contact.email && <CopyButton icon={<Mail className="size-3.5" />} label="Email" text={contact.email} />}
          {contact.phone && <CopyButton icon={<Phone className="size-3.5" />} label="Phone" text={contact.phone} />}
          {contact.linkedin_url && (
            <Button asChild variant="outline" size="sm" className="h-7 text-xs">
              <a href={contact.linkedin_url} target="_blank" rel="noreferrer"><ExternalLink className="size-3.5" /> LinkedIn</a>
            </Button>
          )}
          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => setEditing(true)}><Pencil className="size-3.5" /> Edit</Button>
          <Button
            variant={confirmDelete ? "destructive" : "ghost"}
            size="sm"
            className="ml-auto h-7 text-xs"
            onClick={() => void remove()}
            onBlur={() => setConfirmDelete(false)}
          >
            <Trash2 className="size-3.5" /> {confirmDelete ? "Click again to delete" : "Delete"}
          </Button>
        </div>
      </SheetHeader>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
        <KeepInMind notes={contact.notes} onSave={(notes) => change(() => api.contacts.update(id, { notes }))} />
        <section>
          <InteractionComposer onLog={(input) => change(() => api.contacts.logInteraction(id, input))} />
          <FollowUpPicker contact={contact} onChange={(followUp) => void change(() => api.contacts.update(id, followUp))} />
        </section>
        {contact.interactions.length > 0 && <InteractionTimeline interactions={contact.interactions} onRemove={(interaction) => void removeInteraction(interaction)} />}
        {(contact.applications.length > 0 || suggested.length > 0) && (
          <section>
            <h3 className="mb-1.5 text-xs font-medium text-muted-foreground">{contact.applications.length > 0 ? "Applications" : `Your applications at ${contact.company}`}</h3>
            <ContactApplications
              linked={contact.applications}
              suggested={suggested}
              onOpen={onOpenApplication}
              onLink={(applicationId, role) => void change(() => api.contacts.linkApplication(id, applicationId, role))}
              onUnlink={(applicationId) => void change(() => api.contacts.unlinkApplication(id, applicationId))}
            />
          </section>
        )}
      </div>

      <AddContactDialog
        open={editing}
        onOpenChange={setEditing}
        contact={contact}
        onSave={async (input) => {
          const result = await api.contacts.update(id, input);
          if (result.ok) await change(async () => result);
          return result;
        }}
      />
    </>
  );
}

function KeepInMind({ notes, onSave }: { notes: string; onSave: (notes: string) => Promise<boolean> }) {
  const [text, setText] = useState(notes);
  const { state, saveNow } = useAutosave(text, onSave);
  return (
    <section>
      <div className="mb-1 flex items-center justify-between">
        <label htmlFor="contact-keep-in-mind" className="text-xs font-medium text-muted-foreground">Keep in mind</label>
        <AutosaveStatus state={state} />
      </div>
      <Textarea
        id="contact-keep-in-mind"
        value={text}
        maxLength={MAX_CONTACT_NOTES_LENGTH}
        onChange={(event) => setText(event.target.value)}
        onBlur={saveNow}
        placeholder="Two kids, loves climbing, prefers email…"
        className="min-h-0 resize-none border-transparent bg-muted/50"
      />
    </section>
  );
}

function CopyButton({ icon, label, text }: { icon: ReactNode; label: string; text: string }) {
  const copy = () => navigator.clipboard.writeText(text).then(() => toast.success(`${label} copied`), () => toast.error("Could not copy it"));
  return (
    <Button variant="outline" size="sm" className="h-7 max-w-56 text-xs" title={`Copy: ${text}`} onClick={() => void copy()}>
      {icon} <span className="truncate">{text}</span>
    </Button>
  );
}
