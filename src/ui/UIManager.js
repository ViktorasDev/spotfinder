/**
 * UI Manager - Creates and manages the SpotFinder UI
 */

import { createHTMLElement, getRoot } from '../utils/document.js';
import { debounce } from '../utils/dom.js';

export class UIManager {
  constructor(docType, callbacks) {
    this.docType = docType;
    this.callbacks = callbacks;
    this.elements = {};
    this.isOpen = false;
    this.currentPosition = 'top';
    this.historyVisible = false;
    this.historyIndex = -1;
    this.historyItems = [];
    this.historyScope = 'page'; // 'page' or 'all'
  }

  /**
   * Create the UI elements
   */
  createUI() {
    // Overlay
    this.elements.overlay = createHTMLElement('div', this.docType);
    this.elements.overlay.className = 'spotfind-overlay';
    this.elements.overlay.addEventListener('click', () => this.callbacks.onClose());

    // Container
    this.elements.container = createHTMLElement('div', this.docType);
    this.elements.container.className = 'spotfind-container';

    // Build UI sections
    this.elements.container.appendChild(this.createSearchSection());
    this.elements.container.appendChild(this.createOptionsSection());
    this.elements.container.appendChild(this.createNavSection());

    // Prevent clicks inside container from closing
    this.elements.container.addEventListener('click', (e) => e.stopPropagation());

    const root = getRoot();
    root.appendChild(this.elements.overlay);
    root.appendChild(this.elements.container);

    // Set up event listeners
    this.setupEventListeners();

    // For XML/JSON documents, inject styles inline since CSS file won't load
    if (this.docType.isSpecialDoc) {
      this.injectStyles();
    }
  }

