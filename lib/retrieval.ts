import { embedTexts } from "@/lib/embeddings";
import { supabase } from "@/lib/supabase";

export interface RetrievedChunk {
  id: number;
  content: string;
  metadata: Record<string, unknown> | null;
  similarity: number;
}

export async function retrieveChunks(
  query: string,
  topK = 5
): Promise<RetrievedChunk[]> {
  const [queryEmbedding] = await embedTexts([query]);

  const { data, error } = await supabase.rpc("match_documents", {
    query_embedding: queryEmbedding,
    match_count: topK,
  });

  if (error) {
    throw new Error(`match_documents failed: ${error.message}`);
  }

  return data;
}
