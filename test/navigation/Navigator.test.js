/**
 * Navigator tests
 */

import { jest } from '@jest/globals';
import { Navigator } from '../../src/navigation/Navigator.js';

describe('Navigator', () => {
  let navigator;
  let mockHighlighter;

  beforeEach(() => {
    mockHighlighter = {
      updateCurrentHighlight: jest.fn(),
      scrollToCurrentMatch: jest.fn(),
    };
    navigator = new Navigator(mockHighlighter);
  });

  describe('goToNext', () => {
    test('navigates to next match', () => {
      const matches = [
        { element: document.createElement('span') },
        { element: document.createElement('span') },
        { element: document.createElement('span') },
      ];

      const index = navigator.goToNext(matches);

      expect(index).toBe(0);
      expect(mockHighlighter.updateCurrentHighlight).toHaveBeenCalledWith(matches, 0);
      expect(mockHighlighter.scrollToCurrentMatch).toHaveBeenCalledWith(matches, 0);
    });

    test('wraps around to first match', () => {
      const matches = [
        { element: document.createElement('span') },
        { element: document.createElement('span') },
      ];

      navigator.goToNext(matches); // index 0
      const index = navigator.goToNext(matches); // index 1
      const wrappedIndex = navigator.goToNext(matches); // wraps to 0

      expect(wrappedIndex).toBe(0);
    });

    test('returns undefined for empty matches', () => {
      const index = navigator.goToNext([]);
      expect(index).toBeUndefined();
      expect(mockHighlighter.updateCurrentHighlight).not.toHaveBeenCalled();
    });
  });

  describe('goToPrev', () => {
    test('navigates to previous match', () => {
      const matches = [
        { element: document.createElement('span') },
        { element: document.createElement('span') },
        { element: document.createElement('span') },
      ];

      navigator.goToNext(matches); // index 0
      navigator.goToNext(matches); // index 1
      const index = navigator.goToPrev(matches); // back to 0

      expect(index).toBe(0);
      expect(mockHighlighter.updateCurrentHighlight).toHaveBeenCalled();
    });

    test('wraps around to last match', () => {
      const matches = [
        { element: document.createElement('span') },
        { element: document.createElement('span') },
      ];

      const index = navigator.goToPrev(matches); // wraps to index 1

      expect(index).toBe(1);
    });

    test('returns undefined for empty matches', () => {
      const index = navigator.goToPrev([]);
      expect(index).toBeUndefined();
      expect(mockHighlighter.updateCurrentHighlight).not.toHaveBeenCalled();
    });
  });

  describe('goToFirst', () => {
    test('navigates to first match', () => {
      const matches = [
        { element: document.createElement('span') },
        { element: document.createElement('span') },
      ];

      const index = navigator.goToFirst(matches);

      expect(index).toBe(0);
      expect(mockHighlighter.updateCurrentHighlight).toHaveBeenCalledWith(matches, 0);
      expect(mockHighlighter.scrollToCurrentMatch).toHaveBeenCalledWith(matches, 0);
    });

    test('returns undefined for empty matches', () => {
      const index = navigator.goToFirst([]);
      expect(index).toBeUndefined();
      expect(mockHighlighter.updateCurrentHighlight).not.toHaveBeenCalled();
    });
  });

  describe('reset', () => {
    test('resets current index to -1', () => {
      const matches = [{ element: document.createElement('span') }];
      navigator.goToNext(matches);
      
      navigator.reset();
      
      expect(navigator.getCurrentIndex()).toBe(-1);
    });
  });

  describe('getCurrentIndex', () => {
    test('returns current index', () => {
      expect(navigator.getCurrentIndex()).toBe(-1);
      
      const matches = [{ element: document.createElement('span') }];
      navigator.goToNext(matches);
      
      expect(navigator.getCurrentIndex()).toBe(0);
    });
  });
});

