export interface Chunk {
  content: string;
  index: number;
}

export function chunkText(
  text: string,
  chunkSize = 700,
  overlap = 100
): Chunk[] {
  if (overlap >= chunkSize) {
    throw new Error("overlap must be smaller than chunkSize");
  }

  const words = text.split(/\s+/).filter(Boolean);
  const chunks: Chunk[] = [];
  const step = chunkSize - overlap;

  let start = 0;
  let index = 0;
  while (start < words.length) {
    const end = Math.min(start + chunkSize, words.length);
    chunks.push({ content: words.slice(start, end).join(" "), index });
    index++;

    if (end === words.length) break;
    start += step;
  }

  return chunks;
}
