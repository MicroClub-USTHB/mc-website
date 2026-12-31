import { afterEach, describe, expect, it, vi } from "vitest"

import { sendHrEmail } from "@/lib/email"
import { sendDecisionTest, sendDecisionWave } from "@/lib/registrations/decision-email"
import { RegistrationModel } from "@/lib/registrations/model"

vi.mock("server-only", () => ({}))
vi.mock("@/lib/email", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/email")>()),
  sendHrEmail: vi.fn(),
}))
vi.mock("@/lib/registrations/model", () => ({ RegistrationModel: { updateOne: vi.fn() } }))
vi.mock("@/lib/mongodb", () => {
  const find = () => ({
    project: () => ({ toArray: async () => [{ name: "Sara", email: "sara@microclub.info" }] }),
  })
  return {
    connectToDatabase: vi.fn(),
    getMongoClient: () => ({ db: () => ({ collection: () => ({ find }) }) }),
  }
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.clearAllMocks()
})

describe("members' server invite", () => {
  it("sends the link set in the environment", async () => {
    vi.stubEnv("DISCORD_MEMBERS_INVITE_URL", "https://discord.gg/example")
    await sendDecisionTest("accepted")
    const [message] = vi.mocked(sendHrEmail).mock.calls[0]
    expect(message.html).toContain('href="https://discord.gg/example"')
    expect(message.text).toContain("Join the server: https://discord.gg/example")
  })

  it.each([
    ["test", sendDecisionTest],
    ["wave", sendDecisionWave],
  ])("sends and marks nothing on a %s without the link", async (_, send) => {
    vi.stubEnv("DISCORD_MEMBERS_INVITE_URL", "")
    await expect(send("accepted", { id: "1", name: "Sara" })).rejects.toThrow(
      "DISCORD_MEMBERS_INVITE_URL",
    )
    expect(sendHrEmail).not.toHaveBeenCalled()
    expect(RegistrationModel.updateOne).not.toHaveBeenCalled()
  })
})
