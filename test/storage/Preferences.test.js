/**
 * Preferences tests
 */

import { Preferences } from '../../src/storage/Preferences.js';
import { createTestEnvironment, cleanupTestEnvironment } from '../utils/test-helpers.js';

describe('Preferences', () => {
  let preferences;

  beforeEach(() => {
    createTestEnvironment('<div></div>');
    preferences = new Preferences();
    global.localStorage.clear();
  });

  afterEach(() => {
    cleanupTestEnvironment();
  });

  describe('saveExclude', () => {
    test('saves exclude patterns to localStorage', () => {
      preferences.saveExclude('word1, word2');
      
      expect(global.localStorage.setItem).toHaveBeenCalledWith(
        'spotfinder-exclude',
        'word1, word2'
      );
    });

    test('handles storage errors gracefully', () => {
      global.localStorage.setItem.mockImplementationOnce(() => {
        throw new Error('Storage error');
      });

      expect(() => preferences.saveExclude('test')).not.toThrow();
    });
  });

  describe('saveSelectors', () => {
    test('saves selectors to localStorage', () => {
      preferences.saveSelectors('header, .sidebar');
      
      expect(global.localStorage.setItem).toHaveBeenCalledWith(
        'spotfinder-selectors',
        'header, .sidebar'
      );
    });

    test('handles storage errors gracefully', () => {
      global.localStorage.setItem.mockImplementationOnce(() => {
        throw new Error('Storage error');
      });

      expect(() => preferences.saveSelectors('test')).not.toThrow();
    });
  });

  describe('save', () => {
    test('saves both exclude and selectors', () => {
      preferences.save('word1, word2', 'header, .sidebar');
      
      expect(global.localStorage.setItem).toHaveBeenCalledWith(
        'spotfinder-exclude',
        'word1, word2'
      );
      expect(global.localStorage.setItem).toHaveBeenCalledWith(
        'spotfinder-selectors',
        'header, .sidebar'
      );
    });
  });

  describe('loadExclude', () => {
    test('loads exclude patterns from localStorage', () => {
      global.localStorage.getItem.mockReturnValue('word1, word2');
      
      const result = preferences.loadExclude();
      
      expect(result).toBe('word1, word2');
      expect(global.localStorage.getItem).toHaveBeenCalledWith('spotfinder-exclude');
    });

    test('returns empty string when not found', () => {
      global.localStorage.getItem.mockReturnValue(null);
      
      const result = preferences.loadExclude();
      
      expect(result).toBe('');
    });

    test('handles storage errors gracefully', () => {
      global.localStorage.getItem.mockImplementationOnce(() => {
        throw new Error('Storage error');
      });

      expect(() => {
        const result = preferences.loadExclude();
        expect(result).toBe('');
      }).not.toThrow();
    });
  });

  describe('loadSelectors', () => {
    test('loads selectors from localStorage', () => {
      global.localStorage.getItem.mockReturnValue('header, .sidebar');
      
      const result = preferences.loadSelectors();
      
      expect(result).toBe('header, .sidebar');
      expect(global.localStorage.getItem).toHaveBeenCalledWith('spotfinder-selectors');
    });

    test('returns empty string when not found', () => {
      global.localStorage.getItem.mockReturnValue(null);
      
      const result = preferences.loadSelectors();
      
      expect(result).toBe('');
    });

    test('handles storage errors gracefully', () => {
      global.localStorage.getItem.mockImplementationOnce(() => {
        throw new Error('Storage error');
      });

      expect(() => {
        const result = preferences.loadSelectors();
        expect(result).toBe('');
      }).not.toThrow();
    });
  });

  describe('load', () => {
    test('loads all preferences', () => {
      global.localStorage.getItem
        .mockReturnValueOnce('word1, word2')
        .mockReturnValueOnce('header, .sidebar');
      
      const result = preferences.load();
      
      expect(result).toEqual({
        exclude: 'word1, word2',
        selectors: 'header, .sidebar'
      });
    });

    test('returns empty strings when preferences not found', () => {
      global.localStorage.getItem.mockReturnValue(null);
      
      const result = preferences.load();
      
      expect(result).toEqual({
        exclude: '',
        selectors: ''
      });
    });
  });
});

