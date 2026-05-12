/**
 * Preferences - Handles storage and preferences
 */

export class Preferences {
  constructor() {
    this.storageKeys = {
      exclude: 'spotfinder-exclude',
      selectors: 'spotfinder-selectors',
      history: 'spotfinder-history'
    };
    this.maxHistory = 10;
    this._historyCache = null;
    this._readyPromise = this._loadHistory();
  }

  // --- localStorage-based prefs (per-site, fine as-is) ---

  saveExclude(value) {
    try { localStorage.setItem(this.storageKeys.exclude, value); } catch (e) {}
  }

  saveSelectors(value) {
    try { localStorage.setItem(this.storageKeys.selectors, value); } catch (e) {}
  }

  save(exclude, selectors) {
    this.saveExclude(exclude);
    this.saveSelectors(selectors);
  }

  loadExclude() {
    try { return localStorage.getItem(this.storageKeys.exclude) || ''; } catch (e) { return ''; }
  }

  loadSelectors() {
    try { return localStorage.getItem(this.storageKeys.selectors) || ''; } catch (e) { return ''; }
  }

  load() {
    return { exclude: this.loadExclude(), selectors: this.loadSelectors() };
  }

  // --- chrome.storage-based history (shared across all sites) ---

  getDomain() {
    return window.location.hostname;
  }

  getPageKey() {
    return window.location.origin + window.location.pathname;
  }

  _hasChromeStorage() {
    return typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
  }

  /**
   * Load history into cache. Returns a promise that resolves when ready.
   */
  _loadHistory() {
    if (this._hasChromeStorage()) {
      return new Promise((resolve) => {
        chrome.storage.local.get(this.storageKeys.history, (result) => {
          const raw = result[this.storageKeys.history];
          this._historyCache = this._migrate(Array.isArray(raw) ? raw : []);
          resolve();
        });
      });
    }
    // Fallback: localStorage
    try {
      const raw = localStorage.getItem(this.storageKeys.history);
      this._historyCache = this._migrate(raw ? JSON.parse(raw) : []);
    } catch (e) {
      this._historyCache = [];
    }
    return Promise.resolve();
  }

  /**
   * Migrate old plain-string entries to {query, domain, url} format
   */
  _migrate(entries) {
    return entries.map(entry => {
      if (typeof entry === 'string') {
        return { query: entry, domain: '', url: '' };
      }
      if (!entry.domain && entry.url) {
        try { entry.domain = new URL(entry.url).hostname; } catch (e) { entry.domain = ''; }
      }
      return entry;
    });
  }

  /**
   * Persist cache to storage
   */
  _save() {
    const data = this._historyCache || [];
    if (this._hasChromeStorage()) {
      chrome.storage.local.set({ [this.storageKeys.history]: data });
    } else {
      try { localStorage.setItem(this.storageKeys.history, JSON.stringify(data)); } catch (e) {}
    }
  }

  /**
   * Wait for history to be loaded from storage
   */
  ready() {
    return this._readyPromise;
  }

  /**
   * Add a search query to history
   */
  addToHistory(query) {
    if (!query || !query.trim()) return;
    const trimmed = query.trim();
    const domain = this.getDomain();
    const url = this.getPageKey();
    const history = this._historyCache || [];
    const filtered = history.filter(h => !(h.query === trimmed && h.url === url));
    filtered.unshift({ query: trimmed, domain, url });
    this._historyCache = filtered.slice(0, this.maxHistory);
    this._save();
  }

  /**
   * Get search history as query strings, filtered by scope
   * @param {'page'|'all'} scope
   */
  getHistory(scope = 'all') {
    const history = this._historyCache || [];
    let filtered;
    if (scope === 'page') {
      const domain = this.getDomain();
      filtered = history.filter(h => h.domain === domain);
    } else {
      filtered = history;
    }
    const seen = new Set();
    const unique = [];
    for (const entry of filtered) {
      if (!seen.has(entry.query)) {
        seen.add(entry.query);
        unique.push(entry.query);
      }
    }
    return unique;
  }

  /**
   * Remove a single item from history
   */
  removeFromHistory(query, scope = 'all') {
    const history = this._historyCache || [];
    if (scope === 'page') {
      const domain = this.getDomain();
      this._historyCache = history.filter(h => !(h.query === query && h.domain === domain));
    } else {
      this._historyCache = history.filter(h => h.query !== query);
    }
    this._save();
  }

  /**
   * Clear search history
   */
  clearHistory(scope = 'all') {
    if (scope === 'page') {
      const domain = this.getDomain();
      this._historyCache = (this._historyCache || []).filter(h => h.domain !== domain);
    } else {
      this._historyCache = [];
    }
    this._save();
  }
}
