-- M2: documents table + similarity search RPC
-- Run this once in the Supabase SQL Editor.

-- pgvector ships as a Postgres extension; this turns it on for this project.
create extension if not exists vector;

create table documents (
  id bigint primary key generated always as identity,
  content text not null,
  embedding vector(1536),
  metadata jsonb,
  created_at timestamptz not null default now()
);

-- This table is only ever read/written by our server routes using the
-- service_role key, which bypasses RLS entirely. Enabling RLS with no
-- policies means every other role (anon, authenticated) gets zero access
-- by default, closing off the auto-generated public REST endpoint.
alter table documents enable row level security;

-- Given a query embedding, return the match_count closest chunks by cosine distance.
-- similarity = 1 - cosine_distance, so 1.0 = identical direction, 0 = orthogonal.
create function match_documents (
  query_embedding vector(1536),
  match_count int default 5
) returns table (
  id bigint,
  content text,
  metadata jsonb,
  similarity float
)
language sql stable
as $$
  select
    documents.id,
    documents.content,
    documents.metadata,
    1 - (documents.embedding <=> query_embedding) as similarity
  from documents
  order by documents.embedding <=> query_embedding
  limit match_count;
$$;
