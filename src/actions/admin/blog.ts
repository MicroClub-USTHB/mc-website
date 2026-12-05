"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { adminRoutes, blogPostRoute } from "@/config/admin"
import { aiMode } from "@/lib/ai"
import { requireStaff } from "@/lib/auth/session"
import { PARAGRAPH_TASKS, rewriteParagraph, writeArticle, writeSeo } from "@/lib/blog/ai"
import { draftBlocks } from "@/lib/blog/ai-answer"
import { fetchMediumArticles } from "@/lib/blog/medium-feed"
import { blocksSchema, plainText, postDetailsSchema } from "@/lib/blog/schema"
import {
  copyMediumImages,
  createDraft,
  createPost,
  deletePost,
  discardPending,
  importArticles,
  publishPost,
  restoreVersion,
  savePost,
  unpublishPost,
} from "@/lib/blog/store"
import { copyImage } from "@/lib/media/cloudinary-images"
import { isRateLimited } from "@/lib/rate-limit"

async function requireBlog() {
  const { user } = await requireStaff({ permissions: { blog: ["manage"] } })
  return user
}

const SLOW_DOWN = "Too many requests. Try again in a few minutes."
const PROMPT_LIMIT = 1000

/** AI calls cost quota: a limit per staff member. */
function tooMany(userId: string) {
  return isRateLimited(`blog-ai:${userId}`, 20, 10 * 60 * 1000)
}

export async function generateArticle(
  _previous: { error?: string; prompt?: string },
  formData: FormData,
): Promise<{ error?: string; prompt?: string }> {
  const user = await requireBlog()
  const prompt = String(formData.get("prompt") ?? "")
    .trim()
    .slice(0, PROMPT_LIMIT)
  if (!prompt) return { error: "Describe the article first." }
  if (aiMode() === "off") return { error: "AI is not configured.", prompt }
  if (await tooMany(user.id)) return { error: SLOW_DOWN, prompt }
  let id: string
  try {
    const draft = await writeArticle(prompt)
    id = await createDraft({ ...draft, blocks: draftBlocks(draft) }, user.name)
  } catch (error) {
    console.error("Blog: AI draft failed", error)
    return { error: "The AI could not write a draft. Try again.", prompt }
  }
  redirect(blogPostRoute(id))
}

/** SEO values for the article as it is in the editor. Nothing is saved. */
export async function generateSeo(title: string, blocks: unknown) {
  const user = await requireBlog()
  const content = blocksSchema.safeParse(blocks)
  if (!content.success || !plainText(content.data)) return { error: "Write the article first." }
  if (aiMode() === "off") return { error: "AI is not configured." }
  if (await tooMany(user.id)) return { error: SLOW_DOWN }
  try {
    return { seo: await writeSeo(String(title).slice(0, 200), plainText(content.data)) }
  } catch (error) {
    console.error("Blog: AI SEO failed", error)
    return { error: "The AI could not answer. Try again." }
  }
}

export async function newPost() {
  const user = await requireBlog()
  const id = await createPost("Untitled article", user.name)
  redirect(blogPostRoute(id))
}

export async function updatePost(
  id: string,
  details: unknown,
  blocks: unknown,
): Promise<{ error?: string }> {
  const user = await requireBlog()
  const parsed = postDetailsSchema.safeParse(details)
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  const content = blocksSchema.safeParse(blocks)
  if (!content.success) return { error: "The article holds something that cannot be saved." }
  try {
    if (!(await savePost(id, parsed.data, content.data, user.name))) {
      return { error: "This article no longer exists." }
    }
  } catch (error) {
    console.error("Blog: saving failed", error)
    return { error: "The article could not be saved. Try again." }
  }
  revalidatePath(adminRoutes.blog)
  revalidatePath(blogPostRoute(id))
  return {}
}

function refresh(id: string) {
  revalidatePath(adminRoutes.blog)
  revalidatePath(blogPostRoute(id))
}

export async function changePublication(id: string, change: "publish" | "unpublish" | "discard") {
  await requireBlog()
  if (change === "publish") await publishPost(id)
  else if (change === "unpublish") await unpublishPost(id)
  else if (change === "discard") await discardPending(id)
  refresh(id)
}

export async function restorePostVersion(id: string, versionId: string) {
  const user = await requireBlog()
  await restoreVersion(id, versionId, user.name)
  refresh(id)
}

export async function removePost(id: string) {
  await requireBlog()
  await deletePost(id)
  revalidatePath(adminRoutes.blog)
  redirect(adminRoutes.blog)
}

export async function importFromMedium(): Promise<{ message?: string; error?: string }> {
  await requireBlog()
  try {
    const articles = await fetchMediumArticles()
    const added = await importArticles(articles, "Micro Club")
    revalidatePath(adminRoutes.blog)
    return {
      message: `${added} new drafts from ${articles.length} Medium articles. Review them, then publish.`,
    }
  } catch (error) {
    console.error("Blog: Medium import failed", error)
    return { error: "Medium could not be read. Try again later." }
  }
}

export async function copyPictures(): Promise<{ message?: string; error?: string }> {
  await requireBlog()
  try {
    const { copied, failed, left } = await copyMediumImages(copyImage)
    revalidatePath(adminRoutes.blog)
    return {
      message: `${copied} pictures copied, ${failed} failed${left ? ", run it again for the rest" : ""}.`,
    }
  } catch (error) {
    console.error("Blog: copying pictures failed", error)
    return { error: "The pictures could not be copied." }
  }
}

export async function rewriteBlogParagraph(text: string, task: string) {
  const user = await requireBlog()
  const input = String(text).trim()
  if (!input || input.length > 4000 || !Object.hasOwn(PARAGRAPH_TASKS, task)) {
    return { error: "Place the cursor in a paragraph first." }
  }
  if (aiMode() === "off") return { error: "AI is not configured." }
  if (await tooMany(user.id)) return { error: SLOW_DOWN }
  try {
    return { text: await rewriteParagraph(input, task as keyof typeof PARAGRAPH_TASKS) }
  } catch (error) {
    console.error("Blog: AI rewrite failed", error)
    return { error: "The AI could not answer. Try again." }
  }
}
