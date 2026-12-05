"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { adminRoutes, blogPostRoute } from "@/config/admin"
import { requireStaff } from "@/lib/auth/session"
import { fetchMediumArticles } from "@/lib/blog/medium-feed"
import { blocksSchema, postDetailsSchema } from "@/lib/blog/schema"
import { createPost, deletePost, importArticles, savePost, setPublished } from "@/lib/blog/store"

async function requireBlog() {
  const { user } = await requireStaff({ permissions: { blog: ["manage"] } })
  return user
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
  await requireBlog()
  const parsed = postDetailsSchema.safeParse(details)
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  const content = blocksSchema.safeParse(blocks)
  if (!content.success) return { error: "The article holds something that cannot be saved." }
  try {
    if (!(await savePost(id, parsed.data, content.data))) {
      return { error: "This article no longer exists." }
    }
  } catch (error) {
    console.error("Blog: saving failed", error)
    return { error: "The article could not be saved. Try again." }
  }
  revalidatePath(adminRoutes.blog)
  return {}
}

export async function publishPost(id: string, published: boolean) {
  await requireBlog()
  await setPublished(id, published === true)
  revalidatePath(adminRoutes.blog)
  revalidatePath(blogPostRoute(id))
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
