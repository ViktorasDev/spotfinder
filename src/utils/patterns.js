/**
 * Pattern matching utilities
 */

/**
 * Convert glob pattern with * to regex based on wildcard mode
 * @param {string} pattern - The glob pattern
 * @param {string} mode - The wildcard mode: 'word', 'line', 'sentence', 'any'
 */
export function globToRegex(pattern, mode = 'word') {
  // Escape regex special chars except *
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&');

  // Different patterns based on mode
  let wildcardPattern;
  switch (mode) {
    case 'line':
      wildcardPattern = '[^\\n]*';  // Match until newline
      break;
    case 'sentence':
      wildcardPattern = '[^.!?]*';  // Match until sentence end
      break;
    case 'any':
      wildcardPattern = '.*?';  // Match any (non-greedy)
      break;
    case 'word':
    default:
      wildcardPattern = '[^\\n]*?';  // Match any characters (non-greedy) within same line
      break;
  }

  let regexStr = escaped.replace(/\*/g, wildcardPattern);
  // For word mode: trailing non-greedy wildcard matches nothing — make it greedy
  if (mode === 'word') {
    regexStr = regexStr.replace(/\[\^\\n\]\*\?$/, '[^\\n]*');
  }
  return new RegExp(regexStr, 'gi');
}

/**
 * Check if pattern uses glob syntax
 */
export function isGlobPattern(query) {
  return query.includes('*');
}

/**
 * Parse exclude patterns from comma-separated string
 */
export function parseExcludePatterns(value) {
  return value
    .split(',')
    .map((p) => p.trim().toLowerCase())
    .filter((p) => p.length > 0);
}

/**
 * Check if match should be excluded based on surrounding context
 */
export function shouldExcludeMatch(fullText, matchIndex, matchLength, excludePatterns) {
  if (excludePatterns.length === 0) return false;

  // Get context around the match (entire word/phrase containing the match)
  const contextStart = Math.max(0, matchIndex - 50);
  const contextEnd = Math.min(fullText.length, matchIndex + matchLength + 50);
  const context = fullText.substring(contextStart, contextEnd).toLowerCase();

  return excludePatterns.some((pattern) => context.includes(pattern));
}

