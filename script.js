/**
 * script.js — EduRegister: Student Registration System
 * -------------------------------------------------------
 * Handles:
 *  - Adding, editing, deleting student records
 *  - Input validation (name: chars only, ID: numbers only,
 *    email: valid format, contact: 10+ digits)
 *  - LocalStorage persistence (data survives page refresh)
 *  - Dynamic vertical scrollbar on the records table
 *  - Search/filter, real-time count badge
 *  - Edit modal and delete confirmation modal
 *  - Responsive hamburger navigation
 * -------------------------------------------------------
 */

/* ============================================================
   CONSTANTS & STATE
   ============================================================ */

/** LocalStorage key for student records array */
const STORAGE_KEY = 'eduregister_students';

/** In-memory array of student record objects */
let students = [];

/** Pending delete index (used by delete confirmation modal) */
let pendingDeleteIndex = null;


/* ============================================================
   UTILITY: LocalStorage helpers
   ============================================================ */

/**
 * Load students array from localStorage.
 * Falls back to empty array if nothing stored or JSON is malformed.
 */
function loadStudents() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.warn('Could not parse localStorage data:', e);
    return [];
  }
}

/**
 * Persist the current students array to localStorage.
 */
function saveStudents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
}


/* ============================================================
   UTILITY: Validation helpers
   ============================================================ */

/**
 * Validates a student name: only letters, spaces, dots, hyphens.
 * @param {string} val
 * @returns {string} Error message, or empty string if valid.
 */
function validateName(val) {
  if (!val.trim()) return 'Student name is required.';
  if (!/^[A-Za-z\s.\-']+$/.test(val.trim()))
    return 'Name must contain letters only.';
  return '';
}

/**
 * Validates a student ID: digits only, at least 1 character.
 * @param {string} val
 * @returns {string} Error message, or empty string if valid.
 */
function validateId(val) {
  if (!val.trim()) return 'Student ID is required.';
  if (!/^\d+$/.test(val.trim()))
    return 'Student ID must contain numbers only.';
  return '';
}

/**
 * Validates an email address with a standard regex.
 * @param {string} val
 * @returns {string} Error message, or empty string if valid.
 */
function validateEmail(val) {
  if (!val.trim()) return 'Email ID is required.';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(val.trim()))
    return 'Please enter a valid email address.';
  return '';
}

/**
 * Validates a contact number: digits only, minimum 10 digits.
 * @param {string} val
 * @returns {string} Error message, or empty string if valid.
 */
function validateContact(val) {
  if (!val.trim()) return 'Contact number is required.';
  if (!/^\d+$/.test(val.trim()))
    return 'Contact number must contain digits only.';
  if (val.trim().length < 10)
    return 'Contact number must be at least 10 digits.';
  return '';
}


/* ============================================================
   UTILITY: DOM helpers
   ============================================================ */

/**
 * Display a field error message and mark the input as invalid.
 * @param {HTMLInputElement} input
 * @param {HTMLElement} errorEl
 * @param {string} message
 */
function showError(input, errorEl, message) {
  errorEl.textContent = message;
  input.classList.add('input-error');
  input.setAttribute('aria-invalid', 'true');
}

/**
 * Clear field error and remove invalid styling.
 * @param {HTMLInputElement} input
 * @param {HTMLElement} errorEl
 */
function clearError(input, errorEl) {
  errorEl.textContent = '';
  input.classList.remove('input-error');
  input.removeAttribute('aria-invalid');
}

/**
 * Show a toast notification.
 * @param {string} message
 * @param {'success'|'error'} type
 */
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  if (!toast) return;

  toast.textContent = message;
  toast.className = `toast show ${type}`;

  // Auto-hide after 3 seconds
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

/**
 * Animate the total-count number with a "bump" effect.
 * @param {number} count
 */
function updateCountDisplay(count) {
  const el = document.getElementById('totalCount');
  if (!el) return;
  el.textContent = count;
  el.classList.remove('bump');
  // Force reflow to restart animation
  void el.offsetWidth;
  el.classList.add('bump');
}

/**
 * Set the footer year dynamically.
 */
function setFooterYear() {
  const el = document.getElementById('footerYear');
  if (el) el.textContent = new Date().getFullYear();
}


/* ============================================================
   DYNAMIC SCROLLBAR (Task 6 – JS requirement)
   ============================================================ */

/**
 * Add or remove a vertical scrollbar on the table wrapper
 * depending on how many records are present (more than 5 = scrollbar).
 * The max-height and overflow-y are applied via JavaScript only —
 * NOT preset in CSS — to satisfy the assignment requirement.
 */
function updateScrollbar() {
  const wrapper = document.getElementById('tableWrapper');
  if (!wrapper) return;

  const MAX_VISIBLE_ROWS = 5;
  const ROW_HEIGHT = 60; // approximate px per row
  const HEADER_HEIGHT = 52;

  if (students.length > MAX_VISIBLE_ROWS) {
    // Dynamically set max-height and enable scroll
    wrapper.style.maxHeight = `${MAX_VISIBLE_ROWS * ROW_HEIGHT + HEADER_HEIGHT}px`;
    wrapper.style.overflowY = 'auto';
    wrapper.style.overflowX = 'auto';
  } else {
    // Remove height restriction — no scrollbar needed
    wrapper.style.maxHeight = '';
    wrapper.style.overflowY = '';
    wrapper.style.overflowX = 'auto';
  }
}