/**
 * Navigator - Handles navigation between matches
 */

export class Navigator {
    constructor(highlighter) {
        this.highlighter = highlighter;
        this.currentIndex = -1;
    }

    /**
     * Navigate to next match
     */
    goToNext(matches) {
        if (matches.length === 0) return;
        this.currentIndex = (this.currentIndex + 1) % matches.length;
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

