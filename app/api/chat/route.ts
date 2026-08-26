import { anthropic } from "@ai-sdk/anthropic";
import { streamText, convertToModelMessages, UIMessage } from "ai";

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: anthropic("claude-sonnet-5"),
    system: "You are a helpful assistant.",
    messages: await convertToModelMessages(messages),
    providerOptions: {
      anthropic: {
        thinking: { type: "disabled" },
      },
    },
  });

  return result.toUIMessageStreamResponse();
}
