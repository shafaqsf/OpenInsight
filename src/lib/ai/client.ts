import { createOpenRouter } from "@openrouter/ai-sdk-provider";

const DEFAULT_MODEL = "google/gemini-2.5-flash";

/** Resolves the OpenRouter model id to use, honoring OPENROUTER_MODEL if set. */
export function resolveModelId(): string {
  const configured = process.env.OPENROUTER_MODEL;
  return configured && configured.length > 0 ? configured : DEFAULT_MODEL;
}

/** Whether an OpenRouter API key is configured (AI features are optional). */
export function isAiConfigured(): boolean {
  return Boolean(process.env.OPENROUTER_API_KEY);
}

/**
 * Shared OpenRouter provider + default chat model, used by both the chat
 * copilot route and any future AI-assisted analyzer upgrade. Only construct
 * the provider lazily (not at module load) so importing this file never
 * throws in environments without OPENROUTER_API_KEY set (e.g. tests, or the
 * heuristic-only fallback path).
 */
export function getModel() {
  const openrouter = createOpenRouter({ apiKey: process.env.OPENROUTER_API_KEY });
  return openrouter(resolveModelId());
}
