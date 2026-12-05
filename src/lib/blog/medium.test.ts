import { describe, expect, it } from "vitest"

import { htmlToBlocks, parseMediumFeed } from "@/lib/blog/medium"
import { blocksSchema } from "@/lib/blog/schema"

describe("htmlToBlocks", () => {
  it("reads text, styles and links", () => {
    const [paragraph] = htmlToBlocks(
      '<p>A <strong>bold <a href="https://example.com">link</a></strong> &amp; more</p>',
    )
    expect(paragraph.content).toEqual([
      { type: "text", text: "A ", styles: {} },
      { type: "text", text: "bold ", styles: { bold: true } },
      {
        type: "link",
        href: "https://example.com",
        content: [{ type: "text", text: "link", styles: { bold: true } }],
      },
      { type: "text", text: " & more", styles: {} },
    ])
  })

  it("reads lists, code and figures", () => {
    const blocks = htmlToBlocks(
      '<ul><li>one</li><li>two</li></ul><pre>a<br>b</pre><figure><img src="https://cdn.example.com/a.png"><figcaption>Cap</figcaption></figure>',
    )
    expect(blocks.map((block) => block.type)).toEqual([
      "bulletListItem",
      "bulletListItem",
      "codeBlock",
      "image",
    ])
    expect(blocks[2].content?.[0]).toMatchObject({ text: "a\nb" })
    expect(blocks[3].props).toEqual({ url: "https://cdn.example.com/a.png", caption: "Cap" })
    expect(blocksSchema.safeParse(blocks).success).toBe(true)
  })

  it("drops scripts, unsafe links and tracking pixels", () => {
    const blocks = htmlToBlocks(
      '<script>alert(1)</script><p><a href="javascript:alert(1)">x</a></p><img src="https://medium.com/_/stat?e=1">',
    )
    expect(blocks).toHaveLength(1)
    expect(blocks[0].content).toEqual([{ type: "text", text: "x", styles: {} }])
  })
})

describe("parseMediumFeed", () => {
  it("reads an article", () => {
    const [article] = parseMediumFeed(`<rss><channel><item>
      <title><![CDATA[Hello]]></title>
      <link>https://medium.com/@club/hello-1?source=rss</link>
      <category><![CDATA[tech]]></category>
      <pubDate>Tue, 12 Apr 2022 10:00:00 GMT</pubDate>
      <content:encoded><![CDATA[<h3>Hello</h3><p>World</p>]]></content:encoded>
    </item></channel></rss>`)
    expect(article).toMatchObject({
      title: "Hello",
      url: "https://medium.com/@club/hello-1",
      tags: ["tech"],
    })
    expect(article.blocks.map((block) => block.type)).toEqual(["paragraph"])
  })
})
