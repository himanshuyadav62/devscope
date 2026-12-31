function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeTerm(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

/**
 * Matches a topic/keyword against text without short-term substring false
 * positives (e.g. "AI" matching "email" or "ML" matching "HTML").
 */
export function matchesTopicTerm(text: string, rawTerm: string): boolean {
  const term = normalizeTerm(rawTerm);
  if (!term || !text) return false;

  const escaped = escapeRegExp(term);
  const length = term.length;

  // Short terms (1-2 chars like "AI", "ML", "Go", "C", "JS") require strict token boundaries,
  // plus CamelCase suffix support for 2-letter tech acronyms (e.g. OpenAI, GenAI, CoreML, DuckDB).
  if (length <= 2) {
    const tokenPattern = new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, "i");
    if (tokenPattern.test(text)) return true;

    if (/^[a-z]{2}$/i.test(term)) {
      const acronymPattern = new RegExp(`(?<=[a-z])${term.toUpperCase()}(?![a-zA-Z0-9])`);
      return acronymPattern.test(text);
    }

    return false;
  }

  // Medium terms (3-4 chars like "LLM", "RAG", "MCP", "API", "Rust", ".NET", "C++")
  // require token boundaries and allow common plural "s" when ending with a letter.
  if (length <= 4) {
    const endsWithLetter = /[a-z]$/i.test(term);
    const endsWithAlnum = /[a-z0-9]$/i.test(term);
    const suffix = endsWithLetter ? "s?" : "";
    const rightBoundary = endsWithAlnum ? "(?![a-z0-9])" : "(?![+#])";
    const pattern = new RegExp(`(?<![a-z0-9])${escaped}${suffix}${rightBoundary}`, "i");
    return pattern.test(text);
  }

  // Longer terms (5+ chars like "agent", "typescript", "machine learning") require a left
  // token boundary so prefixes match natural inflections ("agent" -> "agents", "agentic")
  // without mid-word false positives.
  const pattern = new RegExp(`(?<![a-z0-9])${escaped}`, "i");
  return pattern.test(text);
}

export function matchesAnyTopic(text: string, topics: string[]): boolean {
  if (!topics.length) return true;
  return topics.some((topic) => matchesTopicTerm(text, topic));
}

export function countTopicMatches(text: string, topics: string[]): number {
  return topics.filter((topic) => matchesTopicTerm(text, topic)).length;
}
