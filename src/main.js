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

    // Prevent multiple injections (per-frame)
    if (window.__spotfinderLoaded) return;
    window.__spotfinderLoaded = true;

    const isTopFrame = window.top === window.self;

    // Intercept Ctrl/Cmd+F in capture phase on window — fires before any page
    // script listener regardless of where in the DOM it was registered.
    // This runs in every frame (top + iframes); subframes relay to the top frame.
    window.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'f' || e.key === 'F')) {
            e.preventDefault();
            e.stopImmediatePropagation();
            if (isTopFrame) {
                open();
            } else {
                try { window.top.postMessage({ __spotfinder: true, action: 'open' }, '*'); } catch (_) {}
            }
            return;
        }

        if (!isTopFrame) return;
        if (!uiManager || !uiManager.getIsOpen()) return;

        // Escape to close
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            close();
            return;
        }

        // Enter for next, Shift+Enter for prev
        if (e.key === 'Enter' && document.activeElement === uiManager.elements.searchInput) {
            e.preventDefault();
            const query = uiManager.getQuery();
            if (query) {
                preferences.addToHistory(query);
            }
            if (e.shiftKey) {
                goToPrev();
            } else {
                goToNext();
            }
        }
    }, true);

    // Subframes only need the keydown relay — stop here.
    if (!isTopFrame) return;

    // ── Top frame only ────────────────────────────────────────────────────────

    // Open SpotFinder when an iframe relays the shortcut via postMessage.
    window.addEventListener('message', (e) => {
        const d = e.data;
        if (d && d.__spotfinder === true && d.action === 'open') open();
    });

    const docType = detectDocumentType();

    const preferences = new Preferences();
    const highlighter = new Highlighter(docType);
    const navigator = new Navigator(highlighter);

    let searchEngine;
    let uiManager;
    let matches = [];
    let allSegments = [];

    function performSearch() {
        if (!uiManager || !searchEngine) return;

        highlighter.clearHighlights();
        matches = [];
        allSegments = [];
        navigator.reset();

        const query = uiManager.getQuery();
        if (!query) {
            uiManager.updateCount(matches, navigator.getCurrentIndex());
            return;
        }

        const excludePatterns = uiManager.getExcludePatterns();
        const skipSelectors = uiManager.getSkipSelectors();

        allSegments = searchEngine.search(query, excludePatterns, skipSelectors);

        const seenGroups = new Set();
        for (const seg of allSegments) {
            if (seg.groupId) {
                if (!seenGroups.has(seg.groupId)) {
                    seenGroups.add(seg.groupId);
                    matches.push(seg);
                }
            } else {
                matches.push(seg);
            }
        }

        if (allSegments.length > 0) {
            highlighter.highlightMatches(allSegments);
            navigator.goToFirst(matches);
        }

        uiManager.updateCount(matches, navigator.getCurrentIndex());
        preferences.save(excludePatterns, skipSelectors);
    }

    function goToNext() {
        const newIndex = navigator.goToNext(matches);
        uiManager.updateCount(matches, newIndex);
    }

    function goToPrev() {
        const newIndex = navigator.goToPrev(matches);
        uiManager.updateCount(matches, newIndex);
    }

    function copyAllMatches() {
        if (matches.length === 0) return;
        const texts = [...new Set(matches.map(m => m.text))];
        window.navigator.clipboard.writeText(texts.join('\n')).then(() => {
            uiManager.showCopyFeedback(true);
        }).catch(() => {
            uiManager.showCopyFeedback(false);
        });
    }

    function open() {
        if (!uiManager) return;
        ensureUI();
        uiManager.open();
    }

    function close() {
        if (!uiManager) return;
        uiManager.close();
        highlighter.clearHighlights();
        matches = [];
        allSegments = [];
        navigator.reset();
    }

    // Close when switching browser tabs
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && uiManager && uiManager.getIsOpen()) close();
    });

    // Close when window loses focus (e.g. Alt+Tab)
    window.addEventListener('blur', () => {
        if (uiManager && uiManager.getIsOpen()) close();
    });

    uiManager = new UIManager(docType, {
        onSearch: performSearch,
        onNext: goToNext,
        onPrev: goToPrev,
        onCopy: copyAllMatches,
        onClose: close,
        onShowHistory: (scope) => {
            const s = scope || uiManager.historyScope || 'page';
            preferences.ready().then(() => {
                const history = preferences.getHistory(s);
                uiManager.showHistory(history);
            });
        },
        onRemoveHistory: (query, scope) => {
            const s = scope || uiManager.historyScope || 'page';
            preferences.removeFromHistory(query, s);
            uiManager.showHistory(preferences.getHistory(s));
        },
        onClearHistory: (scope) => {
            const s = scope || uiManager.historyScope || 'page';
            preferences.clearHistory(s);
            uiManager.showHistory(preferences.getHistory(s));
        }
    });

    function ensureUI() {
        if (!uiManager.elements.container) {
            uiManager.createUI();
            navigator.setUIManager(uiManager);

            searchEngine = new SearchEngine(
                uiManager.elements.container,
                uiManager.elements.overlay
            );

            const prefs = preferences.load();
            uiManager.elements.excludeInput.value = prefs.exclude;
            uiManager.elements.selectorsInput.value = prefs.selectors;
        }
    }
})();
