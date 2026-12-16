/** Title block and width shared by the MC Conf pages (form and invitation), like the registrations page. */
export function ConfPage({
  title,
  intro,
  children,
}: {
  title: string
  intro: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="px-4 pt-[calc(var(--menu-top)+var(--menu-size)+2rem)] pb-24 sm:px-6 lg:pb-40">
      <div className="mx-auto flex w-full max-w-200 flex-col items-center gap-12">
        <div className="flex flex-col items-center gap-4 text-center">
          <h1 className="font-heading text-[2rem] leading-10 font-medium tracking-[-0.02em] whitespace-pre-wrap text-foreground uppercase sm:text-5xl sm:leading-tight lg:text-[3.75rem] lg:leading-[4.5rem]">
            {title}
          </h1>
          <p className="max-w-xl text-base leading-6 text-muted-foreground">{intro}</p>
        </div>
        {children}
      </div>
    </div>
  )
}
