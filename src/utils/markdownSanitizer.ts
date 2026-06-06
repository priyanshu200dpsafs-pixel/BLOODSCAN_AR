/**
 * Sanitizes markdown characters from a text string so it reads out cleanly in Text-To-Speech (TTS).
 * Removes asterisks, hashtags, backticks, link brackets, list dashes, etc.
 */
export const sanitizeMarkdownForTTS = (text: string): string => {
  if (!text) return '';

  return text
    // Remove bold/italic markers (*, _)
    .replace(/[*_]{1,3}/g, '')
    // Remove markdown link syntax [label](url) -> label
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // Remove headers (# Header)
    .replace(/^#+\s+/gm, '')
    // Remove backticks
    .replace(/`/g, '')
    // Remove bullet points/hyphens at start of lines
    .replace(/^\s*[-*+]\s+/gm, '')
    // Remove numbered lists (e.g. "1. ")
    .replace(/^\s*\d+\.\s+/gm, '')
    // Remove HTML-like tags
    .replace(/<[^>]*>/g, '')
    // Collapse duplicate spaces/newlines to read naturally
    .replace(/\s+/g, ' ')
    .trim();
};
