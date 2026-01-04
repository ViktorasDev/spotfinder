/**
 * SpotFinder - Main entry point
 * Spotlight-style Find Extension
 */

import { detectDocumentType } from './utils/document.js';
import { UIManager } from './ui/UIManager.js';
import { SearchEngine } from './search/SearchEngine.js';
import { Highlighter } from './highlight/Highlighter.js';
import { Navigator } from './navigation/Navigator.js';
import { Preferences } from './storage/Preferences.js';

(function () {
    'use strict';

    // Prevent multiple injections
    if (window.__spotfinderLoaded) return;
    window.__spotfinderLoaded = true;

    // Detect document type
    const docType = detectDocumentType();

    // Initialize components
    const preferences = new Preferences();
    const highlighter = new Highlighter(docType);
    const navigator = new Navigator(highlighter);

    let searchEngine;
    let uiManager;
    let matches = [];

    /**
     * Perform search
     */
    function performSearch() {
        if (!uiManager || !searchEngine) return;

        highlighter.clearHighlights();
        matches = [];
        navigator.reset();

        const query = uiManager.getQuery();
        if (!query) {
            uiManager.updateCount(matches, navigator.getCurrentIndex());
            return;
        }

        const excludePatterns = uiManager.getExcludePatterns();
        const skipSelectors = uiManager.getSkipSelectors();

        // Perform search
        matches = searchEngine.search(query, excludePatterns, skipSelectors);

        // Highlight all matches
        if (matches.length > 0) {
            highlighter.highlightMatches(matches);
            navigator.goToFirst(matches);
        }

        // Update UI
        uiManager.updateCount(matches, navigator.getCurrentIndex());

        // Save preferences
        preferences.save(excludePatterns, skipSelectors);
    }

    /**
     * Navigate to next match
     */
    function goToNext() {
        const newIndex = navigator.goToNext(matches);
        uiManager.updateCount(matches, newIndex);
    }

    /**
     * Navigate to previous match
     */
    function goToPrev() {
        const newIndex = navigator.goToPrev(matches);
        uiManager.updateCount(matches, newIndex);
    }

    /**
     * Copy all matches to clipboard
     */
    function copyAllMatches() {
        if (matches.length === 0) return;

        // Get unique match texts and join with newlines
        const texts = [...new Set(matches.map(m => m.text))];
        const content = texts.join('\n');

        window.navigator.clipboard.writeText(content).then(() => {
            uiManager.showCopyFeedback(true);
        }).catch(() => {
            uiManager.showCopyFeedback(false);
        });
    }

    /**
     * Open SpotFinder
     */
    function open() {
        if (!uiManager) return;
        uiManager.open();
    }

    /**
     * Close SpotFinder
     */
    function close() {
        if (!uiManager) return;

        uiManager.close();
        highlighter.clearHighlights();
        matches = [];
        navigator.reset();
    }

    /**
     * Keyboard handling
     */
    document.addEventListener('keydown', (e) => {
        // Cmd+F or Ctrl+F to open
        if ((e.metaKey || e.ctrlKey) && e.key === 'f') {
            e.preventDefault();
            e.stopPropagation();
            open();
            return;
        }

        if (!uiManager || !uiManager.getIsOpen()) return;

        // Escape to close
        if (e.key === 'Escape') {
            e.preventDefault();
            close();
            return;
        }

        // Enter for next, Shift+Enter for prev
        if (e.key === 'Enter' && document.activeElement === uiManager.elements.searchInput) {
            e.preventDefault();
            if (e.shiftKey) {
                goToPrev();
            } else {
                goToNext();
            }
        }
    }, true);

    // Initialize UI (hidden)
    uiManager = new UIManager(docType, {
        onSearch: performSearch,
        onNext: goToNext,
        onPrev: goToPrev,
        onCopy: copyAllMatches,
        onClose: close
    });

    // Create UI elements
    uiManager.createUI();

    // Wire UIManager to Navigator for dynamic popup positioning
    navigator.setUIManager(uiManager);

    searchEngine = new SearchEngine(
        uiManager.elements.container,
        uiManager.elements.overlay
    );

    // Load saved preferences
    const prefs = preferences.load();
    uiManager.elements.excludeInput.value = prefs.exclude;
    uiManager.elements.selectorsInput.value = prefs.selectors;
})();

