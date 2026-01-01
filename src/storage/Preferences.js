/**
 * Preferences - Handles storage and preferences
 */

export class Preferences {
  constructor() {
    this.storageKeys = {
      exclude: 'spotfinder-exclude',
      selectors: 'spotfinder-selectors'
    };
  }

  /**
   * Save exclude patterns
   */
  saveExclude(value) {
    try {
      localStorage.setItem(this.storageKeys.exclude, value);
    } catch (e) {
      // Ignore storage errors
    }
  }

  /**
   * Save skip selectors
   */
  saveSelectors(value) {
    try {
      localStorage.setItem(this.storageKeys.selectors, value);
    } catch (e) {
      // Ignore storage errors
    }
  }

  /**
   * Save all preferences
   */
  save(exclude, selectors) {
    this.saveExclude(exclude);
    this.saveSelectors(selectors);
  }

  /**
   * Load exclude patterns
   */
  loadExclude() {
    try {
      return localStorage.getItem(this.storageKeys.exclude) || '';
    } catch (e) {
      return '';
    }
  }

  /**
   * Load skip selectors
   */
  loadSelectors() {
    try {
      return localStorage.getItem(this.storageKeys.selectors) || '';
    } catch (e) {
      return '';
    }
  }

  /**
   * Load all preferences
   */
  load() {
    return {
      exclude: this.loadExclude(),
      selectors: this.loadSelectors()
    };
  }
}

