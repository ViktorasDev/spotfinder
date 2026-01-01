/**
 * DOM manipulation utilities
 */

/**
 * Check if element is visible
 */
export function isVisible(element) {
  const style = window.getComputedStyle(element);
  return (
    style.display !== 'none' &&
    style.visibility !== 'hidden' &&
    style.opacity !== '0'
  );
}

/**
 * Check if element should be skipped based on CSS selectors
 */
export function shouldSkipElement(element, selectors) {
  if (!selectors) return false;
  
  try {
    return element.closest(selectors) !== null;
  } catch (e) {
    return false;
  }
}

/**
 * Debounce function
 */
export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

