/** Shown while an admin page's data loads. */
export default function AdminLoading() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="mx-auto flex w-full max-w-site animate-pulse flex-col gap-4 px-4 py-12 motion-reduce:animate-none sm:px-8"
    >
      <div className="h-10 w-64 rounded-lg bg-muted" />
      <div className="h-24 rounded-lg bg-muted" />
      <div className="h-64 rounded-lg bg-muted" />
    </div>
  )
}
