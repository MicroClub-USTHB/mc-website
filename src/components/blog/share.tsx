"use client"

import { useState } from "react"

const LINK =
  "rounded-full border border-border px-4 py-1.5 paragraph-sm font-medium outline-none transition-colors duration-300 hover:bg-accent hover:text-accent-foreground focus-visible:ring-4 focus-visible:ring-ring"

export function Share({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false)
  const target = encodeURIComponent(url)
  const networks = [
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${target}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${target}`],
    ["X", `https://x.com/intent/post?url=${target}&text=${encodeURIComponent(title)}`],
  ]

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="paragraph-sm text-muted-foreground">Share</span>
      {networks.map(([name, href]) => (
        <a key={name} href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
          {name}
        </a>
      ))}
      <button
        type="button"
        className={`${LINK} cursor-pointer`}
        onClick={async () => {
          await navigator.clipboard.writeText(url)
          setCopied(true)
        }}
      >
        <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span>
      </button>
    </div>
  )
}
