import { useMemo, useState } from "react";
import { ContactRound, Search, SearchX, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useUiStore } from "@/store/ui";
import { contactTags, isFollowUpDue, selectContacts } from "@shared/contacts";
import type { ContactSort } from "@shared/contacts.types";
import EmptyState from "../general/EmptyState";
import PageHeader from "../general/PageHeader";
import AddContactDialog from "./AddContactDialog";
import ContactSheet from "./ContactSheet";
import ContactsTable from "./ContactsTable";
import { useContacts } from "./useContacts";

// a tag cannot hold a line break, so this never hides a real one
const ALL_TAGS = "\n";

const SORTS: { value: ContactSort; label: string }[] = [
  { value: "name", label: "Name" },
  { value: "last_contact", label: "Last contact" },
  { value: "follow_up", label: "Next follow-up" },
];

export default function Contacts() {
  const { contacts, addContact, refresh } = useContacts();
  const showApplication = useUiStore((state) => state.showApplication);
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState(ALL_TAGS);
  const [sort, setSort] = useState<ContactSort>("name");
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const tags = useMemo(() => contactTags(contacts ?? []), [contacts]);
  const visible = useMemo(
    () => selectContacts(contacts ?? [], { search, tag: tag === ALL_TAGS ? undefined : tag, sort }),
    [contacts, search, tag, sort],
  );
  const due = (contacts ?? []).filter((contact) => isFollowUpDue(contact.follow_up_at)).length;
  const total = contacts?.length ?? 0;

  const addButton = (
    <Button size="sm" className="gap-1.5" onClick={() => setAdding(true)}>
      <UserPlus className="size-4" /> Add a contact
    </Button>
  );

  return (
    <div className="flex min-h-full w-full flex-col">
      <PageHeader
        icon={ContactRound}
        title="Contacts"
        description={total === 0 ? "The people of your job search" : `${total} ${total > 1 ? "people" : "person"}${due > 0 ? ` · ${due} to reach out to` : ""}`}
        actions={total > 0 && addButton}
      />

      <div className="@container mx-auto w-full max-w-5xl space-y-4 px-4 py-5 md:px-6">
        {contacts === null ? (
          <div className="space-y-2">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}</div>
        ) : total === 0 ? (
          <EmptyState
            icon={ContactRound}
            title="Keep track of the people who can help"
            description="Recruiters, former colleagues, someone met at a meetup: note who they are, how you met and when to reach out again. Everything stays on your computer."
            action={addButton}
          />
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full @2xl:w-auto @2xl:flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search contacts" placeholder="Search by name, company or role" className="pl-8" />
              </div>
              {tags.length > 0 && (
                <Select value={tag} onValueChange={setTag}>
                  <SelectTrigger aria-label="Filter by tag" className="w-40"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_TAGS}>All tags</SelectItem>
                    {tags.map((name) => <SelectItem key={name} value={name}>{name}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
              <Select value={sort} onValueChange={(value) => setSort(value as ContactSort)}>
                <SelectTrigger aria-label="Sort by" className="w-52">
                  <span className="flex items-center gap-1"><span className="text-muted-foreground">Sort by</span> <SelectValue /></span>
                </SelectTrigger>
                <SelectContent>
                  {SORTS.map(({ value, label }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {visible.length > 0 ? (
              <ContactsTable contacts={visible} onOpen={setOpenId} />
            ) : (
              <EmptyState
                compact
                icon={SearchX}
                title="No contact matches"
                action={<Button size="sm" variant="outline" onClick={() => { setSearch(""); setTag(ALL_TAGS); }}>Show everyone</Button>}
              />
            )}
          </>
        )}
      </div>

      <AddContactDialog open={adding} onOpenChange={setAdding} onSave={addContact} />
      <ContactSheet contactId={openId} onClose={() => setOpenId(null)} onChanged={refresh} onOpenApplication={showApplication} />
    </div>
  );
}
