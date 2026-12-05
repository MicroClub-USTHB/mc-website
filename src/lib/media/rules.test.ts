import { describe, expect, it } from "vitest"

import { IMAGE_MAX_BYTES, imageProblem, isMediumImage, sizedImageUrl } from "@/lib/media/rules"

describe("imageProblem", () => {
  it("accepts a small picture only", () => {
    expect(imageProblem({ type: "image/png", size: 10 })).toBeNull()
    expect(imageProblem({ type: "image/svg+xml", size: 10 })).toBeTruthy()
    expect(imageProblem({ type: "image/png", size: IMAGE_MAX_BYTES + 1 })).toBeTruthy()
  })
})

describe("urls", () => {
  it("limits the width of uploads", () => {
    expect(sizedImageUrl("https://res.cloudinary.com/x/image/upload/v1/a.png")).toContain(
      "/upload/c_limit,w_1600,q_auto/v1/a.png",
    )
  })

  it("recognises Medium pictures", () => {
    expect(isMediumImage("https://cdn-images-1.medium.com/max/1024/a.jpeg")).toBe(true)
    expect(isMediumImage("https://medium.com.evil.example/a.jpeg")).toBe(false)
  })
})
