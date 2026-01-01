/**
 * Test helpers for SpotFinder tests
 */

import { jest } from '@jest/globals';
import { JSDOM } from 'jsdom';

/**
 * Create a test DOM environment
 */
export function createTestEnvironment(htmlContent) {
  const dom = new JSDOM(`<!DOCTYPE html><html><body>${htmlContent}</body></html>`, {
    url: 'http://localhost',
    contentType: 'text/html',
  });

  global.window = dom.window;
  global.document = dom.window.document;
  global.navigator = dom.window.navigator;
  global.NodeFilter = dom.window.NodeFilter;

  // Mock clipboard API
  let clipboardContent = '';
  global.navigator.clipboard = {
    writeText: jest.fn((text) => {
      clipboardContent = text;
      return Promise.resolve();
    }),
    readText: () => Promise.resolve(clipboardContent),
  };

  // Mock localStorage
  const storage = {};
  global.localStorage = {
    getItem: jest.fn((key) => storage[key] || null),
    setItem: jest.fn((key, value) => {
      storage[key] = value;
    }),
    removeItem: jest.fn((key) => {
      delete storage[key];
    }),
    clear: jest.fn(() => {
      Object.keys(storage).forEach(key => delete storage[key]);
    }),
  };

  return { 
    dom, 
    getClipboard: () => clipboardContent,
    clearStorage: () => {
      Object.keys(storage).forEach(key => delete storage[key]);
    }
  };
}

/**
 * Clean up test environment
 */
export function cleanupTestEnvironment() {
  delete global.window;
  delete global.document;
  delete global.navigator;
  delete global.NodeFilter;
  delete global.localStorage;
}