  /**
   * Create search input section
   */
  createSearchSection() {
    const section = createHTMLElement('div', this.docType);
    section.className = 'spotfind-search-section';

    // Search icon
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

    // Search input
    this.elements.searchInput = createHTMLElement('input', this.docType);
    this.elements.searchInput.type = 'text';
    this.elements.searchInput.className = 'spotfind-input';
    this.elements.searchInput.placeholder = 'Find on page... (use * for wildcard)';

    // Count display
    this.elements.countDisplay = createHTMLElement('span', this.docType);
    this.elements.countDisplay.className = 'spotfind-count';

    // Search history dropdown
    this.elements.historyContainer = createHTMLElement('div', this.docType);
    this.elements.historyContainer.className = 'spotfind-history';

    // Tabs
    const tabs = createHTMLElement('div', this.docType);
    tabs.className = 'spotfind-history-tabs';

    this.elements.tabPage = createHTMLElement('button', this.docType);
    this.elements.tabPage.className = 'spotfind-history-tab active';
    this.elements.tabPage.textContent = 'This site';
    this.elements.tabPage.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.setHistoryScope('page');
    });

    this.elements.tabAll = createHTMLElement('button', this.docType);
    this.elements.tabAll.className = 'spotfind-history-tab';
    this.elements.tabAll.textContent = 'All pages';
    this.elements.tabAll.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.setHistoryScope('all');
    });

    tabs.appendChild(this.elements.tabPage);
    tabs.appendChild(this.elements.tabAll);

    this.elements.historyList = createHTMLElement('div', this.docType);
    this.elements.historyList.className = 'spotfind-history-items';

    this.elements.historyContainer.appendChild(tabs);
    this.elements.historyContainer.appendChild(this.elements.historyList);

    const wrapper = createHTMLElement('div', this.docType);
    wrapper.className = 'spotfind-search-wrapper';
    wrapper.appendChild(icon);
    wrapper.appendChild(this.elements.searchInput);
    wrapper.appendChild(this.elements.countDisplay);

    section.appendChild(wrapper);
    section.appendChild(this.elements.historyContainer);

    return section;
  }

  /**
   * Create options section
   */
  createOptionsSection() {
    const section = createHTMLElement('div', this.docType);
    section.className = 'spotfind-options';

    // Exclude input group
    const excludeGroup = createHTMLElement('div', this.docType);
    excludeGroup.className = 'spotfind-option-group';
    const excludeLabel = createHTMLElement('label', this.docType);
    excludeLabel.className = 'spotfind-option-label';
    excludeLabel.textContent = 'Exclude text';
    this.elements.excludeInput = createHTMLElement('input', this.docType);
    this.elements.excludeInput.type = 'text';
    this.elements.excludeInput.className = 'spotfind-option-input';
    this.elements.excludeInput.id = 'spotfind-exclude';
    this.elements.excludeInput.placeholder = 'word1, word2, ...';
    excludeGroup.appendChild(excludeLabel);
    excludeGroup.appendChild(this.elements.excludeInput);

    // Selectors input group
    const selectorsGroup = createHTMLElement('div', this.docType);
    selectorsGroup.className = 'spotfind-option-group';
    const selectorsLabel = createHTMLElement('label', this.docType);
    selectorsLabel.className = 'spotfind-option-label';
    selectorsLabel.textContent = 'Skip areas (CSS)';
    this.elements.selectorsInput = createHTMLElement('input', this.docType);
    this.elements.selectorsInput.type = 'text';
    this.elements.selectorsInput.className = 'spotfind-option-input';
    this.elements.selectorsInput.id = 'spotfind-selectors';
    this.elements.selectorsInput.placeholder = 'header, .sidebar, nav';
    selectorsGroup.appendChild(selectorsLabel);
    selectorsGroup.appendChild(this.elements.selectorsInput);

    section.appendChild(excludeGroup);
    section.appendChild(selectorsGroup);

    return section;
  }

  /**
   * Create navigation section
   */
  createNavSection() {
    const section = createHTMLElement('div', this.docType);
    section.className = 'spotfind-nav';

    // Navigation buttons
    const navButtons = createHTMLElement('div', this.docType);
    navButtons.className = 'spotfind-nav-buttons';
    
    this.elements.prevBtn = createHTMLElement('button', this.docType);
    this.elements.prevBtn.className = 'spotfind-nav-btn';
    this.elements.prevBtn.id = 'spotfind-prev';
    this.elements.prevBtn.textContent = '↑ Prev';
    
    this.elements.nextBtn = createHTMLElement('button', this.docType);
    this.elements.nextBtn.className = 'spotfind-nav-btn';
    this.elements.nextBtn.id = 'spotfind-next';
    this.elements.nextBtn.textContent = '↓ Next';
    
    this.elements.copyBtn = createHTMLElement('button', this.docType);
    this.elements.copyBtn.className = 'spotfind-nav-btn';
    this.elements.copyBtn.id = 'spotfind-copy';
    this.elements.copyBtn.textContent = '⎘ Copy all';
    
    navButtons.appendChild(this.elements.prevBtn);
    navButtons.appendChild(this.elements.nextBtn);
    navButtons.appendChild(this.elements.copyBtn);

    // Keyboard shortcuts hint
    const shortcuts = createHTMLElement('div', this.docType);
    shortcuts.className = 'spotfind-shortcuts';
    shortcuts.appendChild(document.createTextNode(''));
    const kbd1 = createHTMLElement('kbd', this.docType);
    kbd1.textContent = 'Enter';
    shortcuts.appendChild(kbd1);
    shortcuts.appendChild(document.createTextNode(' next · '));
    const kbd2 = createHTMLElement('kbd', this.docType);
    kbd2.textContent = 'Shift+Enter';
    shortcuts.appendChild(kbd2);
    shortcuts.appendChild(document.createTextNode(' prev · '));
    const kbd3 = createHTMLElement('kbd', this.docType);
    kbd3.textContent = 'Esc';
    shortcuts.appendChild(kbd3);
    shortcuts.appendChild(document.createTextNode(' close'));

    section.appendChild(navButtons);
    section.appendChild(shortcuts);

    return section;
  }

  /**
   * Set up event listeners
   */
  setupEventListeners() {
    const debouncedSearch = debounce(() => this.callbacks.onSearch(), 150);

    this.elements.searchInput.addEventListener('input', debouncedSearch);
    this.elements.excludeInput.addEventListener('input', debouncedSearch);
    this.elements.selectorsInput.addEventListener('input', debouncedSearch);

    // Arrow up/down to navigate history
    this.elements.searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        // If history not visible, show it on ArrowUp
        if (!this.historyVisible && e.key === 'ArrowUp') {
          if (this.callbacks.onShowHistory) {
            this.callbacks.onShowHistory();
          }
          if (!this.historyVisible) return;
        }
        if (!this.historyVisible || this.historyItems.length === 0) return;

        e.preventDefault();
        if (e.key === 'ArrowUp') {
          this.historyIndex = this.historyIndex <= 0
            ? this.historyItems.length - 1
            : this.historyIndex - 1;
        } else {
          this.historyIndex = this.historyIndex >= this.historyItems.length - 1
            ? 0
            : this.historyIndex + 1;
        }
        this.updateHistoryHighlight();
        this.elements.searchInput.value = this.historyItems[this.historyIndex];
      }
    });

    // Show history on focus
    this.elements.searchInput.addEventListener('focus', () => {
      if (this.callbacks.onShowHistory) {
        this.callbacks.onShowHistory();
      }
    });

    // Hide history on blur, unless focus moved to another element inside the container
    this.elements.searchInput.addEventListener('blur', () => {
      setTimeout(() => {
        if (!this.elements.container.contains(document.activeElement)) {
          this.hideHistory();
        }
      }, 150);
    });

    this.elements.prevBtn.addEventListener('click', () => this.callbacks.onPrev());
    this.elements.nextBtn.addEventListener('click', () => this.callbacks.onNext());
    this.elements.copyBtn.addEventListener('click', () => this.callbacks.onCopy());
  }

  /**
   * Inject styles for special documents (XML, JSON)
   */
  injectStyles() {
    const style = createHTMLElement('style', this.docType);
    style.textContent = `
      .spotfind-overlay {
        position: fixed; top: 0; left: 0; right: 0; bottom: 0;
        background: transparent; z-index: 2147483646;
        opacity: 0; visibility: hidden; transition: opacity 0.15s ease, visibility 0.15s ease;
      }
      .spotfind-overlay.visible { opacity: 1; visibility: visible; }
      .spotfind-container {
        position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%) scale(0.95);
        width: 600px; max-width: 90vw; background: rgba(255, 255, 255, 0.95);
        backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
        border-radius: 12px; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
        z-index: 2147483647; opacity: 0; visibility: hidden;
        transition: opacity 0.15s ease, visibility 0.15s ease, transform 0.15s ease;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }
      .spotfind-container.visible { opacity: 1; visibility: visible; transform: translate(-50%, -50%) scale(1); }
      .spotfind-search-section { display: flex; flex-direction: column; padding: 16px 20px; border-bottom: 1px solid rgba(0,0,0,0.08); }
      .spotfind-search-wrapper { display: flex; align-items: center; width: 100%; }
      .spotfind-icon { width: 20px; height: 20px; margin-right: 12px; color: #666; flex-shrink: 0; }
      .spotfind-input { flex: 1; border: none; background: transparent; font-size: 16px; color: #1a1a1a; outline: none; }
      .spotfind-input::placeholder { color: #999; font-size: 14px; }
      .spotfind-count { font-size: 13px; color: #666; margin-left: 12px; white-space: nowrap; }
      .spotfind-history { display: none; flex-direction: column; padding: 4px 0; border-top: 1px solid rgba(0,0,0,0.06); margin-top: 8px; max-height: 200px; overflow-y: auto; }
      .spotfind-history.visible { display: flex; }
      .spotfind-history-item { padding: 6px 12px; font-size: 13px; color: #555; cursor: pointer; border-radius: 4px; margin: 0 8px; }
      .spotfind-history-item:hover, .spotfind-history-item.active { background: rgba(0,0,0,0.06); color: #1a1a1a; }
      .spotfind-options { padding: 12px 20px; border-bottom: 1px solid rgba(0,0,0,0.08); display: flex; gap: 16px; }
      .spotfind-option-group { flex: 1; display: flex; flex-direction: column; gap: 4px; }
      .spotfind-option-label { font-size: 11px; font-weight: 500; color: #888; text-transform: uppercase; letter-spacing: 0.5px; }
      .spotfind-option-input { border: 1px solid rgba(0,0,0,0.1); border-radius: 6px; padding: 8px 10px; font-size: 13px; color: #333; background: rgba(0,0,0,0.03); outline: none; }
      .spotfind-option-input:focus { border-color: rgba(0,122,255,0.5); background: white; }
      .spotfind-nav { display: flex; align-items: center; justify-content: space-between; padding: 10px 20px; }
      .spotfind-nav-buttons { display: flex; gap: 6px; }
      .spotfind-nav-btn { background: rgba(0,0,0,0.05); border: none; border-radius: 6px; padding: 6px 12px; font-size: 12px; color: #555; cursor: pointer; }
      .spotfind-nav-btn:hover { background: rgba(0,0,0,0.1); }
      .spotfind-nav-btn:disabled { opacity: 0.4; cursor: not-allowed; }
      .spotfind-shortcuts { font-size: 11px; color: #999; }
      .spotfind-shortcuts kbd { background: rgba(0,0,0,0.06); border-radius: 3px; padding: 2px 5px; font-family: inherit; font-size: 10px; }
      .spotfind-highlight { background: rgba(255, 230, 0, 0.5); border-radius: 2px; }
      .spotfind-highlight-current { background: rgba(255, 150, 0, 0.7); }
      @media (prefers-color-scheme: dark) {
        .spotfind-overlay { background: transparent; }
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
      }
    `;
    getRoot().appendChild(style);
  }

  /**
   * Open the UI
   */
  open() {
    // If already open, just re-focus the input
    if (this.isOpen) {
      this.elements.searchInput.focus();
      this.elements.searchInput.select();
      return;
    }
    this.isOpen = true;

    this.elements.overlay.classList.add('visible');
    this.elements.container.classList.add('visible');

    // Focus after the open animation completes
    setTimeout(() => {
      this.elements.searchInput.focus();
      this.elements.searchInput.select();
    }, 160);
  }

  /**
   * Close the UI
   */
  close() {
    if (!this.isOpen) return;
    this.isOpen = false;

    this.elements.overlay.classList.remove('visible');
    this.elements.container.classList.remove('visible');
    this.hideHistory();

    // Reset input value
    this.elements.searchInput.value = '';
    this.elements.countDisplay.textContent = '';
  }

  /**
   * Update match count display
   */
  updateCount(matches, currentIndex) {
    if (matches.length === 0 && this.elements.searchInput.value.trim()) {
      this.elements.countDisplay.textContent = 'No matches';
    } else if (matches.length > 0) {
      this.elements.countDisplay.textContent = `${currentIndex + 1} of ${matches.length}`;
    } else {
      this.elements.countDisplay.textContent = '';
    }

    this.elements.prevBtn.disabled = matches.length === 0;
    this.elements.nextBtn.disabled = matches.length === 0;
    this.elements.copyBtn.disabled = matches.length === 0;
  }

  /**
   * Get search query
   */
  getQuery() {
    return this.elements.searchInput.value.trim();
  }

  /**
   * Get exclude patterns
   */
  getExcludePatterns() {
    return this.elements.excludeInput.value;
  }

  /**
   * Get skip selectors
   */
  getSkipSelectors() {
    return this.elements.selectorsInput.value.trim();
  }

  /**
   * Show copy feedback
   */
  showCopyFeedback(success) {
    const originalText = this.elements.copyBtn.textContent;
    this.elements.copyBtn.textContent = success ? '✓ Copied!' : '✗ Failed';
    setTimeout(() => {
      this.elements.copyBtn.textContent = originalText;
    }, 2000);
  }

  /**
   * Show search history dropdown
   */
  showHistory(history) {
    if (!this.elements.historyList) return;
    this.elements.historyList.innerHTML = '';
    this.historyIndex = -1;
    this.historyItems = [];

    if (!history || history.length === 0) {
      // Still show the container (with tabs) but with an empty message
      const empty = createHTMLElement('div', this.docType);
      empty.className = 'spotfind-history-empty';
      empty.textContent = 'No recent searches';
      this.elements.historyList.appendChild(empty);
      this.elements.historyContainer.classList.add('visible');
      this.historyVisible = true;
      return;
    }

    this.historyItems = history.slice();

    history.forEach(query => {
      const item = createHTMLElement('div', this.docType);
      item.className = 'spotfind-history-item';

      const text = createHTMLElement('span', this.docType);
      text.className = 'spotfind-history-text';
      text.textContent = query;

      const removeBtn = createHTMLElement('span', this.docType);
      removeBtn.className = 'spotfind-history-remove';
      removeBtn.textContent = '×';
      removeBtn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this.callbacks.onRemoveHistory) {
          this.callbacks.onRemoveHistory(query, this.historyScope);
        }
      });

      item.appendChild(text);
      item.appendChild(removeBtn);
      item.addEventListener('mousedown', (e) => {
        e.preventDefault();
        this.elements.searchInput.value = query;
        this.hideHistory();
        this.callbacks.onSearch();
      });
      this.elements.historyList.appendChild(item);
    });

    // Clear all button
    const clearBtn = createHTMLElement('div', this.docType);
    clearBtn.className = 'spotfind-history-clear';
    clearBtn.textContent = 'Clear history';
    clearBtn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      if (this.callbacks.onClearHistory) {
        this.callbacks.onClearHistory(this.historyScope);
      }
    });
    this.elements.historyList.appendChild(clearBtn);

    this.elements.historyContainer.classList.add('visible');
    this.historyVisible = true;
  }

  /**
   * Switch history scope tab
   */
  setHistoryScope(scope) {
    this.historyScope = scope;
    this.elements.tabPage.classList.toggle('active', scope === 'page');
    this.elements.tabAll.classList.toggle('active', scope === 'all');
    if (this.callbacks.onShowHistory) {
      this.callbacks.onShowHistory(scope);
    }
  }

  /**
   * Update visual highlight on history items
   */
  updateHistoryHighlight() {
    const items = this.elements.historyList.querySelectorAll('.spotfind-history-item');
    items.forEach((el, i) => {
      if (i === this.historyIndex) {
        el.classList.add('active');
      } else {
        el.classList.remove('active');
      }
    });
  }

  /**
   * Hide search history dropdown
   */
  hideHistory() {
    if (!this.elements.historyContainer) return;
    this.elements.historyContainer.classList.remove('visible');
    this.historyVisible = false;
    this.historyIndex = -1;
  }

  /**
   * Check if UI is open
   */
  getIsOpen() {
    return this.isOpen;
  }

  /**
   * Get the popup's bounding rectangle
   */
  getPopupRect() {
    if (!this.elements.container) return null;
    return this.elements.container.getBoundingClientRect();
  }

  /**
   * Move popup to top position
   */
  moveToTop() {
    if (this.currentPosition === 'top') return;
    this.currentPosition = 'top';
    this.elements.container.classList.remove('spotfind-position-bottom');
  }

  /**
   * Move popup to bottom position
   */
  moveToBottom() {
    if (this.currentPosition === 'bottom') return;
    this.currentPosition = 'bottom';
    this.elements.container.classList.add('spotfind-position-bottom');
  }

  /**
   * Get current popup position
   */
  getPosition() {
    return this.currentPosition;
  }
}

