import { extractText, getDocumentProxy } from "unpdf";
import { chunkText } from "@/lib/chunking";
import { embedTexts } from "@/lib/embeddings";
import { supabase } from "@/lib/supabase";

export async function POST(req: Request) {
  const formData = await req.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return Response.json({ error: "No file provided" }, { status: 400 });
  }

  const buffer = new Uint8Array(await file.arrayBuffer());
  const pdf = await getDocumentProxy(buffer);
  const { text } = await extractText(pdf, { mergePages: true });

  const chunks = chunkText(text);
  const embeddings = await embedTexts(chunks.map((chunk) => chunk.content));

  const rows = chunks.map((chunk, i) => ({
    content: chunk.content,
    embedding: embeddings[i],
    metadata: { filename: file.name, chunkIndex: chunk.index },
  }));

  const { error } = await supabase.from("documents").insert(rows);

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json({ chunksInserted: rows.length });
}
