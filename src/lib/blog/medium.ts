import { HTMLElement, NodeType, parse, type Node } from "node-html-parser"

import { safeUrl, type Block, type Inline, type TextSpan } from "@/lib/blog/schema"

type Styles = TextSpan["styles"]

const STYLE_TAGS: Record<string, keyof Styles> = {
  STRONG: "bold",
  B: "bold",
  EM: "italic",
  I: "italic",
  U: "underline",
  S: "strike",
  CODE: "code",
}

function spans(node: Node, styles: Styles): TextSpan[] {
  if (node.nodeType === NodeType.TEXT_NODE) {
    return node.text ? [{ type: "text", text: node.text, styles }] : []
  }
  if (!(node instanceof HTMLElement)) return []
  if (node.tagName === "BR") return [{ type: "text", text: "\n", styles }]
  const style = STYLE_TAGS[node.tagName]
  const next = style ? { ...styles, [style]: true } : styles
  return node.childNodes.flatMap((child) => spans(child, next))
}

function inline(node: Node, styles: Styles = {}): Inline[] {
  if (node instanceof HTMLElement && node.tagName === "A") {
    const href = safeUrl(node.getAttribute("href"))
    const content = node.childNodes.flatMap((child) => spans(child, styles))
    if (href) return content.length ? [{ type: "link", href, content }] : []
    return content
  }
  if (node instanceof HTMLElement && node.querySelector("a")) {
    const style = STYLE_TAGS[node.tagName]
    const next = style ? { ...styles, [style]: true } : styles
    return node.childNodes.flatMap((child) => inline(child, next))
  }
  return spans(node, styles)
}

function block(type: Block["type"], node?: HTMLElement, props: Block["props"] = {}): Block {
  const content = node ? node.childNodes.flatMap((child) => inline(child)) : undefined
  return { type, props, ...(content && { content }), children: [] }
}

function image(element: HTMLElement, caption = ""): Block[] {
  const url = safeUrl(element.getAttribute("src"), ["https:"])
  // Medium's invisible tracking pixel.
  if (!url || url.includes("/_/stat")) return []
  return [{ type: "image", props: { url, caption }, children: [] }]
}

function convert(node: Node): Block[] {
  if (!(node instanceof HTMLElement)) {
    const text = node.text.trim()
    return text
      ? [
          {
            type: "paragraph",
            props: {},
            content: [{ type: "text", text, styles: {} }],
            children: [],
          },
        ]
      : []
  }
  switch (node.tagName) {
    case "H1":
    case "H2":
    case "H3":
      return [block("heading", node, { level: 2 })]
    case "H4":
      return [block("heading", node, { level: 3 })]
    case "BLOCKQUOTE":
      return [block("quote", node)]
    case "HR":
      return [{ type: "divider", props: {}, children: [] }]
    case "PRE": {
      for (const line of node.querySelectorAll("br")) line.replaceWith("\n")
      const text = node.text
      return [
        {
          type: "codeBlock",
          props: {},
          content: [{ type: "text", text, styles: {} }],
          children: [],
        },
      ]
    }
    case "UL":
    case "OL":
      return node
        .querySelectorAll("li")
        .map((item) => block(node.tagName === "UL" ? "bulletListItem" : "numberedListItem", item))
    case "FIGURE": {
      const picture = node.querySelector("img")
      const caption = node.querySelector("figcaption")?.text.trim() ?? ""
      return picture ? image(picture, caption) : []
    }
    case "IMG":
      return image(node)
    case "DIV":
    case "SECTION":
      return node.childNodes.flatMap(convert)
    default:
      return node.text.trim() ? [block("paragraph", node)] : []
  }
}

/** An article's HTML (Medium feed or export) as editor blocks. Anything else is dropped. */
export function htmlToBlocks(html: string): Block[] {
  return parse(html, { blockTextElements: { script: false, style: false } }).childNodes.flatMap(
    convert,
  )
}

export type FeedArticle = {
  title: string
  url: string
  publishedAt: Date
  tags: string[]
  blocks: Block[]
}

function field(item: string, tag: string) {
  const values = [...item.matchAll(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "g"))]
  return values.map(([, value]) => {
    const cdata = /^\s*<!\[CDATA\[([\s\S]*)\]\]>\s*$/.exec(value)
    return cdata ? cdata[1] : parse(value).text.trim()
  })
}

/** The articles of a Medium RSS feed, which carries their full text. */
export function parseMediumFeed(xml: string): FeedArticle[] {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].flatMap(([, item]) => {
    const title = field(item, "title")[0]?.trim()
    const link = safeUrl(field(item, "link")[0], ["https:"])
    const publishedAt = new Date(field(item, "pubDate")[0] ?? "")
    const html = field(item, "content:encoded")[0]
    if (!title || !link || !html || Number.isNaN(publishedAt.getTime())) return []
    const url = link.split("?")[0]
    let blocks = htmlToBlocks(html)
    // Medium repeats the title at the top of the article.
    const [first] = blocks
    if (first?.type === "heading" && first.content?.length) {
      const heading = first.content
        .map((part) => (part.type === "text" ? part.text : ""))
        .join("")
        .trim()
      if (heading === title) blocks = blocks.slice(1)
    }
    return [{ title, url, publishedAt, tags: field(item, "category").slice(0, 5), blocks }]
  })
}
