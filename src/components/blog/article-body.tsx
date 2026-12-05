import { Fragment } from "react"

import { inlineText, safeUrl, type Block, type Inline, type TextSpan } from "@/lib/blog/schema"
import { cn } from "@/lib/utils"

const LINK = "font-medium text-primary underline underline-offset-3"

function Span({ text, styles }: TextSpan) {
  let node: React.ReactNode = text
  if (styles.code)
    node = <code className="rounded bg-muted px-1.5 py-0.5 text-[0.9em]">{node}</code>
  if (styles.bold) node = <strong>{node}</strong>
  if (styles.italic) node = <em>{node}</em>
  if (styles.underline) node = <u>{node}</u>
  if (styles.strike) node = <s>{node}</s>
  return node
}

function Text({ content = [] }: { content?: Inline[] }) {
  return content.map((part, i) => {
    if (part.type === "text") return <Span key={i} {...part} />
    const children = part.content.map((span, j) => <Span key={j} {...span} />)
    const href = safeUrl(part.href)
    return href ? (
      <a key={i} href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
        {children}
      </a>
    ) : (
      <Fragment key={i}>{children}</Fragment>
    )
  })
}

function BlockView({ block }: { block: Block }) {
  const text = <Text content={block.content} />
  switch (block.type) {
    case "heading":
      return (block.props.level ?? 2) <= 2 ? (
        <h2 className="mt-6 header-sm font-heading font-semibold text-primary">{text}</h2>
      ) : (
        <h3 className="mt-4 font-heading paragraph-lg font-semibold">{text}</h3>
      )
    case "quote":
      return (
        <blockquote className="border-l-4 border-primary pl-5 paragraph-lg text-muted-foreground italic">
          {text}
        </blockquote>
      )
    case "codeBlock":
      return (
        <pre
          translate="no"
          data-lenis-prevent
          className="overflow-x-auto rounded-lg bg-muted p-4 paragraph-sm"
        >
          <code>{inlineText(block.content)}</code>
        </pre>
      )
    case "image": {
      const url = safeUrl(block.props.url, ["https:"])
      if (!url) return null
      const caption = block.props.caption
      return (
        <figure className="my-2 flex flex-col items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- any address the editor gives */}
          <img src={url} alt={caption ?? ""} loading="lazy" className="max-w-full rounded-lg" />
          {caption && (
            <figcaption className="paragraph-sm text-muted-foreground">{caption}</figcaption>
          )}
        </figure>
      )
    }
    case "divider":
      return <hr className="my-4 border-border" />
    default:
      return block.content?.length ? <p className="whitespace-pre-line">{text}</p> : null
  }
}

const LISTS = { bulletListItem: "ul", numberedListItem: "ol" } as const

/** The blocks of an article, with consecutive list items gathered into one list. */
export function ArticleBody({ blocks, className }: { blocks: Block[]; className?: string }) {
  const groups: Block[][] = []
  for (const block of blocks) {
    const previous = groups.at(-1)
    if (block.type in LISTS && previous?.[0].type === block.type) previous.push(block)
    else groups.push([block])
  }

  return (
    <div className={cn("flex flex-col gap-5 paragraph-lg wrap-break-word", className)}>
      {groups.map((group, i) => {
        const [first] = group
        const children = (block: Block) =>
          block.children.length > 0 && <ArticleBody blocks={block.children} className="mt-3 pl-4" />
        if (first.type === "bulletListItem" || first.type === "numberedListItem") {
          const List = LISTS[first.type]
          return (
            <List
              key={i}
              className={cn("space-y-2 pl-6", List === "ul" ? "list-disc" : "list-decimal")}
            >
              {group.map((item, j) => (
                <li key={j}>
                  <Text content={item.content} />
                  {children(item)}
                </li>
              ))}
            </List>
          )
        }
        return (
          <Fragment key={i}>
            <BlockView block={first} />
            {children(first)}
          </Fragment>
        )
      })}
    </div>
  )
}
