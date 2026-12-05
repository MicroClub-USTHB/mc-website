import "server-only"

import type { Template, TemplateContent, TemplateVersion } from "@templatical/types"
import { isValidObjectId } from "mongoose"

import { connectToDatabase } from "@/lib/mongodb"
import { TemplateModel, TemplateVersionModel } from "@/lib/newsletter/template-model"
import { VERSIONS_KEPT } from "@/lib/newsletter/template-schema"

type Author = { id: string; name: string }

type StoredTemplate = {
  _id: unknown
  name: string
  content: unknown
  createdAt: Date
  updatedAt?: Date | null
}

function toTemplate(document: StoredTemplate): Template {
  return {
    id: String(document._id),
    name: document.name,
    content: document.content as TemplateContent,
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt?.toISOString(),
  }
}

async function recordVersion(templateId: string, content: TemplateContent, author: Author) {
  await TemplateVersionModel.create({
    templateId,
    content,
    createdAt: new Date(),
    authorId: author.id,
    authorName: author.name,
  })
  const outdated = await TemplateVersionModel.find({ templateId }, { _id: 1 })
    .sort({ createdAt: -1 })
    .skip(VERSIONS_KEPT)
    .lean()
  if (outdated.length > 0) {
    await TemplateVersionModel.deleteMany({ _id: { $in: outdated.map(({ _id }) => _id) } })
  }
}

export async function listTemplates() {
  await connectToDatabase()
  const documents = await TemplateModel.find({}, { content: 0 })
    .sort({ updatedAt: -1, createdAt: -1 })
    .lean()
  return documents.map((document) => ({
    id: String(document._id),
    name: document.name,
    changedAt: document.updatedAt ?? document.createdAt,
  }))
}

export async function findTemplate(id: string) {
  if (!isValidObjectId(id)) return null
  await connectToDatabase()
  const document = await TemplateModel.findById(id).lean()
  return document ? toTemplate(document) : null
}

export async function createTemplate(name: string, content: TemplateContent, author: Author) {
  await connectToDatabase()
  const document = await TemplateModel.create({ name, content, createdAt: new Date() })
  await recordVersion(String(document._id), content, author)
  return toTemplate(document.toObject())
}

/** Saves a template; new content is also recorded in its history. */
export async function updateTemplate(
  id: string,
  patch: { name?: string; content?: TemplateContent },
  author: Author,
) {
  if (!isValidObjectId(id)) return null
  await connectToDatabase()
  const document = await TemplateModel.findByIdAndUpdate(
    id,
    { $set: { ...patch, updatedAt: new Date() } },
    { returnDocument: "after" },
  ).lean()
  if (!document) return null
  if (patch.content) await recordVersion(id, patch.content, author)
  return toTemplate(document)
}

export async function listVersions(templateId: string): Promise<TemplateVersion[]> {
  if (!isValidObjectId(templateId)) return []
  await connectToDatabase()
  const documents = await TemplateVersionModel.find({ templateId }, { content: 0 })
    .sort({ createdAt: -1 })
    .lean()
  return documents.map((document) => ({
    id: String(document._id),
    createdAt: document.createdAt.toISOString(),
    author: { id: document.authorId, name: document.authorName },
  }))
}

export async function findVersionContent(templateId: string, versionId: string) {
  if (!isValidObjectId(templateId) || !isValidObjectId(versionId)) return null
  await connectToDatabase()
  const document = await TemplateVersionModel.findOne({ _id: versionId, templateId }).lean()
  return document ? (document.content as TemplateContent) : null
}

/** Deletes a template and its history. */
export async function deleteTemplate(id: string) {
  if (!isValidObjectId(id)) return
  await connectToDatabase()
  await TemplateVersionModel.deleteMany({ templateId: id })
  await TemplateModel.deleteOne({ _id: id })
}
