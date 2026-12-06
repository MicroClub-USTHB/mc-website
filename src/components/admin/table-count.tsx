/** A table title with its row count beside it, quiet: the count is meta, not a highlight. */
export function TitleWithCount({ title, count }: { title: string; count: number }) {
  return (
    <>
      {title}
      <span className="ms-2 font-normal text-muted-foreground tabular-nums">{count}</span>
    </>
  )
}
