import "server-only"

/**
 * AI writing help through any OpenAI-compatible chat completions API (`AI_API_URL`, `AI_API_KEY`,
 * `AI_MODEL`, see `.env.example`). Only what staff wrote is sent, never subscriber data. Without a
 * key, development answers with mocks.
 */
function config() {
  const { AI_API_URL: url, AI_API_KEY: key, AI_MODEL: model } = process.env
  return url && key && model ? { url, key, model } : null
}

export function aiMode(): "live" | "mock" | "off" {
  if (config()) return "live"
  return process.env.NODE_ENV === "development" ? "mock" : "off"
}

export async function complete(system: string, user: string) {
  const settings = config()
  if (!settings) throw new Error("AI is not configured")
  const response = await fetch(`${settings.url.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: { authorization: `Bearer ${settings.key}`, "content-type": "application/json" },
    body: JSON.stringify({
      model: settings.model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
    signal: AbortSignal.timeout(45_000),
  })
  if (!response.ok) throw new Error(`AI request failed with status ${response.status}`)
  const body = (await response.json()) as { choices?: { message?: { content?: string } }[] }
  const answer = body.choices?.[0]?.message?.content?.trim()
  if (!answer) throw new Error("AI returned no text")
  return answer
}
