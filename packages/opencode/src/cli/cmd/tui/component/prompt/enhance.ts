import type { OpencodeClient } from "@opencode-ai/sdk/v2/client"

export async function enhancePrompt(
  originalPrompt: string,
  model: { providerID: string; modelID: string },
  client: OpencodeClient,
): Promise<string> {
  const tempSessionID = `enhance-${Date.now()}`
  const result = await client.session.prompt({
    sessionID: tempSessionID,
    model,
    agent: "default",
    parts: [
      {
        id: "enhance-instruction",
        type: "text",
        text: `You are a prompt enhancement assistant. Your task is to improve the user's prompt to make it more effective, clear, and specific. Provide only the enhanced prompt without any explanations, prefixes, or additional commentary.\n\nOriginal prompt: ${originalPrompt}\n\nEnhanced prompt:`,
      },
    ],
  })

  if (result.error) {
    const errorMessage =
      typeof result.error === "object" && result.error && "message" in result.error
        ? String((result.error as { message: string }).message)
        : "Unknown error"
    throw new Error(errorMessage)
  }
  if (!result.data) throw new Error("No response from model")

  return result.data.parts
    .filter((p) => p.type === "text")
    .map((p) => (p as { text: string }).text)
    .join("\n")
    .trim()
}
