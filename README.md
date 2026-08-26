# Doc Chat

Chat with your PDF. Upload a document, ask questions, get answers grounded in that document's actual content, with visible source citations and similarity scores.

Live demo: https://doc-chat-three-lake.vercel.app/

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router, TypeScript) |
| AI integration | Vercel AI SDK (`ai`, `@ai-sdk/react`) |
| LLM | Claude (Anthropic) via `@ai-sdk/anthropic` |
| Embeddings | OpenAI `text-embedding-3-small` (1536 dims) |
| Vector store | Supabase Postgres + pgvector |
| PDF parsing | `unpdf` (serverless-compatible) |
| Markdown rendering | `streamdown` (handles incomplete markdown mid-stream) |
| Deploy | Vercel |

## Architecture

Two independent pipelines share one Postgres table (`documents`).

```mermaid
flowchart TD
    subgraph Ingestion["Upload pipeline — /api/upload"]
        A[PDF file] --> B["unpdf: extract text"]
        B --> C["chunkText(): fixed-size,\n~700 words, 100-word overlap"]
        C --> D["OpenAI: embed each chunk\n(batched call)"]
        D --> E[(Supabase: documents table\ncontent + embedding + metadata)]
    end

    subgraph Query["Chat pipeline — /api/chat"]
        F[User question] --> G["OpenAI: embed the question"]
        G --> H["Supabase RPC: match_documents\n(cosine distance, top-k=5)"]
        E -.retrieves from.-> H
        H --> I["Inject retrieved chunks\ninto system prompt"]
        I --> J["Claude: streamText\n(grounded, hallucination-guarded)"]
        J --> K["Stream to client:\ntext + data-sources part"]
        K --> L[UI: answer + Sources panel\nwith similarity scores]
    end
```

**Why two separate embedding calls (ingestion vs. query) instead of one shared function path?** They're the same `embedTexts()` call under the hood — the point is that a chunk's embedding and a question's embedding must come from the *same* model (`text-embedding-3-small`) to be comparable at all. Cosine distance between vectors from two different embedding models is meaningless.

**Why inject context into the system prompt instead of fine-tuning a model on the document?** RAG keeps the document swappable per request and the model unchanged — fine-tuning would mean retraining every time a document changes, and still wouldn't give you inline citations back to specific chunks. RAG trades a bit of prompt-engineering complexity for that flexibility and traceability.

## How a request flows, end to end

1. Upload: browser POSTs a PDF as `multipart/form-data` to `/api/upload`. The route extracts text (`unpdf`), splits it into overlapping chunks, embeds them in one batched OpenAI call, and inserts `{content, embedding, metadata}` rows into Supabase.
2. Ask: the client's `useChat` hook POSTs the message history to `/api/chat`. The route embeds only the latest question, calls the `match_documents` Postgres RPC for the top-5 most similar chunks by cosine distance, and builds a system prompt instructing Claude to answer only from that retrieved context.
3. Stream: `streamText` opens a single long-lived HTTP response. A custom `data-sources` chunk (the retrieved chunks + similarity scores) is written first, then the model's token stream is merged in. `useChat` on the client renders both incrementally as they arrive.

## Local setup

```bash
npm install
```

Create `.env.local`:

```
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
NEXT_PUBLIC_SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
```

Run `supabase/schema.sql` once in your Supabase project's SQL Editor — it creates the `documents` table (with `pgvector` enabled and RLS on, no policies, since this table is only ever accessed via the service-role key from server routes) and the `match_documents` RPC.

```bash
npm run dev
```

## Known limitations (what breaks at scale)

- **Upload is synchronous and single-request.** A very large PDF risks Vercel's serverless body-size limit (4.5MB) and function execution timeout, since parse → chunk → embed → insert all happen in one request. At scale this needs to move to a background job with status polling.
- **No ANN index on `embedding`.** `match_documents` does an exact sequential scan, which is fine at hundreds of chunks but would need an `ivfflat`/`hnsw` index (trading exactness for speed) at tens of thousands of rows.
- **Word-count chunking, not real token counting.** `chunkText` approximates tokens via whitespace-split word count; a precise implementation would tokenize with `tiktoken` to match what the embedding model actually counts against its limits.
- **Single document, no multi-tenancy.** Every chunk lands in one flat table with no document-scoped filtering in retrieval — a second uploaded PDF's chunks would compete for the same top-k results as the first.

## Deploy

Push to GitHub, import the repo at [vercel.com/new](https://vercel.com/new), and set the four environment variables above in the Vercel project settings before the first deploy (they're never read from `.env.local`, which is gitignored and never reaches Vercel).
