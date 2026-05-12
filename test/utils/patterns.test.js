/**
 * Pattern matching utilities tests
 */

import {
  globToRegex,
  isGlobPattern,
  parseExcludePatterns,
  shouldExcludeMatch
} from '../../src/utils/patterns.js';

describe('Pattern Matching Utilities', () => {
  describe('isGlobPattern', () => {
    test('detects glob pattern with asterisk', () => {
      expect(isGlobPattern('hello*')).toBe(true);
      expect(isGlobPattern('*world')).toBe(true);
      expect(isGlobPattern('*')).toBe(true);
    });

    test('returns false for non-glob patterns', () => {
      expect(isGlobPattern('hello')).toBe(false);
      expect(isGlobPattern('')).toBe(false);
    });
  });

  describe('globToRegex', () => {
    describe('word mode (default)', () => {
      test('converts * to non-greedy any-in-line pattern', () => {
        const regex = globToRegex('hello*world');
        expect(regex.source).toBe('hello[^\\n]*?world');
      });

      test('escapes regex special characters', () => {
        const regex = globToRegex('file*.json');
        expect(regex.source).toBe('file[^\\n]*?\\.json');
      });

      test('escapes brackets', () => {
        const regex = globToRegex('file[*].txt');
        expect(regex.source).toBe('file\\[[^\\n]*?\\]\\.txt');
      });

      test('escapes parentheses', () => {
        const regex = globToRegex('func(*)');
        expect(regex.source).toBe('func\\([^\\n]*?\\)');
      });

      test('is case insensitive', () => {
        const regex = globToRegex('hello*');
        expect(regex.flags).toContain('i');
      });

      test('is global', () => {
        const regex = globToRegex('hello*');
        expect(regex.flags).toContain('g');
      });

      test('matches pattern with * at end', () => {
        const regex = globToRegex('/docs/en/*');
        const text = '/docs/en/api /docs/en/guide /docs/fr/api';
        const matches = text.match(regex);
        // Greedy trailing wildcard matches from first /docs/en/ to end of line
        expect(matches).toHaveLength(1);
        expect(matches[0]).toBe('/docs/en/api /docs/en/guide /docs/fr/api');
      });

      test('matches pattern with * at start', () => {
        const regex = globToRegex('*/api');
        const text = '/docs/en/api /guide/en/api /help/fr/api';
        const matches = text.match(regex);
        expect(matches).toHaveLength(3);
      });

      test('matches pattern with * at both ends', () => {
        const regex = globToRegex('*/en/*');
        const text = '/docs/en/api /guide/en/help /src/fr/code';
        const matches = text.match(regex);
        // Non-greedy leading * matches minimally, greedy trailing * matches to end
        expect(matches).toHaveLength(1);
      });

      test('matches file extensions', () => {
        const regex = globToRegex('*.json');
        const text = 'file.json config.json data.xml';
        const matches = text.match(regex);
        expect(matches).toHaveLength(2);
      });

      test('handles dots in pattern', () => {
        const regex = globToRegex('*.example.com');
        const text = 'test.example.com other.org';
        const matches = text.match(regex);
        expect(matches).toHaveLength(1);
        expect(matches[0]).toBe('test.example.com');
      });
    });

    describe('line mode', () => {
      test('converts * to match until newline', () => {
        const regex = globToRegex('hello*', 'line');
        expect(regex.source).toBe('hello[^\\n]*');
      });

      test('matches until end of line', () => {
        const regex = globToRegex('Error:*', 'line');
        const text = 'Error: Something went wrong\nWarning: Be careful';
        const matches = text.match(regex);
        expect(matches).toHaveLength(1);
        expect(matches[0]).toBe('Error: Something went wrong');
      });

      test('matches multiple lines separately', () => {
        const regex = globToRegex('Line*', 'line');
        const text = 'Line 1 content\nLine 2 content\nOther content';
        const matches = text.match(regex);
        expect(matches).toHaveLength(2);
      });
    });

    describe('sentence mode', () => {
      test('converts * to match until sentence end', () => {
        const regex = globToRegex('hello*', 'sentence');
        expect(regex.source).toBe('hello[^.!?]*');
      });

      test('matches until period', () => {
        const regex = globToRegex('The*', 'sentence');
        const text = 'The quick brown fox. The lazy dog.';
        const matches = text.match(regex);
        expect(matches).toHaveLength(2);
        expect(matches[0]).toBe('The quick brown fox');
        expect(matches[1]).toBe('The lazy dog');
      });

      test('matches until exclamation mark', () => {
        const regex = globToRegex('Hello*', 'sentence');
        const text = 'Hello world! Hello there?';
        const matches = text.match(regex);
        expect(matches).toHaveLength(2);
      });

      test('matches until question mark', () => {
        const regex = globToRegex('What*', 'sentence');
        const text = 'What is this? What is that!';
        const matches = text.match(regex);
        expect(matches).toHaveLength(2);
      });
    });

    describe('any mode', () => {
      test('converts * to non-greedy any match', () => {
        const regex = globToRegex('hello*world', 'any');
        expect(regex.source).toBe('hello.*?world');
      });

      test('matches across spaces (non-greedy)', () => {
        const regex = globToRegex('<div>*</div>', 'any');
        const text = '<div>content</div> <div>more</div>';
        const matches = text.match(regex);
        expect(matches).toHaveLength(2);
        expect(matches[0]).toBe('<div>content</div>');
        expect(matches[1]).toBe('<div>more</div>');
      });

      test('matches minimal content between delimiters', () => {
        const regex = globToRegex('[*]', 'any');
        const text = '[a] [b] [c]';
        const matches = text.match(regex);
        expect(matches).toHaveLength(3);
      });
    });
  });

  describe('parseExcludePatterns', () => {
    test('parses comma-separated patterns', () => {
      const patterns = parseExcludePatterns('word1, word2, word3');
      expect(patterns).toEqual(['word1', 'word2', 'word3']);
    });

    test('trims whitespace', () => {
      const patterns = parseExcludePatterns('  word1  ,  word2  ');
      expect(patterns).toEqual(['word1', 'word2']);
    });

    test('converts to lowercase', () => {
      const patterns = parseExcludePatterns('WORD1, Word2');
      expect(patterns).toEqual(['word1', 'word2']);
    });

    test('filters empty patterns', () => {
      const patterns = parseExcludePatterns('word1, , word2,');
      expect(patterns).toEqual(['word1', 'word2']);
    });

    test('handles empty string', () => {
      const patterns = parseExcludePatterns('');
      expect(patterns).toEqual([]);
    });
  });

  describe('shouldExcludeMatch', () => {
    test('returns false when no exclude patterns', () => {
      const result = shouldExcludeMatch('hello world', 0, 5, []);
      expect(result).toBe(false);
    });

    test('excludes match when pattern found in context', () => {
      const text = 'This is a test sentence with hello world';
      const result = shouldExcludeMatch(text, 30, 5, ['test']);
      expect(result).toBe(true);
    });

    test('does not exclude when pattern not in context', () => {
      const text = 'This is a sentence with hello world';
      const result = shouldExcludeMatch(text, 30, 5, ['test']);
      expect(result).toBe(false);
    });

    test('checks context around match', () => {
      const text = 'A very long sentence that contains hello world in the middle';
      const result = shouldExcludeMatch(text, 40, 5, ['contains']);
      expect(result).toBe(true);
    });

    test('handles multiple exclude patterns', () => {
      const text = 'This is a test sentence';
      const result1 = shouldExcludeMatch(text, 10, 4, ['test']);
      const result2 = shouldExcludeMatch(text, 10, 4, ['other']);
      expect(result1).toBe(true);
      expect(result2).toBe(false);
    });
  });
});

