/**
 * The first `count` characters of an answer, safe to draw while it is still being written: a bold or italic mark
 * cut in half is closed, and a picture whose address is not complete yet is left out.
 */
export function typedSoFar(content: string, count: number): string {
  if (count >= content.length) return content;
  let text = content
    .slice(0, count)
    .replace(/!\[[^\]]*(\]\([^)]*)?$/, "")
    .replace(/\*+$/, "");
  const line = text.slice(text.lastIndexOf("\n") + 1);
  if ((line.match(/\*\*/g) ?? []).length % 2 === 1) text += "**";
  else if ((line.replace(/\*\*/g, "").replace(/^\s*\*\s/, "").match(/\*/g) ?? []).length % 2 === 1) text += "*";
  return text;
}
