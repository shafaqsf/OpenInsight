export type SearchKind = "project" | "session" | "bug";

export interface SearchCandidate {
  kind: SearchKind;
  id: string;
  title: string;
  subtitle: string;
  href: string;
}

export interface RankedResult extends SearchCandidate {
  score: number;
}

/**
 * Ranks candidates against a query by simple substring scoring: exact title
 * match > title starts-with > title contains > subtitle contains. Pure and
 * synchronous so the actual Supabase fetches stay outside this module.
 */
export function rankResults(
  items: SearchCandidate[],
  query: string,
  limit = 20,
): RankedResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const scored: RankedResult[] = [];
  for (const item of items) {
    const title = item.title.toLowerCase();
    const subtitle = item.subtitle.toLowerCase();

    let score = 0;
    if (title === q) score = 100;
    else if (title.startsWith(q)) score = 75;
    else if (title.includes(q)) score = 50;
    else if (subtitle.includes(q)) score = 25;

    if (score > 0) scored.push({ ...item, score });
  }

  scored.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  return scored.slice(0, limit);
}
