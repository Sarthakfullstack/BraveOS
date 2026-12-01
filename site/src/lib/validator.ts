// Synced from ../src/website-rules/validator.ts by scripts/sync-core.mjs
export interface CssValidationResult {
  valid: boolean;
  errors: string[];
}

const MAX_CSS_BYTES = 16384;

const PROTECTED_DOMAINS = [
  'chrome.google.com',
  'chromewebstore.google.com',
  'microsoftedge.microsoft.com',
  'addons.mozilla.org',
];

export function normalizeWebsiteDomain(rawInput: string): string | null {
  const trimmed = rawInput.trim().toLowerCase();
  if (!trimmed) return null;

  if (
    trimmed.startsWith('chrome://') ||
    trimmed.startsWith('brave://') ||
    trimmed.startsWith('edge://') ||
    trimmed.startsWith('about:') ||
    trimmed.startsWith('chrome-extension://')
  ) {
    return null;
  }

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    const host = parsed.hostname.replace(/^www\./, '');
    if (!host || !host.includes('.') || /\s/.test(host)) {
      return null;
    }
    if (PROTECTED_DOMAINS.includes(host)) {
      return null;
    }
    return host;
  } catch {
    return null;
  }
}

export function isCustomizableUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    return !PROTECTED_DOMAINS.includes(host);
  } catch {
    return false;
  }
}

export function validateCustomCss(css: string): CssValidationResult {
  const errors: string[] = [];

  if (css.length > MAX_CSS_BYTES) {
    errors.push(`Custom CSS exceeds the ${MAX_CSS_BYTES} character limit.`);
    return { valid: false, errors };
  }

  // Track strings, comments, and brace balance
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let inComment = false;
  let braceDepth = 0;
  let strippedComments = '';

  for (let i = 0; i < css.length; i++) {
    const ch = css[i]!;
    const next = css[i + 1];

    if (inComment) {
      if (ch === '*' && next === '/') {
        inComment = false;
        i++;
      }
      continue;
    }

    if (!inSingleQuote && !inDoubleQuote && ch === '/' && next === '*') {
      inComment = true;
      i++;
      continue;
    }

    strippedComments += ch;

    if (ch === '\\' && (inSingleQuote || inDoubleQuote)) {
      i++;
      continue;
    }

    if (ch === "'" && !inDoubleQuote) {
      inSingleQuote = !inSingleQuote;
      continue;
    }
    if (ch === '"' && !inSingleQuote) {
      inDoubleQuote = !inDoubleQuote;
      continue;
    }

    if (!inSingleQuote && !inDoubleQuote) {
      if (ch === '{') {
        braceDepth += 1;
      } else if (ch === '}') {
        braceDepth -= 1;
        if (braceDepth < 0) {
          errors.push('Unexpected closing brace "}" in CSS.');
          break;
        }
      }
    }
  }

  if (inComment) errors.push('Unclosed CSS comment "/*".');
  if (inSingleQuote || inDoubleQuote) errors.push('Unclosed string quote in CSS.');
  if (braceDepth > 0) errors.push(`Unclosed "{" brace (${braceDepth} missing "}").`);

  // Security checks on comment-stripped CSS
  if (/@\s*import\b/i.test(strippedComments)) {
    errors.push('"@import" rules are disallowed for security and offline reliability.');
  }
  if (/@\s*charset\b/i.test(strippedComments)) {
    errors.push('"@charset" rules are disallowed in injected CSS.');
  }
  if (/\burl\s*\(/i.test(strippedComments)) {
    errors.push('"url(...)" references are disallowed in custom rules to prevent remote requests.');
  }
  if (/\bexpression\s*\(/i.test(strippedComments) || /-moz-binding\b/i.test(strippedComments) || /\bbehavior\s*:/i.test(strippedComments)) {
    errors.push('Legacy scripting CSS constructs are disallowed.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
