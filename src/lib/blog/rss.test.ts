import { describe, expect, it } from "vitest"

import { blogFeed } from "@/lib/blog/rss"

describe("blogFeed", () => {
  it("escapes the text of articles", () => {
    const feed = blogFeed({ url: "https://example.com", name: "MC", path: "/blogs" }, [
      { title: "<script> & co", slug: "a", blocks: [] },
    ])
    expect(feed).not.toContain("<script>")
    expect(feed).toContain("<link>https://example.com/blogs/a</link>")
  })
})
