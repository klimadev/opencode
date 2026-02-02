import { describe, expect, it, mock } from "bun:test"
import { enhancePrompt } from "../../src/cli/cmd/tui/component/prompt/enhance"

// Mock do OpencodeClient
type MockOpencodeClient = {
  session: {
    prompt: ReturnType<typeof mock>
  }
}

function createMockClient(): MockOpencodeClient {
  return {
    session: {
      prompt: mock(),
    },
  }
}

describe("enhancePrompt", () => {
  it("should return enhanced prompt text on success", async () => {
    const client = createMockClient()
    const originalPrompt = "Write a function to add two numbers"
    const enhancedText =
      "Write a TypeScript function that accepts two numbers as parameters and returns their sum. Include proper type annotations and error handling."

    // Mock successful response
    client.session.prompt.mockResolvedValue({
      data: {
        info: { id: "msg-123", role: "assistant", content: enhancedText },
        parts: [{ type: "text", text: enhancedText, id: "part-1", sessionID: "test-session", messageID: "msg-123" }],
      },
      error: undefined,
    })

    const model = { providerID: "openai", modelID: "gpt-4" }
    const result = await enhancePrompt(originalPrompt, model, client as any)

    expect(result).toBe(enhancedText)
    expect(client.session.prompt).toHaveBeenCalledWith({
      sessionID: expect.stringContaining("enhance-"),
      model,
      agent: "default",
      parts: expect.arrayContaining([
        expect.objectContaining({
          type: "text",
          text: expect.stringContaining(originalPrompt),
        }),
      ]),
    })
  })

  it("should throw error when API returns error", async () => {
    const client = createMockClient()
    const errorMessage = "Model not available"

    client.session.prompt.mockResolvedValue({
      data: undefined,
      error: { message: errorMessage, code: 404 },
    })

    const model = { providerID: "openai", modelID: "gpt-4" }

    await expect(enhancePrompt("test prompt", model, client as any)).rejects.toThrow(errorMessage)
  })

  it("should throw error when data is undefined", async () => {
    const client = createMockClient()

    client.session.prompt.mockResolvedValue({
      data: undefined,
      error: undefined,
    })

    const model = { providerID: "openai", modelID: "gpt-4" }

    await expect(enhancePrompt("test prompt", model, client as any)).rejects.toThrow("No response from model")
  })

  it("should handle multiple text parts", async () => {
    const client = createMockClient()

    client.session.prompt.mockResolvedValue({
      data: {
        info: { id: "msg-123", role: "assistant", content: "part1 part2" },
        parts: [
          { type: "text", text: "part1", id: "part-1", sessionID: "test-session", messageID: "msg-123" },
          { type: "text", text: "part2", id: "part-2", sessionID: "test-session", messageID: "msg-123" },
        ],
      },
      error: undefined,
    })

    const model = { providerID: "openai", modelID: "gpt-4" }
    const result = await enhancePrompt("test", model, client as any)

    expect(result).toBe("part1\npart2")
  })

  it("should filter out non-text parts", async () => {
    const client = createMockClient()

    client.session.prompt.mockResolvedValue({
      data: {
        info: { id: "msg-123", role: "assistant", content: "only text" },
        parts: [
          { type: "text", text: "only text", id: "part-1", sessionID: "test-session", messageID: "msg-123" },
          {
            type: "file",
            url: "file://test.ts",
            mime: "text/plain",
            id: "part-2",
            sessionID: "test-session",
            messageID: "msg-123",
          },
        ],
      },
      error: undefined,
    })

    const model = { providerID: "openai", modelID: "gpt-4" }
    const result = await enhancePrompt("test", model, client as any)

    expect(result).toBe("only text")
  })

  it("should trim the result", async () => {
    const client = createMockClient()

    client.session.prompt.mockResolvedValue({
      data: {
        info: { id: "msg-123", role: "assistant", content: "  trimmed text  " },
        parts: [
          { type: "text", text: "  trimmed text  ", id: "part-1", sessionID: "test-session", messageID: "msg-123" },
        ],
      },
      error: undefined,
    })

    const model = { providerID: "openai", modelID: "gpt-4" }
    const result = await enhancePrompt("test", model, client as any)

    expect(result).toBe("trimmed text")
  })
})
