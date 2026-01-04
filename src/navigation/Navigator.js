/**
 * Navigator - Handles navigation between matches
 */

export class Navigator {
    constructor(highlighter) {
        this.highlighter = highlighter;
        this.uiManager = null;
        this.currentIndex = -1;
    }

    /**
     * Set UIManager reference for popup repositioning
     */
    setUIManager(uiManager) {
        this.uiManager = uiManager;
    }

    /**
     * Reposition popup if needed before scrolling to match
     */
    repositionPopupIfNeeded(matches, index) {
        if (!this.uiManager || index < 0 || !matches[index]?.element) return;

        const popupRect = this.uiManager.getPopupRect();
        if (!popupRect) return;

        const optimalPosition = this.highlighter.getOptimalPopupPosition(
            matches[index].element,
            popupRect
        );

        if (optimalPosition === 'bottom') {
            this.uiManager.moveToBottom();
        } else if (optimalPosition === 'top') {
            this.uiManager.moveToTop();
        }
    }

    /**
     * Navigate to next match
     */
    goToNext(matches) {
        if (matches.length === 0) return;
        this.currentIndex = (this.currentIndex + 1) % matches.length;
        this.repositionPopupIfNeeded(matches, this.currentIndex);
        this.highlighter.updateCurrentHighlight(matches, this.currentIndex);
        this.highlighter.scrollToCurrentMatch(matches, this.currentIndex);
        return this.currentIndex;
    }

    /**
     * Navigate to previous match
     */
    goToPrev(matches) {
        if (matches.length === 0) return;
        this.currentIndex = (this.currentIndex - 1 + matches.length) % matches.length;
        this.repositionPopupIfNeeded(matches, this.currentIndex);
        this.highlighter.updateCurrentHighlight(matches, this.currentIndex);
        this.highlighter.scrollToCurrentMatch(matches, this.currentIndex);
        return this.currentIndex;
    }

    /**
     * Navigate to first match
     */
    goToFirst(matches) {
        if (matches.length === 0) return;
        this.currentIndex = 0;
        this.repositionPopupIfNeeded(matches, this.currentIndex);
        this.highlighter.updateCurrentHighlight(matches, this.currentIndex);
        this.highlighter.scrollToCurrentMatch(matches, this.currentIndex);
        return this.currentIndex;
    }

    /**
     * Reset navigation
     */
    reset() {
        this.currentIndex = -1;
    }

    /**
     * Get current index
     */
    getCurrentIndex() {
        return this.currentIndex;
    }
}

