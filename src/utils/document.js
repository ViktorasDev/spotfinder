/**
 * Document type detection and utilities
 */

export const HTML_NS = 'http://www.w3.org/1999/xhtml';

/**
 * Detect document type
 */
export function detectDocumentType() {
    const isXML = document.contentType && document.contentType.includes('xml');
    const isJSON = document.contentType && document.contentType.includes('json');
    return {
        isXML,
        isJSON,
        isSpecialDoc: isXML || isJSON
    };
}

/**
 * Get the root element to append UI to
 */
export function getRoot() {
    return document.body || document.documentElement;
}

/**
 * Create HTML element (works in XML docs too)
 */
export function createHTMLElement(tag, docType) {
    if (docType.isSpecialDoc) {
        return document.createElementNS(HTML_NS, tag);
    }
    return document.createElement(tag);
}

