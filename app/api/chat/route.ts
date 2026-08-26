import { anthropic } from "@ai-sdk/anthropic";
import { streamText, convertToModelMessages, UIMessage } from "ai";
import { retrieveChunks } from "@/lib/retrieval";

function getLastUserText(messages: UIMessage[]): string {
  const lastUserMessage = [...messages].reverse().find((m) => m.role === "user");
  if (!lastUserMessage) return "";

  return lastUserMessage.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("\n");
}

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const question = getLastUserText(messages);
  const chunks = await retrieveChunks(question);

  const context = chunks
    .map((chunk, i) => `[${i + 1}] ${chunk.content}`)
    .join("\n\n");

  const system = `You are a helpful assistant that answers questions using only the context below, retrieved from an uploaded document.
If the answer isn't contained in the context, say you don't know based on the document. Do not use outside knowledge.

Context:
${context}`;

  const result = streamText({
    model: anthropic("claude-sonnet-5"),
    system,
    messages: await convertToModelMessages(messages),
    providerOptions: {
      anthropic: {
        thinking: { type: "disabled" },
      },
    },
  });

  return result.toUIMessageStreamResponse();
}
