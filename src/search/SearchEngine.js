/**
 * Search Engine - Handles text searching logic
 */

import { getRoot } from '../utils/document.js';
import { isVisible, shouldSkipElement } from '../utils/dom.js';
import { globToRegex, isGlobPattern, parseExcludePatterns, shouldExcludeMatch } from '../utils/patterns.js';

export class SearchEngine {
    constructor(container, overlay) {
        this.container = container;
        this.overlay = overlay;
    }

    /**
     * Perform search and return matches
     */
    search(query, excludePatternsStr, skipSelectors) {
        const matches = [];
        const queryLower = query.trim().toLowerCase();

        if (!queryLower) {
            return matches;
        }

        const excludePatterns = parseExcludePatterns(excludePatternsStr);
        const useGlob = isGlobPattern(queryLower);
        const globRegex = useGlob ? globToRegex(queryLower) : null;

        // Get all text nodes
        const walker = document.createTreeWalker(
            getRoot(),
            NodeFilter.SHOW_TEXT,
            {
                acceptNode: (node) => {
                    // Skip our UI
                    if (this.container.contains(node) || this.overlay.contains(node)) {
                        return NodeFilter.FILTER_REJECT;
                    }
                    // Skip hidden elements
                    const parent = node.parentElement;
                    if (!parent || !isVisible(parent)) {
                        return NodeFilter.FILTER_REJECT;
                    }
                    // Skip elements matching exclude selectors
                    if (skipSelectors && shouldSkipElement(parent, skipSelectors)) {
                        return NodeFilter.FILTER_REJECT;
                    }
                    // Skip script/style tags
                    const tagName = (parent.tagName || '').toLowerCase();
                    if (['script', 'style', 'noscript', 'template'].includes(tagName)) {
                        return NodeFilter.FILTER_REJECT;
                    }
                    return NodeFilter.FILTER_ACCEPT;
                }
            }
        );

        // Find matches
        let node;
        while ((node = walker.nextNode())) {
            const text = node.textContent;
            const lowerText = text.toLowerCase();

            if (useGlob) {
                // Glob/regex matching
                globRegex.lastIndex = 0; // Reset regex state
                let match;
                while ((match = globRegex.exec(text)) !== null) {
                    const index = match.index;
                    const matchText = match[0];

                    // Check exclude patterns
                    if (!shouldExcludeMatch(text, index, matchText.length, excludePatterns)) {
                        matches.push({
                            node,
                            index,
                            length: matchText.length,
                            text: matchText
                        });
                    }

                    // Prevent infinite loop on zero-length matches
                    if (match[0].length === 0) {
                        globRegex.lastIndex++;
                    }
                }
            } else {
                // Simple text matching
                let startIndex = 0;
                while (true) {
                    const index = lowerText.indexOf(queryLower, startIndex);
                    if (index === -1) break;

                    const matchText = text.substring(index, index + queryLower.length);

                    // Check exclude patterns
                    if (!shouldExcludeMatch(text, index, queryLower.length, excludePatterns)) {
                        matches.push({
                            node,
                            index,
                            length: queryLower.length,
                            text: matchText
                        });
                    }

                    startIndex = index + 1;
                }
            }
        }

        return matches;
    }
}

