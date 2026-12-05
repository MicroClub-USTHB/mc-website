/** Codes saying the mailbox does not exist or is closed, as opposed to a passing problem. */
const DEAD = new Set(["5.1.1", "5.1.2", "5.1.6", "5.1.10", "5.2.1"])

/**
 * The addresses a delivery report (RFC 3464) gives up on for good. Reads the report's
 * `Final-Recipient`, `Action` and `Status` fields; any other email gives nothing.
 */
export function deadAddresses(raw: string) {
  const text = raw.replace(/\r\n/g, "\n")
  if (!/message\/delivery-status/i.test(text)) return []
  // One paragraph of fields per recipient.
  const dead = text.split(/\n{2,}/).flatMap((paragraph) => {
    const field = (name: string) =>
      new RegExp(`^${name}:[ \\t]*(.+)$`, "im").exec(paragraph)?.[1].trim()
    const address = field("Final-Recipient")?.split(";").pop()?.trim().toLowerCase()
    const status = field("Status")?.split(" ")[0]
    const failed = field("Action")?.toLowerCase() === "failed"
    return address && failed && status && DEAD.has(status) ? [address] : []
  })
  return [...new Set(dead)]
}
