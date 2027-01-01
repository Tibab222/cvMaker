import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/api";
import type { ContactDetails, ContactResult, ContactSuggestedApplication } from "@shared/contacts.types";
import { errorMessage } from "../opportunities/useDiscovery";

async function fetchContact(id: string): Promise<{ contact: ContactDetails; suggested: ContactSuggestedApplication[] }> {
  const [details, suggested] = await Promise.all([api.contacts.get(id), api.contacts.suggestedApplications(id)]);
  if (!details.ok) throw new Error(details.error);
  return { contact: details.value, suggested };
}

/**
 * One contact with its history and applications; null while it loads.
 * `change` runs an edit, then reloads the contact. It shows the reason of a failure and tells whether it worked.
 */
export function useContact(id: string, { onChanged, onMissing }: { onChanged: () => void; onMissing: () => void }) {
  const [loaded, setLoaded] = useState<Awaited<ReturnType<typeof fetchContact>> | null>(null);

  useEffect(() => {
    fetchContact(id).then(setLoaded).catch((error) => {
      toast.error(errorMessage(error));
      onMissing();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when another contact is opened
  }, [id]);

  const change = async (run: () => Promise<ContactResult<unknown> | boolean>): Promise<boolean> => {
    try {
      const result = await run();
      if (typeof result === "object" && !result.ok) throw new Error(result.error);
      setLoaded(await fetchContact(id));
      onChanged();
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    }
  };

  return { contact: loaded?.contact ?? null, suggested: loaded?.suggested ?? [], change };
}
