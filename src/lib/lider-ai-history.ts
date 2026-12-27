// What the LíderAI history shows for a conversation, shared by the website and the phone app's operations.

const TITLE_LIMIT = 60;

/** The name a conversation gets in the history: its first question on one line, cut at 60 characters. */
export function conversationTitle(question: string): string {
  const line = question.replace(/\s+/g, " ").trim();
  if (!line) return "Nova conversa";
  return line.length > TITLE_LIMIT ? `${line.slice(0, TITLE_LIMIT - 1).trimEnd()}…` : line;
}
