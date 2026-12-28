/* XSS Protection Utilities for KasuwarAmana Frontend
 *
 * This file provides secure text rendering functions to prevent XSS attacks.
 * Use these instead of directly setting innerHTML with user-generated content.
 *
 * Usage:
 *   import { escapeHtml, setTextContent, setSafeHtml } from './xss-protection.js';
 *
 *   // For plain text (preferred):
 *   setTextContent(element, userInput);
 *
 *   // For HTML that needs to be rendered (use DOMPurify):
 *   setSafeHtml(element, userHtml);
 *
 *   // For inline escaping:
 *   element.textContent = escapeHtml(userInput);
 */

/**
 * Escape HTML entities to prevent XSS
 * Use this when you need to include user text in HTML context
 */
function escapeHtml(text) {
  if (text == null) return '';
  const div = document.createElement('div');
  div.textContent = String(text);
  return div.innerHTML;
}

/**
 * Safely set text content (preferred method for plain text)
 * This never interprets HTML - everything is treated as plain text
 */
function setTextContent(element, text) {
  if (!element) return;
  element.textContent = text == null ? '' : String(text);
}

/**
 * Safely set HTML content using DOMPurify
 * Only use this when you actually need to render HTML
 * For plain text, use setTextContent instead
 */
function setSafeHtml(element, html) {
  if (!element) return;
  if (!window.DOMPurify) {
    console.error('DOMPurify not loaded! Falling back to textContent.');
    element.textContent = html;
    return;
  }
  element.innerHTML = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'br', 'p', 'span'],
    ALLOWED_ATTR: ['href', 'target', 'class']
  });
}

/**
 * Safely set HTML attributes
 * Prevents attribute-based XSS (e.g., onerror, onclick)
 */
function setSafeAttribute(element, attribute, value) {
  if (!element) return;

  // Block dangerous attributes
  const dangerous = ['onerror', 'onclick', 'onload', 'onmouseover', 'onfocus', 'onblur'];
  if (dangerous.includes(attribute.toLowerCase())) {
    console.error(`Blocked dangerous attribute: ${attribute}`);
    return;
  }

  element.setAttribute(attribute, String(value));
}

/**
 * Create a safe image element with error handling
 * Replaces the dangerous onerror innerHTML pattern
 */
function createSafeImage(src, alt, placeholderSvg) {
  const img = document.createElement('img');
  img.src = src;
  img.alt = alt || '';
  img.loading = 'lazy';

  img.onerror = function() {
    // Create container for SVG
    const container = document.createElement('div');
    container.className = 'photo-placeholder';
    container.innerHTML = DOMPurify.sanitize(placeholderSvg);
    this.parentElement.replaceChild(container, this);
  };

  return img;
}

/**
 * Sanitize URL to prevent javascript: protocol
 */
function sanitizeUrl(url) {
  if (!url) return '#';
  const urlStr = String(url).trim().toLowerCase();
  if (urlStr.startsWith('javascript:') || urlStr.startsWith('data:')) {
    console.error('Blocked dangerous URL protocol');
    return '#';
  }
  return url;
}

/**
 * Create a safe link element
 */
function createSafeLink(href, text, target) {
  const a = document.createElement('a');
  a.href = sanitizeUrl(href);
  a.textContent = text;
  if (target) a.target = target;
  if (target === '_blank') {
    a.rel = 'noopener noreferrer'; // Security best practice
  }
  return a;
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    escapeHtml,
    setTextContent,
    setSafeHtml,
    setSafeAttribute,
    createSafeImage,
    sanitizeUrl,
    createSafeLink
  };
}

// Make available globally for inline script tags
window.XSSProtection = {
  escapeHtml,
  setTextContent,
  setSafeHtml,
  setSafeAttribute,
  createSafeImage,
  sanitizeUrl,
  createSafeLink
};
