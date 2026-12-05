import "server-only"

import { isValidObjectId } from "mongoose"

import { connectToDatabase } from "@/lib/mongodb"
import { PostModel, type PostDocument } from "@/lib/blog/model"
import { excerptOf, slugify, type Block, type PostDetails } from "@/lib/blog/schema"
import type { FeedArticle } from "@/lib/blog/medium"

export type Post = PostDocument & { id: string }

function toPost<T extends { _id: unknown }>({ _id, ...document }: T) {
  return { ...document, id: String(_id) }
}

/** A free address for a title: `title`, then `title-2`, `title-3`... */
async function freeSlug(title: string, ownId?: string) {
  const base = slugify(title)
  let slug = base
  const others = ownId ? { _id: { $ne: ownId } } : {}
  for (let n = 2; await PostModel.exists({ slug, ...others }); n++) slug = `${base}-${n}`
  return slug
}

/** Every article, drafts included, for the admin. */
export async function listPosts() {
  await connectToDatabase()
  const documents = await PostModel.find({}, { blocks: 0 }).sort({ updatedAt: -1 }).lean()
  return documents.map(toPost)
}

export async function listPublished() {
  await connectToDatabase()
  const documents = await PostModel.find({ status: "published" }).sort({ publishedAt: -1 }).lean()
  return documents.map(toPost)
}

export async function findPublished(slug: string) {
  await connectToDatabase()
  const document = await PostModel.findOne({ slug, status: "published" }).lean()
  return document ? toPost(document) : null
}

export async function findPost(id: string) {
  if (!isValidObjectId(id)) return null
  await connectToDatabase()
  const document = await PostModel.findById(id).lean()
  return document ? toPost(document) : null
}

export async function createPost(title: string, authorName: string) {
  await connectToDatabase()
  const document = await PostModel.create({ title, slug: await freeSlug(title), authorName })
  return String(document._id)
}

/**
 * Saves an article and returns its address. Until its first publication the address follows the
 * writer's choice, or the title; afterwards it never changes.
 */
export async function savePost(id: string, details: PostDetails, blocks: Block[]) {
  if (!isValidObjectId(id)) return null
  await connectToDatabase()
  const current = await PostModel.findById(id, { title: 1, slug: 1, slugLocked: 1 }).lean()
  if (!current) return null
  const { slug: wanted, ...fields } = details
  let slug = current.slug
  if (!current.slugLocked) {
    if (wanted && wanted !== current.slug) slug = await freeSlug(wanted, id)
    else if (current.title !== details.title) slug = await freeSlug(details.title, id)
  }
  await PostModel.updateOne(
    { _id: id },
    { ...fields, excerpt: details.excerpt || excerptOf(blocks), blocks, slug },
  )
  return slug
}

/** A new draft with content, such as one written by the AI. */
export async function createDraft(
  draft: { title: string; excerpt: string; tags: string[]; blocks: Block[] },
  authorName: string,
) {
  await connectToDatabase()
  const document = await PostModel.create({
    ...draft,
    slug: await freeSlug(draft.title),
    authorName,
  })
  return String(document._id)
}

export async function setPublished(id: string, published: boolean) {
  if (!isValidObjectId(id)) return
  await connectToDatabase()
  const post = await PostModel.findById(id, { publishedAt: 1 }).lean()
  if (!post) return
  await PostModel.updateOne(
    { _id: id },
    {
      status: published ? "published" : "draft",
      ...(published && { slugLocked: true }),
      ...(published && !post.publishedAt && { publishedAt: new Date() }),
    },
  )
}

export async function deletePost(id: string) {
  if (!isValidObjectId(id)) return
  await connectToDatabase()
  await PostModel.deleteOne({ _id: id })
}

/** Adds the articles not imported yet, as drafts with their original date. Returns how many. */
export async function importArticles(articles: FeedArticle[], authorName: string) {
  await connectToDatabase()
  await PostModel.init()
  let added = 0
  for (const article of articles) {
    if (await PostModel.exists({ sourceUrl: article.url })) continue
    await PostModel.create({
      title: article.title,
      slug: await freeSlug(article.title),
      excerpt: excerptOf(article.blocks),
      authorName,
      coverUrl: article.blocks.find((block) => block.type === "image")?.props.url ?? "",
      tags: article.tags,
      blocks: article.blocks,
      publishedAt: article.publishedAt,
      sourceUrl: article.url,
      // Credited to Medium until an editor clears it: two originals hurt both in search.
      canonicalUrl: article.url,
    })
    added++
  }
  return added
}
