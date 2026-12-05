import "server-only"

import mongoose, { Schema } from "mongoose"

import type { Block } from "@/lib/blog/schema"

export type PostDocument = {
  title: string
  slug: string
  excerpt: string
  authorName: string
  coverUrl: string
  tags: string[]
  blocks: Block[]
  status: "draft" | "published"
  publishedAt?: Date
  /** The Medium article it was imported from. */
  sourceUrl?: string
  seoTitle: string
  seoDescription: string
  keywords: string[]
  /** Where the article was first published, when not here. */
  canonicalUrl: string
  noindex: boolean
  /** Set on the first publication: the address never changes after it. */
  slugLocked: boolean
  createdAt: Date
  updatedAt: Date
}

const postDocument = new Schema<PostDocument>(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    excerpt: { type: String, default: "" },
    authorName: { type: String, default: "" },
    coverUrl: { type: String, default: "" },
    tags: { type: [String], default: [] },
    blocks: { type: Schema.Types.Mixed, default: [] },
    status: { type: String, enum: ["draft", "published"], default: "draft" },
    publishedAt: { type: Date },
    sourceUrl: { type: String, unique: true, sparse: true },
    seoTitle: { type: String, default: "" },
    seoDescription: { type: String, default: "" },
    keywords: { type: [String], default: [] },
    canonicalUrl: { type: String, default: "" },
    noindex: { type: Boolean, default: false },
    slugLocked: { type: Boolean, default: false },
  },
  { collection: "blog_posts", timestamps: true, minimize: false },
)
postDocument.index({ status: 1, publishedAt: -1 })

export const PostModel =
  (mongoose.models.BlogPost as mongoose.Model<PostDocument> | undefined) ??
  mongoose.model<PostDocument>("BlogPost", postDocument)
