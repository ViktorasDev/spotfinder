/**
 * Document utilities tests
 */

import { detectDocumentType, getRoot, createHTMLElement } from '../../src/utils/document.js';
import { createTestEnvironment, cleanupTestEnvironment } from './test-helpers.js';

describe('Document Utilities', () => {
  beforeEach(() => {
    createTestEnvironment('<div>Test content</div>');
  });

  afterEach(() => {
    cleanupTestEnvironment();
  });

  describe('detectDocumentType', () => {
    test('detects HTML document', () => {
      const docType = detectDocumentType();
      expect(docType.isXML).toBe(false);
      expect(docType.isJSON).toBe(false);
      expect(docType.isSpecialDoc).toBe(false);
    });

    test('detects XML document', async () => {
      const jsdom = await import('jsdom');
      const { JSDOM } = jsdom;
      const dom = new JSDOM('<?xml version="1.0"?><root></root>', {
        contentType: 'application/xml'
      });
      global.document = dom.window.document;
      global.document.contentType = 'application/xml';

      const docType = detectDocumentType();
      expect(docType.isXML).toBe(true);
      expect(docType.isSpecialDoc).toBe(true);
    });

    test('detects JSON document', async () => {
      const jsdom = await import('jsdom');
      const { JSDOM } = jsdom;
      const dom = new JSDOM('{}', {
        contentType: 'application/json'
      });
      global.document = dom.window.document;
      global.document.contentType = 'application/json';

      const docType = detectDocumentType();
      expect(docType.isJSON).toBe(true);
      expect(docType.isSpecialDoc).toBe(true);
    });
  });

  describe('getRoot', () => {
    test('returns body when available', () => {
      const root = getRoot();
      expect(root).toBe(document.body);
    });

    test('returns documentElement when body not available', () => {
      // Mock scenario where body doesn't exist
      const originalBody = document.body;
      Object.defineProperty(document, 'body', {
        value: null,
        writable: true
      });

      const root = getRoot();
      expect(root).toBe(document.documentElement);

      // Restore
      Object.defineProperty(document, 'body', {
        value: originalBody,
        writable: true
      });
    });
  });

  describe('createHTMLElement', () => {
    test('creates regular element for HTML documents', () => {
      const docType = { isSpecialDoc: false };
      const element = createHTMLElement('div', docType);
      
      expect(element.tagName).toBe('DIV');
      expect(element.namespaceURI).toBeNull();
    });

    test('creates namespaced element for XML documents', () => {
      const docType = { isSpecialDoc: true };
      const element = createHTMLElement('div', docType);
      
      expect(element.tagName).toBe('div');
      expect(element.namespaceURI).toBe('http://www.w3.org/1999/xhtml');
    });
  });
});

