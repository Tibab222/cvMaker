import { Link2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CONTACT_APPLICATION_ROLES, type ContactApplicationRole, type ContactLinkedApplication, type ContactSuggestedApplication } from "@shared/contacts.types";
import { STATUS_META } from "../dashboard/mapApplicationToJabCard";
import StatusPill from "../dashboard/StatusPill";
import { APPLICATION_ROLE_LABELS } from "./contacts.shared";

interface Props {
  linked: ContactLinkedApplication[];
  /** At the same company, not linked yet. */
  suggested: ContactSuggestedApplication[];
  onOpen: (applicationId: string) => void;
  onLink: (applicationId: string, role: ContactApplicationRole) => void;
  onUnlink: (applicationId: string) => void;
}

function ApplicationName({ application, onOpen }: { application: ContactSuggestedApplication; onOpen: Props["onOpen"] }) {
  const { label, tone } = STATUS_META[application.status];
  return (
    <button type="button" onClick={() => onOpen(application.id)} className="group/name flex min-w-0 flex-1 items-center gap-2 text-left">
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-foreground group-hover/name:underline" title={application.job_title}>{application.job_title}</span>
        <span className="block truncate text-xs text-muted-foreground">{application.company_name}</span>
      </span>
      <StatusPill label={label} tone={tone} className="shrink-0" />
    </button>
  );
}

export default function ContactApplications({ linked, suggested, onOpen, onLink, onUnlink }: Props) {
  return (
    <ul className="space-y-1.5">
      {linked.map((application) => (
        <li key={application.id} className="flex items-center gap-2 rounded-lg border border-border/70 bg-surface-elevated py-1.5 pl-3 pr-1.5">
          <ApplicationName application={application} onOpen={onOpen} />
          <Select value={application.link_role} onValueChange={(role) => onLink(application.id, role as ContactApplicationRole)}>
            <SelectTrigger size="sm" aria-label={`Role for ${application.job_title}`} className="h-7 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {CONTACT_APPLICATION_ROLES.map((role) => <SelectItem key={role} value={role}>{APPLICATION_ROLE_LABELS[role]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="ghost" size="icon-sm" aria-label={`Unlink ${application.job_title}`} title="Unlink" onClick={() => onUnlink(application.id)}>
            <X className="size-3.5" />
          </Button>
        </li>
      ))}
      {suggested.map((application) => (
        <li key={application.id} className="flex items-center gap-2 rounded-lg border border-dashed border-border py-1.5 pl-3 pr-1.5">
          <ApplicationName application={application} onOpen={onOpen} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" aria-label={`Link ${application.job_title}`}><Link2 className="size-3.5" /> Link as…</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {CONTACT_APPLICATION_ROLES.map((role) => (
                <DropdownMenuItem key={role} onSelect={() => onLink(application.id, role)}>{APPLICATION_ROLE_LABELS[role]}</DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </li>
      ))}
    </ul>
  );
}
