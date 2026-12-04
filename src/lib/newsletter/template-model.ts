import "server-only"

import mongoose, { Schema, type InferSchemaType } from "mongoose"

const templateDocument = new Schema(
  {
    name: { type: String, required: true },
    /** The editor's JSON, kept as is (`minimize: false` keeps its empty objects). */
    content: { type: Schema.Types.Mixed, required: true },
    createdAt: { type: Date, required: true },
    /** Set by the first save only: the editor labels a never saved template "Created". */
    updatedAt: { type: Date },
  },
  { minimize: false, collection: "newsletter_templates" },
)

const versionDocument = new Schema(
  {
    templateId: { type: Schema.Types.ObjectId, required: true, index: true },
    content: { type: Schema.Types.Mixed, required: true },
    createdAt: { type: Date, required: true },
    authorId: { type: String, required: true },
    authorName: { type: String, required: true },
  },
  { minimize: false, collection: "newsletter_template_versions" },
)

type TemplateDocument = InferSchemaType<typeof templateDocument>
type VersionDocument = InferSchemaType<typeof versionDocument>

export const TemplateModel =
  (mongoose.models.NewsletterTemplate as mongoose.Model<TemplateDocument> | undefined) ??
  mongoose.model<TemplateDocument>("NewsletterTemplate", templateDocument)

export const TemplateVersionModel =
  (mongoose.models.NewsletterTemplateVersion as mongoose.Model<VersionDocument> | undefined) ??
  mongoose.model<VersionDocument>("NewsletterTemplateVersion", versionDocument)
