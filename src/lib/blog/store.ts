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
async function freeSlug(title: string) {
  const base = slugify(title)
  let slug = base
  for (let n = 2; await PostModel.exists({ slug }); n++) slug = `${base}-${n}`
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

/** The address of an article never changes once it has been published. */
export async function savePost(id: string, details: PostDetails, blocks: Block[]) {
  if (!isValidObjectId(id)) return null
  await connectToDatabase()
  const current = await PostModel.findById(id, { title: 1, publishedAt: 1, slug: 1 }).lean()
  if (!current) return null
  const slug =
    !current.publishedAt && current.title !== details.title
      ? await freeSlug(details.title)
      : current.slug
  await PostModel.updateOne(
    { _id: id },
    { ...details, excerpt: details.excerpt || excerptOf(blocks), blocks, slug },
  )
  return slug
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
    })
    added++
  }
  return added
}
