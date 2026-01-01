/**
 * Highlighter - Handles highlighting matches on the page
 */

import { createHTMLElement, getRoot } from '../utils/document.js';

export class Highlighter {
    constructor(docType) {
        this.docType = docType;
    }

    /**
     * Highlight all matches
     */
    highlightMatches(matches) {
        // Group matches by node (reverse order to preserve indices)
        const nodeMatches = new Map();
        matches.forEach((match, idx) => {
            if (!nodeMatches.has(match.node)) {
                nodeMatches.set(match.node, []);
            }
            nodeMatches.get(match.node).push({ ...match, idx });
        });

        // Process each node
        nodeMatches.forEach((nodeMatchList, node) => {
            // Sort by index descending to preserve positions
            nodeMatchList.sort((a, b) => b.index - a.index);

            const parent = node.parentNode;
            if (!parent) return;

            const text = node.textContent;
            const fragments = [];
            let lastIndex = text.length;

            nodeMatchList.forEach((match) => {
                // Text after match
                if (match.index + match.length < lastIndex) {
                    fragments.unshift(document.createTextNode(text.substring(match.index + match.length, lastIndex)));
                }

                // The match itself
                const mark = createHTMLElement('mark', this.docType);
                mark.className = 'spotfind-highlight';
                mark.dataset.spotfindIndex = match.idx;
                mark.textContent = text.substring(match.index, match.index + match.length);
                fragments.unshift(mark);

                lastIndex = match.index;
            });

            // Text before first match
            if (lastIndex > 0) {
                fragments.unshift(document.createTextNode(text.substring(0, lastIndex)));
            }

            // Replace original node with fragments
            const wrapper = document.createDocumentFragment();
            fragments.forEach((f) => wrapper.appendChild(f));
            parent.replaceChild(wrapper, node);

            // Update match references to point to new mark elements
            nodeMatchList.forEach((match) => {
                const mark = document.querySelector(`mark.spotfind-highlight[data-spotfind-index="${match.idx}"]`);
                if (mark) {
                    matches[match.idx].element = mark;
                }
            });
        });
    }

    /**
     * Clear all highlights
     */
    clearHighlights() {
        const marks = document.querySelectorAll('mark.spotfind-highlight');
        marks.forEach((mark) => {
            try {
                if (mark.parentNode) {
                    const text = document.createTextNode(mark.textContent);
                    mark.parentNode.replaceChild(text, mark);
                }
            } catch (e) {
                // Node may have been removed by another operation
            }
        });

        // Normalize text nodes
        try {
            getRoot().normalize();
        } catch (e) {
            // Ignore errors
        }
    }

    /**
     * Update current highlight
     */
    updateCurrentHighlight(matches, currentIndex) {
        // Remove previous current highlight
        document.querySelectorAll('.spotfind-highlight-current').forEach((el) => {
            el.classList.remove('spotfind-highlight-current');
        });

        // Add current highlight
        if (currentIndex >= 0 && matches[currentIndex]?.element) {
            matches[currentIndex].element.classList.add('spotfind-highlight-current');
        }
    }

    /**
     * Scroll to current match
     */
    scrollToCurrentMatch(matches, currentIndex) {
        if (currentIndex >= 0 && matches[currentIndex]?.element) {
            matches[currentIndex].element.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });
        }
    }
}

