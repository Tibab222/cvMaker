import { CalendarClock, Coffee, Handshake, MessageSquare, Phone, StickyNote, type LucideIcon } from "lucide-react";
import type { ContactApplicationRole, ContactInteractionKind, ContactSummary } from "@shared/contacts.types";

/** "Recruiter @ Acme", or whichever of the two is known. */
export const roleAtCompany = ({ role, company }: Pick<ContactSummary, "role" | "company">): string =>
  role && company ? `${role} @ ${company}` : role ?? company ?? "";

export const initialsOf = (name: string): string => {
  const words = name.split(/\s+/).filter(Boolean);
  return [words[0], words.length > 1 ? words[words.length - 1] : ""].map((word) => [...(word ?? "")][0] ?? "").join("").toUpperCase();
};

export const FOLLOW_UP_RHYTHMS = [
  { days: 14, label: "Every 2 weeks" },
  { days: 30, label: "Every month" },
  { days: 90, label: "Every 3 months" },
  { days: 180, label: "Every 6 months" },
] as const;

export const rhythmLabel = (days: number): string =>
  FOLLOW_UP_RHYTHMS.find((rhythm) => rhythm.days === days)?.label ?? `Every ${days} days`;

/** "other" is a plain note: it is what you get without choosing anything. */
export const INTERACTION_KINDS: Record<ContactInteractionKind, { label: string; icon: LucideIcon }> = {
  message: { label: "Message", icon: MessageSquare },
  call: { label: "Call", icon: Phone },
  meeting: { label: "Meeting", icon: Coffee },
  interview: { label: "Interview", icon: CalendarClock },
  referral: { label: "Referral", icon: Handshake },
  other: { label: "Note", icon: StickyNote },
};

export const APPLICATION_ROLE_LABELS: Record<ContactApplicationRole, string> = {
  recruiter: "Recruiter",
  hiring_manager: "Hiring manager",
  referrer: "Referrer",
  interviewer: "Interviewer",
  other: "Other",
};
