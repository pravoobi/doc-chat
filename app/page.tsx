"use client";

import { useChat } from "@ai-sdk/react";
import { useState } from "react";

export default function Home() {
  const { messages, sendMessage, status } = useChat();
  const [input, setInput] = useState("");

  const isLoading = status === "submitted" || status === "streaming";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    sendMessage({ text: input });
    setInput("");
  }

  return (
    <div className="flex flex-col flex-1 items-center bg-zinc-50 dark:bg-black min-h-screen">
      <main className="flex flex-col w-full max-w-2xl flex-1 py-8 px-4">
        <h1 className="text-xl font-semibold mb-4">Doc Chat</h1>

        <div className="flex-1 flex flex-col gap-4 overflow-y-auto mb-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={
                message.role === "user"
                  ? "self-end bg-blue-600 text-white rounded-lg px-4 py-2 max-w-[80%]"
                  : "self-start bg-zinc-200 dark:bg-zinc-800 rounded-lg px-4 py-2 max-w-[80%]"
              }
            >
              {message.parts.map((part, i) =>
                part.type === "text" ? <span key={i}>{part.text}</span> : null
              )}
            </div>
          ))}
        </div>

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
