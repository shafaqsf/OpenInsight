/**
 * Builds a safe PostgREST `.or()` expression matching `columns` against a
 * "contains" search on `query`.
 *
 * User input must never be interpolated raw into a PostgREST filter string:
 * characters like `,` `(` `)` `.` are structural in the `.or()` grammar, so a
 * crafted query could break out of the intended `ilike` and inject arbitrary
 * filter logic (PostgREST filter injection). We defend in two layers:
 *
 *  1. Escape SQL LIKE metacharacters (`\` `%` `_`) so they match literally.
 *  2. Escape the result for PostgREST's double-quoted value syntax (`\` `"`)
 *     and wrap it in double quotes, which makes all structural characters in
 *     the value literal.
 */
export function buildIlikeOr(columns: string[], query: string): string {
  const likeEscaped = query
    .replace(/\\/g, "\\\\")
    .replace(/%/g, "\\%")
    .replace(/_/g, "\\_");
  const quoteEscaped = likeEscaped
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"');
  const value = `"%${quoteEscaped}%"`;
  return columns.map((c) => `${c}.ilike.${value}`).join(",");
}
