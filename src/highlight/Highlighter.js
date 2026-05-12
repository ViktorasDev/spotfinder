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
                if (match.groupId) mark.dataset.spotfindGroup = match.groupId;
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
     * Update current highlight (highlights all segments of a grouped match)
     */
    updateCurrentHighlight(matches, currentIndex) {
        // Remove previous current highlight
        document.querySelectorAll('.spotfind-highlight-current').forEach((el) => {
            el.classList.remove('spotfind-highlight-current');
        });

        if (currentIndex < 0 || !matches[currentIndex]) return;

        const current = matches[currentIndex];
        if (current.groupId) {
            // Highlight all marks that belong to this group
            document.querySelectorAll(`mark.spotfind-highlight[data-spotfind-group="${current.groupId}"]`).forEach((el) => {
                el.classList.add('spotfind-highlight-current');
            });
        } else if (current.element) {
            current.element.classList.add('spotfind-highlight-current');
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

    /**
     * Calculate optimal popup position to avoid hiding the match
     * @param {Element} element - The match element
     * @param {DOMRect} popupRect - The popup's bounding rectangle
     * @returns {'top' | 'bottom' | null} - Recommended popup position, or null if no change needed
     */
    getOptimalPopupPosition(element, popupRect) {
        if (!element || !popupRect) return null;

        const viewportHeight = window.innerHeight;

        // After scrollIntoView({ block: 'center' }), element will be centered in viewport
        const predictedCenter = viewportHeight / 2;

        // Popup at top: starts at 15% from top
        const topPopupBottom = viewportHeight * 0.15 + popupRect.height;

        // Popup at bottom: ends at 15% from bottom
        const bottomPopupTop = viewportHeight * 0.85 - popupRect.height;

        // If centered element would overlap with top-positioned popup -> move to bottom
        if (predictedCenter < topPopupBottom) {
            return 'bottom';
        }

        // If centered element would overlap with bottom-positioned popup -> move to top
        if (predictedCenter > bottomPopupTop) {
            return 'top';
        }

        // No overlap expected
        return null;
    }
}

