type EnhanceModel = {
  providerID: string
  modelID: string
}

type EnhancePart = {
  id: string
  type: "text"
  text: string
}

type EnhanceResponsePart = {
  type: string
  text?: string
}

type EnhanceClient = {
  session: {
    prompt: (input: {
      sessionID: string
      model: EnhanceModel
      agent?: string
      parts: EnhancePart[]
    }) => Promise<{
      parts: EnhanceResponsePart[]
    }>
  }
}

export async function enhancePrompt(originalPrompt: string, model: EnhanceModel, client: EnhanceClient): Promise<string> {
  const trimmed = originalPrompt.trim()
  if (!trimmed) return originalPrompt

  const response = await client.session.prompt({
    sessionID: "enhance",
    model,
    agent: "enhance",
    parts: [
      {
        id: "enhance-part",
        type: "text",
        text: `Improve this prompt to be clearer and more effective:\n\n${originalPrompt}`,
      },
    ],
  })

  const enhanced = response.parts
    .filter((part) => part.type === "text" && typeof part.text === "string")
    .map((part) => part.text ?? "")
    .join("\n")
    .trim()

  return enhanced || originalPrompt
}
