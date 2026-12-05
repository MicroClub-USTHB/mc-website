import "server-only"

import { isValidObjectId } from "mongoose"

import { isMediumImage } from "@/lib/media/rules"
import { connectToDatabase } from "@/lib/mongodb"
import { PostModel, VersionModel, type PostDocument } from "@/lib/blog/model"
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

export const POSTS_PER_PAGE = 9

export async function listPublishedPage(tag: string, page: number) {
  await connectToDatabase()
  const where = { status: "published" as const, ...(tag && { tags: tag }) }
  const [documents, total, tags] = await Promise.all([
    PostModel.find(where)
      .sort({ publishedAt: -1 })
      .skip((page - 1) * POSTS_PER_PAGE)
      .limit(POSTS_PER_PAGE)
      .lean(),
    PostModel.countDocuments(where),
    PostModel.distinct("tags", { status: "published" }),
  ])
  return {
    posts: documents.map(toPost),
    pages: Math.max(1, Math.ceil(total / POSTS_PER_PAGE)),
    tags: (tags as string[]).sort(),
  }
}

export async function listLatest(limit: number) {
  await connectToDatabase()
  const documents = await PostModel.find({ status: "published" })
    .sort({ publishedAt: -1 })
    .limit(limit)
    .lean()
  return documents.map(toPost)
}

