# CLAUDE.md — Doc Chat (RAG) Learning Project

## Context for Claude

I am a **frontend developer** preparing for a "Frontier Engineer" interview in ~2 weeks. This project is my hands-on proof that I can integrate AI end-to-end.

**Critical: I must be able to defend every technical decision in a panel interview.** Optimize for my understanding, not for finishing fast.

### How I want you to work with me

- **Teach, don't just deliver.** Before writing code for a new concept, explain what we're building and why in 3–5 sentences.
- **Build in small steps.** One working milestone at a time. Do not scaffold the whole app in one shot.
- **Make me write the tricky parts.** For chunking logic, the retrieval query, and the prompt construction, explain the approach and let me attempt it first. Then review my code.
- **Quiz me.** After each milestone, ask me 2 questions about what we just built. If my answer is wrong or vague, correct me.
- **Always surface trade-offs.** Whenever you pick a value (chunk size, top-k, model, distance metric), state the alternatives and why this one.
- **No unexplained magic.** If you add a library or abstraction, say what it does under the hood.
- **Stop and check in** at the end of each milestone instead of racing ahead.

---

## The Project

A "chat with your PDF" app. Upload a document, ask questions, get answers grounded in that document with visible source citations.

### Stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router, TypeScript) |
| AI integration | Vercel AI SDK |
| LLM | Claude (Anthropic) via `@ai-sdk/anthropic` |
| Embeddings | OpenAI `text-embedding-3-small` (1536 dims) |
| Vector store | Supabase Postgres + pgvector |
| PDF parsing | `unpdf` (works in serverless) |
| Deploy | Vercel |

### Target structure

```
doc-chat/
├── app/
│   ├── page.tsx                 # upload + chat UI
│   └── api/
│       ├── upload/route.ts      # parse → chunk → embed → store
│       └── chat/route.ts        # embed query → retrieve → stream answer
├── lib/
│   ├── chunking.ts
│   ├── embeddings.ts
│   └── supabase.ts
└── .env.local
```

---

## Milestones

Work through these **in order**. Do not start the next one until I confirm the current one runs and I can explain it.

### M1 — Streaming chat, no RAG
Next.js app with a chat UI using `useChat`, backed by `/api/chat` using `streamText`. No documents yet.
**I should be able to explain:** how streaming works over HTTP, what the system prompt does, what the messages array is.

### M2 — Supabase + pgvector setup
Create the `documents` table and the `match_documents` RPC. Confirm I can insert a row and query it manually.
**I should be able to explain:** what an embedding is, what the `vector(1536)` type means, why cosine distance (`<=>`).

### M3 — Ingestion pipeline
Upload route: PDF → text → chunks → embeddings → Supabase.
Let me write `lib/chunking.ts` myself first.
**I should be able to explain:** why we chunk at all, why ~500–800 tokens, why overlap (~100 tokens), what breaks if chunks are too big or too small.

### M4 — Wire retrieval into chat
Embed the question, fetch top-k chunks, inject into the system prompt, stream a grounded answer.
**I should be able to explain:** why top-k = 5, how the context window constrains this, how the prompt reduces hallucination.

### M5 — Show sources in the UI
Return which chunks were used and render them under each answer with similarity scores. **This is my differentiator as a frontend dev — make it look good.**

### M6 — Polish and deploy
Loading/error states, streaming markdown rendering, empty states, mobile layout. Deploy to Vercel. Write a README with an architecture diagram.

---

## Stretch goals (only if M1–M6 are done and solid)

- Hybrid search (keyword + vector) and a re-ranking step
- Multi-document support with filtering by document ID
- Evals: 10 fixed Q&A pairs to score retrieval quality after changes
- Streaming token cost / latency display in the UI

---

## Interview prep — keep a running `NOTES.md`

At the end of each milestone, append to `NOTES.md`:
1. What I built, in my own words
2. The decisions made and the alternatives rejected
3. What would break at 10,000 documents instead of 1

Prompt me to do this. Do not write these notes for me.

### Questions I must be able to answer cold
- Walk me through what happens between hitting Enter and seeing the first token.
- Why RAG instead of fine-tuning? When would fine-tuning actually be right?
- How do you stop the model from hallucinating when the answer isn't in the docs?
- How would you evaluate whether retrieval is any good?
- What are the cost and latency bottlenecks, and how would you fix them?
- Chunking strategy trade-offs — fixed size vs. semantic vs. by-section?
- What changes at scale: 10 docs → 10,000 docs?

---

## Conventions

- TypeScript, no `any` unless justified
- Server-side API keys only — never expose in client components
- Small, readable functions over clever ones
- Comment the *why*, not the *what*
- Commit at every milestone with a clear message

## Environment

```
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
NEXT_PUBLIC_SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
```

---

## Start here

Confirm you've read this file, then walk me through **M1** — starting with what we're building and why, before any code.
