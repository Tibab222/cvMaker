/** @param max how many to show before "+2"; all of them by default */
export default function TagList({ tags, max = tags.length }: { tags: string[]; max?: number }) {
  const hidden = tags.slice(max);
  return (
    <div className="flex flex-wrap gap-1">
      {tags.slice(0, max).map((tag) => (
        <span key={tag} className="max-w-32 truncate rounded-md bg-muted px-1.5 py-0.5 text-[11px] text-foreground/80" title={tag}>{tag}</span>
      ))}
      {hidden.length > 0 && <span className="px-1 py-0.5 text-[11px] text-muted-foreground" title={hidden.join(", ")}>+{hidden.length}</span>}
    </div>
  );
}
