import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/api";
import { useProfileStore } from "@/store/profile";
import type { ContactInput, ContactSummary } from "@shared/contacts.types";
import { errorMessage } from "../opportunities/useDiscovery";

/** The contacts of the open profile; null while they load. */
export function useContacts() {
  const [contacts, setContacts] = useState<ContactSummary[] | null>(null);
  const profileId = useProfileStore((state) => state.id);

  const refresh = useCallback(() => {
    api.contacts.list().then(setContacts).catch((error) => {
      toast.error(`Could not load your contacts: ${errorMessage(error)}`);
      setContacts((current) => current ?? []);
    });
  }, []);

  useEffect(refresh, [profileId, refresh]);

  const addContact = useCallback(async (input: ContactInput) => {
    const result = await api.contacts.create(input);
    if (result.ok) setContacts((current) => [...(current ?? []), result.value]);
    return result;
  }, []);

  return { contacts, addContact, refresh };
}
