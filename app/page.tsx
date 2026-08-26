"use client";

import { useChat } from "@ai-sdk/react";
import { useEffect, useRef, useState } from "react";
import { Streamdown } from "streamdown";
import type { ChatMessage } from "@/app/api/chat/route";

function SourcesPanel({
  chunks,
}: {
  chunks: { id: number; content: string; similarity: number; metadata: Record<string, unknown> | null }[];
}) {
  const [openId, setOpenId] = useState<number | null>(null);

  return (
    <div className="mt-2 flex flex-col gap-1.5 border-t border-zinc-300 dark:border-zinc-700 pt-2">
      <span className="text-xs font-medium text-zinc-500 uppercase tracking-wide">
        Sources
      </span>
      {chunks.map((chunk) => {
        const isOpen = openId === chunk.id;
        const pct = Math.round(chunk.similarity * 100);
        const filename =
          typeof chunk.metadata?.filename === "string"
            ? chunk.metadata.filename
            : "document";

        return (
          <div
            key={chunk.id}
            className="rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm"
          >
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? null : chunk.id)}
              className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left"
            >
              <span className="truncate text-zinc-600 dark:text-zinc-300">
                {filename}
              </span>
              <span className="shrink-0 flex items-center gap-2">
                <span className="h-1.5 w-16 rounded-full bg-zinc-200 dark:bg-zinc-700 overflow-hidden">
                  <span
                    className="block h-full bg-blue-500"
                    style={{ width: `${pct}%` }}
                  />
                </span>
                <span className="text-xs text-zinc-400 tabular-nums">{pct}%</span>
              </span>
            </button>
            {isOpen && (
              <p className="px-3 pb-2 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                {chunk.content}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ThinkingBubble() {
  return (
    <div className="self-start bg-zinc-200 dark:bg-zinc-800 rounded-lg px-4 py-3 max-w-[80%]">
      <span className="flex gap-1">
        <span className="h-1.5 w-1.5 rounded-full bg-zinc-500 animate-bounce [animation-delay:-0.3s]" />
        <span className="h-1.5 w-1.5 rounded-full bg-zinc-500 animate-bounce [animation-delay:-0.15s]" />
        <span className="h-1.5 w-1.5 rounded-full bg-zinc-500 animate-bounce" />
      </span>
    </div>
  );
}

export default function Home() {
  const { messages, sendMessage, status, error, regenerate, clearError } =
    useChat<ChatMessage>();
  const [input, setInput] = useState("");
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [hasDocument, setHasDocument] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const isLoading = status === "submitted" || status === "streaming";

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    sendMessage({ text: input });
    setInput("");
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadStatus("Uploading and processing...");
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();

      setUploadStatus(
        res.ok
          ? `Done: ${data.chunksInserted} chunks inserted.`
          : `Error: ${data.error}`
      );
      if (res.ok) setHasDocument(true);
    } catch {
      setUploadStatus("Error: upload failed. Check your connection and try again.");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  }

  return (
    <div className="flex flex-col flex-1 items-center bg-zinc-50 dark:bg-black h-dvh">
      <main className="flex flex-col w-full max-w-2xl flex-1 min-h-0 py-4 sm:py-8 px-3 sm:px-4">
        <h1 className="text-xl font-semibold mb-4">Doc Chat</h1>

        <div className="mb-4 flex flex-col gap-1">
          <input
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            disabled={isUploading}
          />
          {uploadStatus && (
            <span className="text-sm text-zinc-500">{uploadStatus}</span>
          )}
        </div>

        <div className="flex-1 min-h-0 flex flex-col gap-4 overflow-y-auto mb-4">
          {messages.length === 0 && (
            <div className="flex flex-1 flex-col items-center justify-center text-center text-sm text-zinc-400 px-4">
              {hasDocument ? (
                <p>Ask a question about the document you uploaded.</p>
              ) : (
                <p>Upload a PDF above, then ask questions grounded in its content.</p>
              )}
            </div>
          )}
          {messages.map((message) => {
            const sourcesPart = message.parts.find(
              (part) => part.type === "data-sources"
            );

            return (
              <div
                key={message.id}
                className={
                  message.role === "user"
                    ? "self-end bg-blue-600 text-white rounded-lg px-4 py-2 max-w-[90%] sm:max-w-[80%]"
                    : "self-start bg-zinc-200 dark:bg-zinc-800 rounded-lg px-4 py-2 max-w-[90%] sm:max-w-[80%]"
                }
              >
                {message.parts.map((part, i) =>
                  part.type === "text" ? (
                    message.role === "assistant" ? (
                      <Streamdown key={i} mode="streaming">
                        {part.text}
                      </Streamdown>
                    ) : (
                      <span key={i}>{part.text}</span>
                    )
                  ) : null
                )}
                {sourcesPart && (
                  <SourcesPanel chunks={sourcesPart.data.chunks} />
                )}
              </div>
            );
          })}
          {status === "submitted" && <ThinkingBubble />}
          <div ref={bottomRef} />
        </div>

        {error && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
            <span>Something went wrong: {error.message}</span>
            <button
              type="button"
              onClick={() => {
                clearError();
                regenerate();
              }}
              className="shrink-0 rounded-md bg-red-600 px-2 py-1 text-xs font-medium text-white"
            >
              Retry
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask something..."
            disabled={isLoading}
          />
          <button
            type="submit"
            className="rounded-lg bg-blue-600 text-white px-4 py-2 disabled:opacity-50"
            disabled={isLoading}
          >
            Send
          </button>
        </form>
      </main>
    </div>
  );
}
