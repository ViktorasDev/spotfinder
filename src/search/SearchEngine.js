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
     * Collect visible text nodes, filtering out UI and skipped elements
     */
    collectTextNodes(skipSelectors) {
        const textNodes = [];
        const walker = document.createTreeWalker(
            getRoot(),
            NodeFilter.SHOW_TEXT,
            {
                acceptNode: (node) => {
                    if (this.container.contains(node) || this.overlay.contains(node)) {
                        return NodeFilter.FILTER_REJECT;
                    }
                    const parent = node.parentElement;
                    if (!parent || !isVisible(parent)) {
                        return NodeFilter.FILTER_REJECT;
                    }
                    if (skipSelectors && shouldSkipElement(parent, skipSelectors)) {
                        return NodeFilter.FILTER_REJECT;
                    }
                    const tagName = (parent.tagName || '').toLowerCase();
                    if (['script', 'style', 'noscript', 'template'].includes(tagName)) {
                        return NodeFilter.FILTER_REJECT;
                    }
                    return NodeFilter.FILTER_ACCEPT;
                }
            }
        );

        let node;
        while ((node = walker.nextNode())) {
            textNodes.push(node);
        }
        return textNodes;
    }

    /**
     * Find the block-level ancestor of a node (the boundary for cross-node matching)
     */
    getBlockAncestor(node) {
        const blockTags = new Set([
            'div', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
            'li', 'td', 'th', 'blockquote', 'pre', 'section',
            'article', 'header', 'footer', 'main', 'aside',
            'figcaption', 'details', 'summary', 'dt', 'dd'
        ]);
        let el = node.parentElement;
        while (el && el !== document.body && el !== document.documentElement) {
            if (blockTags.has(el.tagName.toLowerCase())) return el;
            el = el.parentElement;
        }
        return document.body || document.documentElement;
    }

    /**
     * Group text nodes by their block-level ancestor
     */
    groupByBlock(textNodes) {
        const groups = new Map();
        for (const node of textNodes) {
            const block = this.getBlockAncestor(node);
            if (!groups.has(block)) groups.set(block, []);
            groups.get(block).push(node);
        }
        return groups;
    }

    /**
     * Map a match range in concatenated text back to individual text node segments
     */
    mapMatchToNodes(nodes, offsets, matchStart, matchLength) {
        const segments = [];
        const matchEnd = matchStart + matchLength;

        for (let i = 0; i < nodes.length; i++) {
            const nodeStart = offsets[i];
            const nodeEnd = nodeStart + nodes[i].textContent.length;

            // No overlap
            if (nodeEnd <= matchStart || nodeStart >= matchEnd) continue;

            const segStart = Math.max(0, matchStart - nodeStart);
            const segEnd = Math.min(nodes[i].textContent.length, matchEnd - nodeStart);

            segments.push({
                node: nodes[i],
                index: segStart,
                length: segEnd - segStart,
                text: nodes[i].textContent.substring(segStart, segEnd)
            });
        }
        return segments;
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
        const textNodes = this.collectTextNodes(skipSelectors);

        if (useGlob) {
            // For glob patterns, search across concatenated text within block elements
            const groups = this.groupByBlock(textNodes);

            for (const [, nodes] of groups) {
                // Build concatenated text and offset map
                const offsets = [];
                let concat = '';
                for (const node of nodes) {
                    offsets.push(concat.length);
                    concat += node.textContent;
                }

                globRegex.lastIndex = 0;
                let match;
                while ((match = globRegex.exec(concat)) !== null) {
                    const matchText = match[0];
                    if (!shouldExcludeMatch(concat, match.index, matchText.length, excludePatterns)) {
                        // Map back to individual text node segments
                        const segments = this.mapMatchToNodes(nodes, offsets, match.index, matchText.length);
                        // Tag all segments with a group ID so they're treated as one match
                        const groupId = `glob-${matches.length}`;
                        for (const seg of segments) {
                            seg.groupId = groupId;
                            seg.fullText = matchText;
                            matches.push(seg);
                        }
                    }
                    if (match[0].length === 0) {
                        globRegex.lastIndex++;
                    }
                }
            }
        } else {
            // Simple text matching - per text node is fine
            for (const node of textNodes) {
                const text = node.textContent;
                const lowerText = text.toLowerCase();
                let startIndex = 0;
                while (true) {
                    const index = lowerText.indexOf(queryLower, startIndex);
                    if (index === -1) break;

                    const matchText = text.substring(index, index + queryLower.length);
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

