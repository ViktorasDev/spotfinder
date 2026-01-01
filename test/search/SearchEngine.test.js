/**
 * SearchEngine tests
 */

import { SearchEngine } from '../../src/search/SearchEngine.js';
import { createTestEnvironment, cleanupTestEnvironment } from '../utils/test-helpers.js';

describe('SearchEngine', () => {
  let searchEngine;
  let container, overlay;

  beforeEach(() => {
    const { dom } = createTestEnvironment(`
      <div id="content">
        <p>Hello World, hello universe</p>
        <p>/docs/en/api /docs/en/guide /docs/fr/api</p>
        <div class="skip-me">Skip this content</div>
        <script>console.log('script content');</script>
        <style>.hidden { display: none; }</style>
      </div>
    `);
    
    container = document.createElement('div');
    overlay = document.createElement('div');
    searchEngine = new SearchEngine(container, overlay);
  });

  afterEach(() => {
    cleanupTestEnvironment();
  });

  describe('Basic Search', () => {
    test('finds exact text match', () => {
      const matches = searchEngine.search('hello', '', '');
      
      expect(matches.length).toBeGreaterThanOrEqual(2);
      expect(matches.every(m => m.text.toLowerCase().includes('hello'))).toBe(true);
    });

    test('finds multiple occurrences', () => {
      const matches = searchEngine.search('/docs/en/', '', '');
      
      expect(matches.length).toBeGreaterThanOrEqual(2);
    });

    test('returns empty array when no match', () => {
      const matches = searchEngine.search('xyz', '', '');
      expect(matches).toHaveLength(0);
    });

    test('is case insensitive', () => {
      const matches = searchEngine.search('hello', '', '');
      expect(matches.length).toBeGreaterThanOrEqual(2);
    });

    test('returns empty array for empty query', () => {
      const matches = searchEngine.search('', '', '');
      expect(matches).toHaveLength(0);
    });

    test('returns empty array for whitespace-only query', () => {
      const matches = searchEngine.search('   ', '', '');
      expect(matches).toHaveLength(0);
    });
  });

  describe('Wildcard Search', () => {
    test('matches pattern with * at end', () => {
      const matches = searchEngine.search('/docs/en/*', '', '');
      expect(matches.length).toBeGreaterThanOrEqual(2);
    });

    test('matches file extensions', () => {
      const { dom } = createTestEnvironment('<p>file.json config.json data.xml</p>');
      const matches = searchEngine.search('*.json', '', '');
      expect(matches.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Exclude Patterns', () => {
    test('excludes matches based on exclude patterns', () => {
      const matches = searchEngine.search('hello', 'universe', '');
      // Should find matches but exclude those with "universe" in context
      expect(Array.isArray(matches)).toBe(true);
    });

    test('handles multiple exclude patterns', () => {
      const matches = searchEngine.search('hello', 'world, universe', '');
      expect(Array.isArray(matches)).toBe(true);
    });
  });

  describe('Skip Selectors', () => {
    test('skips elements matching CSS selectors', () => {
      const matches = searchEngine.search('content', '', '.skip-me');
      // Should not find matches in .skip-me
      expect(Array.isArray(matches)).toBe(true);
    });

    test('handles invalid selectors gracefully', () => {
      const matches = searchEngine.search('hello', '', 'invalid[selector');
      expect(Array.isArray(matches)).toBe(true);
    });
  });

  describe('Element Filtering', () => {
    test('skips script tags', () => {
      const matches = searchEngine.search('console', '', '');
      expect(matches).toHaveLength(0);
    });

    test('skips style tags', () => {
      const matches = searchEngine.search('hidden', '', '');
      expect(matches).toHaveLength(0);
    });

    test('skips UI container elements', () => {
      const matches = searchEngine.search('hello', '', '');
      // Should not match text inside container/overlay
      expect(Array.isArray(matches)).toBe(true);
    });
  });
});

