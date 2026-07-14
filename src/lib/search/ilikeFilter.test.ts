import { describe, it, expect } from "vitest";
import { buildIlikeOr } from "./ilikeFilter";

describe("buildIlikeOr", () => {
  it("builds a contains ilike across multiple columns", () => {
    expect(buildIlikeOr(["title", "detail"], "checkout")).toBe(
      'title.ilike."%checkout%",detail.ilike."%checkout%"',
    );
  });

  it("quotes the value so PostgREST structural chars are literal", () => {
    // Commas, parens and dots must not break out of the .or() grammar.
    const out = buildIlikeOr(["title"], "a,b(c).eq");
    expect(out).toBe('title.ilike."%a,b(c).eq%"');
  });

  it("escapes embedded double quotes for the PostgREST quoting layer", () => {
    expect(buildIlikeOr(["title"], 'say "hi"')).toBe(
      'title.ilike."%say \\"hi\\"%"',
    );
  });

  it("escapes SQL LIKE wildcards so they match literally", () => {
    // A literal % becomes \\% inside the quoted value: PostgREST unquotes one
    // backslash, leaving \% which SQL ILIKE treats as a literal percent sign.
    expect(buildIlikeOr(["title"], "100%")).toBe('title.ilike."%100\\\\%%"');
    expect(buildIlikeOr(["title"], "a_b")).toBe('title.ilike."%a\\\\_b%"');
  });

  it("escapes backslashes so they cannot start an escape sequence", () => {
    expect(buildIlikeOr(["title"], "a\\b")).toBe('title.ilike."%a\\\\\\\\b%"');
  });
});
