/**
 * DOM utilities tests
 */

import { jest } from '@jest/globals';
import { isVisible, shouldSkipElement, debounce } from '../../src/utils/dom.js';
import { createTestEnvironment, cleanupTestEnvironment } from './test-helpers.js';

describe('DOM Utilities', () => {
  beforeEach(() => {
    createTestEnvironment(`
      <div id="visible">Visible content</div>
      <div id="hidden" style="display: none;">Hidden content</div>
      <div id="invisible" style="visibility: hidden;">Invisible content</div>
      <div id="transparent" style="opacity: 0;">Transparent content</div>
      <div class="parent">
        <div class="child">Child content</div>
      </div>
    `);
  });

  afterEach(() => {
    cleanupTestEnvironment();
  });

  describe('isVisible', () => {
    test('returns true for visible element', () => {
      const element = document.getElementById('visible');
      expect(isVisible(element)).toBe(true);
    });

    test('returns false for hidden element', () => {
      const element = document.getElementById('hidden');
      expect(isVisible(element)).toBe(false);
    });

    test('returns false for invisible element', () => {
      const element = document.getElementById('invisible');
      expect(isVisible(element)).toBe(false);
    });

    test('returns false for transparent element', () => {
      const element = document.getElementById('transparent');
      expect(isVisible(element)).toBe(false);
    });
  });

  describe('shouldSkipElement', () => {
    test('returns false when no selectors provided', () => {
      const element = document.querySelector('.child');
      expect(shouldSkipElement(element, '')).toBe(false);
      expect(shouldSkipElement(element, null)).toBe(false);
      expect(shouldSkipElement(element, undefined)).toBe(false);
    });

    test('returns true when element matches selector', () => {
      const element = document.querySelector('.child');
      expect(shouldSkipElement(element, '.parent')).toBe(true);
    });

    test('returns false when element does not match selector', () => {
      const element = document.getElementById('visible');
      expect(shouldSkipElement(element, '.other-class')).toBe(false);
    });

    test('handles invalid selectors gracefully', () => {
      const element = document.getElementById('visible');
      expect(() => {
        const result = shouldSkipElement(element, 'invalid[selector');
        expect(result).toBe(false);
      }).not.toThrow();
    });

    test('checks closest ancestor', () => {
      const element = document.querySelector('.child');
      expect(shouldSkipElement(element, '.parent')).toBe(true);
    });
  });

  describe('debounce', () => {
    jest.useFakeTimers();

    test('delays function execution', () => {
      const func = jest.fn();
      const debounced = debounce(func, 100);

      debounced();
      expect(func).not.toHaveBeenCalled();

      jest.advanceTimersByTime(100);
      expect(func).toHaveBeenCalledTimes(1);
    });

    test('cancels previous call when called again', () => {
      const func = jest.fn();
      const debounced = debounce(func, 100);

      debounced();
      debounced();
      debounced();

      jest.advanceTimersByTime(100);
      expect(func).toHaveBeenCalledTimes(1);
    });

    test('passes arguments correctly', () => {
      const func = jest.fn();
      const debounced = debounce(func, 100);

      debounced('arg1', 'arg2');

      jest.advanceTimersByTime(100);
      expect(func).toHaveBeenCalledWith('arg1', 'arg2');
    });

    afterEach(() => {
      jest.useRealTimers();
    });
  });
});

