export interface HighlightSegment {
  text: string;
  matched: boolean;
}

export function splitHighlightSegments(text: string, query: string): HighlightSegment[] {
  const cleanQuery = query.trim();
  if (!cleanQuery) {
    return [{ text, matched: false }];
  }

  const lowerText = text.toLowerCase();
  const lowerQuery = cleanQuery.toLowerCase();
  const idx = lowerText.indexOf(lowerQuery);

  if (idx === -1) {
    return [{ text, matched: false }];
  }

  const segments: HighlightSegment[] = [];
  if (idx > 0) {
    segments.push({ text: text.slice(0, idx), matched: false });
  }
  segments.push({
    text: text.slice(idx, idx + cleanQuery.length),
    matched: true,
  });
  if (idx + cleanQuery.length < text.length) {
    segments.push({
      text: text.slice(idx + cleanQuery.length),
      matched: false,
    });
  }
  return segments;
}
