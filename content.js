// SpotFinder - Spotlight-style Find Extension

(function () {
  'use strict';

  // Prevent multiple injections
  if (window.__spotfinderLoaded) return;
  window.__spotfinderLoaded = true;

  // Detect document type
  const isXML = document.contentType && document.contentType.includes('xml');
  const isJSON = document.contentType && document.contentType.includes('json');
  const isSpecialDoc = isXML || isJSON;
  const HTML_NS = 'http://www.w3.org/1999/xhtml';

  // Helper to create HTML elements (works in XML docs too)
  function createHTMLElement(tag) {
    if (isSpecialDoc) {
      return document.createElementNS(HTML_NS, tag);
    }
    return document.createElement(tag);
  }

  // Get the root element to append UI to
  function getRoot() {
    return document.body || document.documentElement;
  }

  // State
  let isOpen = false;
  let matches = [];
  let currentIndex = -1;
  let searchTimeout = null;

  // DOM elements
  let overlay, container, searchInput, excludeInput, selectorsInput, countDisplay;
  let prevBtn, nextBtn, copyBtn, wildcardModeSelect;

  // Create UI
  function createUI() {
    // Overlay
    overlay = createHTMLElement('div');
    overlay.className = 'spotfind-overlay';
    overlay.addEventListener('click', close);

    // Container - use DOM methods for XML compatibility
    container = createHTMLElement('div');
    container.className = 'spotfind-container';

    // Build UI with DOM methods
    const searchSection = createHTMLElement('div');
    searchSection.className = 'spotfind-search-section';

    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('class', 'spotfind-icon');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('fill', 'none');
    icon.setAttribute('stroke', 'currentColor');
    icon.setAttribute('stroke-width', '2');
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', '11');
    circle.setAttribute('cy', '11');
    circle.setAttribute('r', '8');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M21 21l-4.35-4.35');
    icon.appendChild(circle);
    icon.appendChild(path);

    searchInput = createHTMLElement('input');
    searchInput.type = 'text';
    searchInput.className = 'spotfind-input';
    searchInput.placeholder = 'Find on page... (use * for wildcard)';

    countDisplay = createHTMLElement('span');
    countDisplay.className = 'spotfind-count';

    searchSection.appendChild(icon);
    searchSection.appendChild(searchInput);
    searchSection.appendChild(countDisplay);

    // Options section
    const optionsSection = createHTMLElement('div');
    optionsSection.className = 'spotfind-options';

    const excludeGroup = createHTMLElement('div');
    excludeGroup.className = 'spotfind-option-group';
    const excludeLabel = createHTMLElement('label');
    excludeLabel.className = 'spotfind-option-label';
    excludeLabel.textContent = 'Exclude text';
    excludeInput = createHTMLElement('input');
    excludeInput.type = 'text';
    excludeInput.className = 'spotfind-option-input';
    excludeInput.id = 'spotfind-exclude';
    excludeInput.placeholder = 'word1, word2, ...';
    excludeGroup.appendChild(excludeLabel);
    excludeGroup.appendChild(excludeInput);

    const wildcardGroup = createHTMLElement('div');
    wildcardGroup.className = 'spotfind-option-group';
    const wildcardLabel = createHTMLElement('label');
    wildcardLabel.className = 'spotfind-option-label';
    wildcardLabel.textContent = '* matches';
    wildcardModeSelect = createHTMLElement('select');
    wildcardModeSelect.className = 'spotfind-option-input';
    wildcardModeSelect.id = 'spotfind-wildcard-mode';
    const modes = [
      { value: 'word', label: 'Word (no spaces)' },
      { value: 'line', label: 'Until end of line' },
      { value: 'sentence', label: 'Until end of sentence' },
      { value: 'any', label: 'Any characters' },
    ];
    modes.forEach(mode => {
      const option = createHTMLElement('option');
      option.value = mode.value;
      option.textContent = mode.label;
      wildcardModeSelect.appendChild(option);
    });
    wildcardGroup.appendChild(wildcardLabel);
    wildcardGroup.appendChild(wildcardModeSelect);

    optionsSection.appendChild(excludeGroup);
    optionsSection.appendChild(wildcardGroup);

    // Advanced section (collapsible)
    const advancedSection = createHTMLElement('div');
    advancedSection.className = 'spotfind-advanced';

    const advancedToggle = createHTMLElement('button');
    advancedToggle.className = 'spotfind-advanced-toggle';
    advancedToggle.type = 'button';
    advancedToggle.innerHTML = '▶ Advanced';

    const advancedContent = createHTMLElement('div');
    advancedContent.className = 'spotfind-advanced-content';

    const selectorsGroup = createHTMLElement('div');
    selectorsGroup.className = 'spotfind-option-group';
    const selectorsLabel = createHTMLElement('label');
    selectorsLabel.className = 'spotfind-option-label';
    selectorsLabel.textContent = 'Skip areas (CSS selectors)';
    selectorsInput = createHTMLElement('input');
    selectorsInput.type = 'text';
    selectorsInput.className = 'spotfind-option-input';
    selectorsInput.id = 'spotfind-selectors';
    selectorsInput.placeholder = 'header, .sidebar, nav, footer';
    selectorsGroup.appendChild(selectorsLabel);
    selectorsGroup.appendChild(selectorsInput);

    advancedContent.appendChild(selectorsGroup);
    advancedSection.appendChild(advancedToggle);
    advancedSection.appendChild(advancedContent);

    advancedToggle.addEventListener('click', () => {
      const isExpanded = advancedContent.classList.toggle('expanded');
      advancedToggle.innerHTML = isExpanded ? '▼ Advanced' : '▶ Advanced';
    });

    // Nav section
    const navSection = createHTMLElement('div');
    navSection.className = 'spotfind-nav';

    const navButtons = createHTMLElement('div');
    navButtons.className = 'spotfind-nav-buttons';
    prevBtn = createHTMLElement('button');
    prevBtn.className = 'spotfind-nav-btn';
    prevBtn.id = 'spotfind-prev';
    prevBtn.textContent = '↑ Prev';
    nextBtn = createHTMLElement('button');
    nextBtn.className = 'spotfind-nav-btn';
    nextBtn.id = 'spotfind-next';
    nextBtn.textContent = '↓ Next';
    copyBtn = createHTMLElement('button');
    copyBtn.className = 'spotfind-nav-btn';
    copyBtn.id = 'spotfind-copy';
    copyBtn.textContent = '⎘ Copy all';
    navButtons.appendChild(prevBtn);
    navButtons.appendChild(nextBtn);
    navButtons.appendChild(copyBtn);

    const shortcuts = createHTMLElement('div');
    shortcuts.className = 'spotfind-shortcuts';
    shortcuts.appendChild(document.createTextNode(''));
    const kbd1 = createHTMLElement('kbd');
    kbd1.textContent = 'Enter';
    shortcuts.appendChild(kbd1);
    shortcuts.appendChild(document.createTextNode(' next · '));
    const kbd2 = createHTMLElement('kbd');
    kbd2.textContent = 'Shift+Enter';
    shortcuts.appendChild(kbd2);
    shortcuts.appendChild(document.createTextNode(' prev · '));
    const kbd3 = createHTMLElement('kbd');
    kbd3.textContent = 'Esc';
    shortcuts.appendChild(kbd3);
    shortcuts.appendChild(document.createTextNode(' close'));

    navSection.appendChild(navButtons);
    navSection.appendChild(shortcuts);

    container.appendChild(searchSection);
    container.appendChild(optionsSection);
    container.appendChild(advancedSection);
    container.appendChild(navSection);

    // Prevent clicks inside container from closing
    container.addEventListener('click', (e) => e.stopPropagation());

    getRoot().appendChild(overlay);
    getRoot().appendChild(container);

    // Event listeners
    searchInput.addEventListener('input', debounceSearch);
    excludeInput.addEventListener('input', debounceSearch);
    selectorsInput.addEventListener('input', debounceSearch);
    wildcardModeSelect.addEventListener('change', debounceSearch);

    prevBtn.addEventListener('click', goToPrev);
    nextBtn.addEventListener('click', goToNext);
    copyBtn.addEventListener('click', copyAllMatches);

    // Load saved preferences
    loadPreferences();

    // For XML/JSON documents, inject styles inline since CSS file won't load
    if (isSpecialDoc) {
      injectStyles();
    }
  }

  // Inject styles for special documents (XML, JSON)
  function injectStyles() {
    const style = createHTMLElement('style');
    style.textContent = `
      .spotfind-overlay {
        position: fixed; top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(0, 0, 0, 0.3); z-index: 2147483646;
        opacity: 0; visibility: hidden; transition: opacity 0.15s ease, visibility 0.15s ease;
      }
      .spotfind-overlay.visible { opacity: 1; visibility: visible; }
      .spotfind-container {
        position: fixed; top: 15%; left: 50%; transform: translateX(-50%) scale(0.95);
        width: 600px; max-width: 90vw; background: rgba(255, 255, 255, 0.95);
        backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
        border-radius: 12px; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
        z-index: 2147483647; opacity: 0; visibility: hidden;
        transition: opacity 0.15s ease, visibility 0.15s ease, transform 0.15s ease;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }
      .spotfind-container.visible { opacity: 1; visibility: visible; transform: translateX(-50%) scale(1); }
      .spotfind-search-section { display: flex; align-items: center; padding: 16px 20px; border-bottom: 1px solid rgba(0,0,0,0.08); }
      .spotfind-icon { width: 20px; height: 20px; margin-right: 12px; color: #666; flex-shrink: 0; }
      .spotfind-input { flex: 1; border: none; background: transparent; font-size: 16px; color: #1a1a1a; outline: none; }
      .spotfind-input::placeholder { color: #999; font-size: 14px; }
      .spotfind-count { font-size: 13px; color: #666; margin-left: 12px; white-space: nowrap; }
      .spotfind-options { padding: 12px 20px; border-bottom: 1px solid rgba(0,0,0,0.08); display: flex; gap: 16px; }
      .spotfind-option-group { flex: 1; display: flex; flex-direction: column; gap: 4px; }
      .spotfind-option-label { font-size: 11px; font-weight: 500; color: #888; text-transform: uppercase; letter-spacing: 0.5px; }
      .spotfind-option-input { border: 1px solid rgba(0,0,0,0.1); border-radius: 6px; padding: 8px 10px; font-size: 13px; color: #333; background: rgba(0,0,0,0.03); outline: none; }
      .spotfind-option-input:focus { border-color: rgba(0,122,255,0.5); background: white; }
      select.spotfind-option-input { cursor: pointer; -webkit-appearance: none; appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23666' d='M6 8L2 4h8z'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 8px center; padding-right: 28px; }
      .spotfind-nav { display: flex; align-items: center; justify-content: space-between; padding: 10px 20px; }
      .spotfind-nav-buttons { display: flex; gap: 6px; }
      .spotfind-nav-btn { background: rgba(0,0,0,0.05); border: none; border-radius: 6px; padding: 6px 12px; font-size: 12px; color: #555; cursor: pointer; }
      .spotfind-nav-btn:hover { background: rgba(0,0,0,0.1); }
      .spotfind-nav-btn:disabled { opacity: 0.4; cursor: not-allowed; }
      .spotfind-shortcuts { font-size: 11px; color: #999; }
      .spotfind-shortcuts kbd { background: rgba(0,0,0,0.06); border-radius: 3px; padding: 2px 5px; font-family: inherit; font-size: 10px; }
      .spotfind-advanced { border-bottom: 1px solid rgba(0,0,0,0.08); }
      .spotfind-advanced-toggle { width: 100%; padding: 8px 20px; background: none; border: none; text-align: left; font-size: 11px; font-weight: 500; color: #666; cursor: pointer; }
      .spotfind-advanced-toggle:hover { background: rgba(0,0,0,0.03); }
      .spotfind-advanced-content { display: none; padding: 0 20px 12px; }
      .spotfind-advanced-content.expanded { display: block; }
      .spotfind-highlight { background: rgba(255, 230, 0, 0.5); border-radius: 2px; }
      .spotfind-highlight-current { background: rgba(255, 150, 0, 0.7); }
      @media (prefers-color-scheme: dark) {
        .spotfind-overlay { background: rgba(0, 0, 0, 0.5); }
        .spotfind-container { background: rgba(40, 40, 40, 0.95); box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.1); }
        .spotfind-search-section { border-bottom-color: rgba(255,255,255,0.1); }
        .spotfind-icon { color: #aaa; }
        .spotfind-input { color: #fff; }
        .spotfind-input::placeholder { color: #777; }
        .spotfind-count { color: #999; }
        .spotfind-options { border-bottom-color: rgba(255,255,255,0.1); }
        .spotfind-option-label { color: #888; }
        .spotfind-option-input { background: rgba(255,255,255,0.05); border-color: rgba(255,255,255,0.1); color: #eee; }
        .spotfind-option-input:focus { background: rgba(255,255,255,0.1); border-color: rgba(0,122,255,0.5); }
        .spotfind-option-input::placeholder { color: #666; }
        .spotfind-nav-btn { background: rgba(255,255,255,0.1); color: #ccc; }
        .spotfind-nav-btn:hover { background: rgba(255,255,255,0.15); }
        .spotfind-shortcuts { color: #777; }
        .spotfind-shortcuts kbd { background: rgba(255,255,255,0.1); }
        .spotfind-advanced { border-bottom-color: rgba(255,255,255,0.1); }
        .spotfind-advanced-toggle { color: #999; }
        .spotfind-advanced-toggle:hover { background: rgba(255,255,255,0.05); }
      }
    `;
    getRoot().appendChild(style);
  }

  // Debounced search
  function debounceSearch() {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(performSearch, 150);
  }

  // Convert glob pattern with * to regex based on wildcard mode
  function globToRegex(pattern, mode) {
    // Escape regex special chars except *
    const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&');

    // Different patterns based on mode
    let wildcardPattern;
    switch (mode) {
      case 'line':
        wildcardPattern = '[^\\n]*';  // Match until newline
        break;
      case 'sentence':
        wildcardPattern = '[^.!?]*';  // Match until sentence end
        break;
      case 'any':
        wildcardPattern = '.*?';  // Match any (non-greedy)
        break;
      case 'word':
      default:
        wildcardPattern = '\\S*';  // Match non-whitespace
        break;
    }

    const regexStr = escaped.replace(/\*/g, wildcardPattern);
    return new RegExp(regexStr, 'gi');
  }

  // Check if pattern uses glob syntax
  function isGlobPattern(query) {
    return query.includes('*');
  }

  // Main search function
  function performSearch() {
    clearHighlights();
    matches = [];
    currentIndex = -1;

    const query = searchInput.value.trim().toLowerCase();
    if (!query) {
      updateCount();
      return;
    }

    const excludePatterns = parseExcludePatterns(excludeInput.value);
    const skipSelectors = selectorsInput.value.trim();
    const wildcardMode = wildcardModeSelect ? wildcardModeSelect.value : 'word';
    const useGlob = isGlobPattern(query);
    const globRegex = useGlob ? globToRegex(query, wildcardMode) : null;

    // Get all text nodes
    const walker = document.createTreeWalker(
      getRoot(),
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node) => {
          // Skip our UI
          if (container.contains(node) || overlay.contains(node)) {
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
          const index = lowerText.indexOf(query, startIndex);
          if (index === -1) break;

          const matchText = text.substring(index, index + query.length);

          // Check exclude patterns
          if (!shouldExcludeMatch(text, index, query.length, excludePatterns)) {
            matches.push({
              node,
              index,
              length: query.length,
              text: matchText
            });
          }

          startIndex = index + 1;
        }
      }
    }

    // Highlight all matches
    highlightMatches();

    // Navigate to first match
    if (matches.length > 0) {
      currentIndex = 0;
      updateCurrentHighlight();
      scrollToCurrentMatch();
    }

    updateCount();
    savePreferences();
  }

  // Parse exclude patterns from comma-separated string
  function parseExcludePatterns(value) {
    return value
      .split(',')
      .map((p) => p.trim().toLowerCase())
      .filter((p) => p.length > 0);
  }

  // Check if match should be excluded based on surrounding context
  function shouldExcludeMatch(fullText, matchIndex, matchLength, excludePatterns) {
    if (excludePatterns.length === 0) return false;

    // Get context around the match (entire word/phrase containing the match)
    const contextStart = Math.max(0, matchIndex - 50);
    const contextEnd = Math.min(fullText.length, matchIndex + matchLength + 50);
    const context = fullText.substring(contextStart, contextEnd).toLowerCase();

    return excludePatterns.some((pattern) => context.includes(pattern));
  }

  // Check if element should be skipped based on CSS selectors
  function shouldSkipElement(element, selectors) {
    try {
      return element.closest(selectors) !== null;
    } catch (e) {
      return false;
    }
  }

  // Check if element is visible
  function isVisible(element) {
    const style = window.getComputedStyle(element);
    return (
      style.display !== 'none' &&
      style.visibility !== 'hidden' &&
      style.opacity !== '0'
    );
  }

  // Highlight all matches
  function highlightMatches() {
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

      let text = node.textContent;
      const fragments = [];
      let lastIndex = text.length;

      nodeMatchList.forEach((match) => {
        // Text after match
        if (match.index + match.length < lastIndex) {
          fragments.unshift(document.createTextNode(text.substring(match.index + match.length, lastIndex)));
        }

        // The match itself
        const mark = createHTMLElement('mark');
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

  // Clear all highlights
  function clearHighlights() {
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
    } catch (e) { }
  }

  // Update current highlight
  function updateCurrentHighlight() {
    // Remove previous current highlight
    document.querySelectorAll('.spotfind-highlight-current').forEach((el) => {
      el.classList.remove('spotfind-highlight-current');
    });

    // Add current highlight
    if (currentIndex >= 0 && matches[currentIndex]?.element) {
      matches[currentIndex].element.classList.add('spotfind-highlight-current');
    }
  }

  // Scroll to current match
  function scrollToCurrentMatch() {
    if (currentIndex >= 0 && matches[currentIndex]?.element) {
      matches[currentIndex].element.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
    }
  }

  // Update match count display
  function updateCount() {
    if (matches.length === 0 && searchInput.value.trim()) {
      countDisplay.textContent = 'No matches';
    } else if (matches.length > 0) {
      countDisplay.textContent = `${currentIndex + 1} of ${matches.length}`;
    } else {
      countDisplay.textContent = '';
    }

    prevBtn.disabled = matches.length === 0;
    nextBtn.disabled = matches.length === 0;
    copyBtn.disabled = matches.length === 0;
  }

  // Navigation
  function goToNext() {
    if (matches.length === 0) return;
    currentIndex = (currentIndex + 1) % matches.length;
    updateCurrentHighlight();
    scrollToCurrentMatch();
    updateCount();
  }

  function goToPrev() {
    if (matches.length === 0) return;
    currentIndex = (currentIndex - 1 + matches.length) % matches.length;
    updateCurrentHighlight();
    scrollToCurrentMatch();
    updateCount();
  }

  // Copy all matches to clipboard
  function copyAllMatches() {
    if (matches.length === 0) return;

    // Get unique match texts and join with newlines
    const texts = [...new Set(matches.map(m => m.text))];
    const content = texts.join('\n');

    navigator.clipboard.writeText(content).then(() => {
      // Show feedback
      const originalText = copyBtn.textContent;
      copyBtn.textContent = '✓ Copied!';
      setTimeout(() => {
        copyBtn.textContent = originalText;
      }, 1500);
    }).catch(() => {
      copyBtn.textContent = '✗ Failed';
      setTimeout(() => {
        copyBtn.textContent = '⎘ Copy all';
      }, 1500);
    });
  }

  // Save/load preferences
  function savePreferences() {
    try {
      localStorage.setItem('spotfinder-exclude', excludeInput.value);
      localStorage.setItem('spotfinder-selectors', selectorsInput.value);
      localStorage.setItem('spotfinder-wildcard-mode', wildcardModeSelect.value);
    } catch (e) { }
  }

  function loadPreferences() {
    try {
      excludeInput.value = localStorage.getItem('spotfinder-exclude') || '';
      selectorsInput.value = localStorage.getItem('spotfinder-selectors') || '';
      wildcardModeSelect.value = localStorage.getItem('spotfinder-wildcard-mode') || 'word';
    } catch (e) { }
  }

  // Open/close
  function open() {
    if (isOpen) return;
    isOpen = true;

    if (!container) {
      createUI();
    }

    overlay.classList.add('visible');
    container.classList.add('visible');

    // Focus with delay to ensure it works after transitions and any browser interference
    setTimeout(() => {
      searchInput.focus();
      searchInput.select();
    }, 50);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;

    overlay.classList.remove('visible');
    container.classList.remove('visible');
    clearHighlights();
    matches = [];
    currentIndex = -1;
  }

  // Keyboard handling
  document.addEventListener('keydown', (e) => {
    // Cmd+F or Ctrl+F to open
    if ((e.metaKey || e.ctrlKey) && e.key === 'f') {
      e.preventDefault();
      e.stopPropagation();
      open();
      return;
    }

    if (!isOpen) return;

    // Escape to close
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }

    // Enter for next, Shift+Enter for prev
    if (e.key === 'Enter' && document.activeElement === searchInput) {
      e.preventDefault();
      if (e.shiftKey) {
        goToPrev();
      } else {
        goToNext();
      }
    }
  }, true);

  // Initialize
  createUI();
})();
