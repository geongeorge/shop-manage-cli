export async function resolveBodyHtml(value?: string): Promise<string | undefined> {
  if (!value) return undefined;
  if (value !== "-") return value;

  // Read from stdin
  const chunks: Uint8Array[] = [];
  const reader = Bun.stdin.stream().getReader();
  while (true) {
    const { done, value: chunk } = await reader.read();
    if (done) break;
    chunks.push(chunk);
  }
  const decoder = new TextDecoder();
  return chunks.map((c) => decoder.decode(c, { stream: true })).join("") + decoder.decode();
}