/** Articles sharing tags with this one first, then the latest. */
export async function listRelated(post: { id: string; tags: string[] }, limit = 3) {
  await connectToDatabase()
  const others = { status: "published" as const, _id: { $ne: post.id } }
  const shared = await PostModel.find({ ...others, tags: { $in: post.tags } })
    .sort({ publishedAt: -1 })
    .limit(limit)
    .lean()
  const rest = await PostModel.find({
    ...others,
    _id: { $nin: [post.id, ...shared.map(({ _id }) => _id)] },
  })
    .sort({ publishedAt: -1 })
    .limit(limit - shared.length || 1)
    .lean()
  return [...shared, ...rest].slice(0, limit).map(toPost)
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

/** Saved states kept per article. */
const VERSIONS_KEPT = 50
const MERGE_MS = 5 * 60 * 1000

async function recordVersion(
  postId: string,
  details: PostDetails,
  blocks: Block[],
  authorName: string,
) {
  const now = new Date()
  // Saves close together (autosave) make one entry, so the history is not flooded.
  const latest = await VersionModel.findOne({ postId }, { authorName: 1, createdAt: 1 })
    .sort({ createdAt: -1 })
    .lean()
  if (latest?.authorName === authorName && now.getTime() - latest.createdAt.getTime() < MERGE_MS) {
    await VersionModel.updateOne({ _id: latest._id }, { details, blocks })
    return
  }
  await VersionModel.create({ postId, details, blocks, authorName, createdAt: now })
  const outdated = await VersionModel.find({ postId }, { _id: 1 })
    .sort({ createdAt: -1 })
    .skip(VERSIONS_KEPT)
    .lean()
  if (outdated.length > 0) {
    await VersionModel.deleteMany({ _id: { $in: outdated.map(({ _id }) => _id) } })
  }
}

/** What readers get from a saved state. */
async function liveFields(id: string, details: PostDetails, blocks: Block[]) {
  const current = await PostModel.findById(id, { title: 1, slug: 1, slugLocked: 1 }).lean()
  if (!current) return null
  const { slug: wanted, ...fields } = details
  let slug = current.slug
  // Until its first publication the address follows the writer or the title; never afterwards.
  if (!current.slugLocked) {
    if (wanted && wanted !== current.slug) slug = await freeSlug(wanted, id)
    else if (current.title !== details.title) slug = await freeSlug(details.title, id)
  }
  return { ...fields, excerpt: details.excerpt || excerptOf(blocks), blocks, slug }
}

/**
 * Saves an article. A published one keeps showing its published state: the changes wait in
 * `pending` until `publishPost`. Every save is recorded in the history.
 */
export async function savePost(
  id: string,
  details: PostDetails,
  blocks: Block[],
  authorName: string,
) {
  if (!isValidObjectId(id)) return null
  await connectToDatabase()
  const current = await PostModel.findById(id, { status: 1 }).lean()
  if (!current) return null
  if (current.status === "published") {
    await PostModel.updateOne({ _id: id }, { pending: { details, blocks } })
  } else {
    const fields = await liveFields(id, details, blocks)
    if (!fields) return null
    await PostModel.updateOne({ _id: id }, { ...fields, $unset: { pending: 1 } })
  }
  await recordVersion(id, details, blocks, authorName)
  return true
}

/** Puts the saved state in front of readers. */
export async function publishPost(id: string) {
  if (!isValidObjectId(id)) return
  await connectToDatabase()
  const post = await PostModel.findById(id, { pending: 1, publishedAt: 1 }).lean()
  if (!post) return
  const fields = post.pending
    ? await liveFields(id, post.pending.details, post.pending.blocks)
    : null
  await PostModel.updateOne(
    { _id: id },
    {
      ...fields,
      status: "published",
      slugLocked: true,
      ...(!post.publishedAt && { publishedAt: new Date() }),
      $unset: { pending: 1 },
    },
  )
}

/** Hides the article. Waiting changes become the draft. */
export async function unpublishPost(id: string) {
  if (!isValidObjectId(id)) return
  await connectToDatabase()
  const post = await PostModel.findById(id, { pending: 1 }).lean()
  if (!post) return
  const fields = post.pending
    ? await liveFields(id, post.pending.details, post.pending.blocks)
    : null
  await PostModel.updateOne({ _id: id }, { ...fields, status: "draft", $unset: { pending: 1 } })
}

export async function discardPending(id: string) {
  if (!isValidObjectId(id)) return
  await connectToDatabase()
  await PostModel.updateOne({ _id: id }, { $unset: { pending: 1 } })
}

export async function listVersions(postId: string) {
  if (!isValidObjectId(postId)) return []
  await connectToDatabase()
  const versions = await VersionModel.find({ postId }, { authorName: 1, createdAt: 1 })
    .sort({ createdAt: -1 })
    .lean()
  return versions.map((version) => ({
    id: String(version._id),
    authorName: version.authorName,
    createdAt: version.createdAt,
  }))
}

/** Brings an old version back as the saved state. Readers see it once published. */
export async function restoreVersion(postId: string, versionId: string, authorName: string) {
  if (!isValidObjectId(postId) || !isValidObjectId(versionId)) return null
  await connectToDatabase()
  const version = await VersionModel.findOne({ _id: versionId, postId }).lean()
  return version ? savePost(postId, version.details, version.blocks, authorName) : null
}

/** The article as the writer last saved it, waiting changes included. */
export function asSaved(post: Post): Post {
  if (!post.pending) return post
  const { details, blocks } = post.pending
  const { slug, ...fields } = details
  return { ...post, ...fields, slug: post.slugLocked ? post.slug : slug || post.slug, blocks }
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

export async function deletePost(id: string) {
  if (!isValidObjectId(id)) return
  await connectToDatabase()
  await VersionModel.deleteMany({ postId: id })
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

/** Pictures copied per run: Cloudinary fetches them one at a time. */
const COPIES_PER_RUN = 40

/**
 * Moves Medium pictures to our storage, in articles and their waiting changes. Returns how many
 * were copied and how many are left for another run.
 */
export async function copyMediumImages(copy: (url: string) => Promise<string>) {
  await connectToDatabase()
  const copies = new Map<string, string>()
  let left = 0
  let failed = 0

  async function move(url: string) {
    if (!isMediumImage(url)) return url
    const done = copies.get(url)
    if (done) return done
    if (copies.size + failed >= COPIES_PER_RUN) {
      left++
      return url
    }
    try {
      const next = await copy(url)
      copies.set(url, next)
      return next
    } catch (error) {
      console.error("Blog: copying a picture failed", url, error)
      failed++
      return url
    }
  }

  async function moveBlocks(blocks: Block[]) {
    for (const block of blocks) {
      if (block.type === "image" && block.props.url) block.props.url = await move(block.props.url)
      await moveBlocks(block.children ?? [])
    }
  }

  for (const post of await PostModel.find().lean()) {
    await moveBlocks(post.blocks)
    const coverUrl = await move(post.coverUrl ?? "")
    if (post.pending) {
      await moveBlocks(post.pending.blocks)
      post.pending.details.coverUrl = await move(post.pending.details.coverUrl ?? "")
    }
    await PostModel.updateOne(
      { _id: post._id },
      { blocks: post.blocks, coverUrl, ...(post.pending && { pending: post.pending }) },
      { timestamps: false },
    )
  }
  return { copied: copies.size, failed, left }
}

export async function findVersion(postId: string, versionId: string) {
  if (!isValidObjectId(postId) || !isValidObjectId(versionId)) return null
  await connectToDatabase()
  return VersionModel.findOne({ _id: versionId, postId }).lean()
}
