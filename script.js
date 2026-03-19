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


/* ============================================================
   REGISTRATION FORM (index.html)
   ============================================================ */

/**
 * Validate all fields on the registration form.
 * @returns {boolean} True if all fields are valid.
 */
function validateForm() {
  const name    = document.getElementById('studentName');
  const id      = document.getElementById('studentId');
  const email   = document.getElementById('emailId');
  const contact = document.getElementById('contactNo');

  const nameErr    = document.getElementById('nameError');
  const idErr      = document.getElementById('idError');
  const emailErr   = document.getElementById('emailError');
  const contactErr = document.getElementById('contactError');

  // Run all validators
  const nameMsg    = validateName(name.value);
  const idMsg      = validateId(id.value);
  const emailMsg   = validateEmail(email.value);
  const contactMsg = validateContact(contact.value);

  // Apply/clear error states
  nameMsg    ? showError(name, nameErr, nameMsg)       : clearError(name, nameErr);
  idMsg      ? showError(id, idErr, idMsg)             : clearError(id, idErr);
  emailMsg   ? showError(email, emailErr, emailMsg)    : clearError(email, emailErr);
  contactMsg ? showError(contact, contactErr, contactMsg) : clearError(contact, contactErr);

  return !(nameMsg || idMsg || emailMsg || contactMsg);
}

/**
 * Handle Add Student button click.
 * Validates, creates a new record object, saves to localStorage, resets form.
 */
function handleAddStudent() {
  if (!validateForm()) return;

  const editIndex = parseInt(document.getElementById('editIndex').value, 10);

  const record = {
    name:    document.getElementById('studentName').value.trim(),
    id:      document.getElementById('studentId').value.trim(),
    email:   document.getElementById('emailId').value.trim(),
    contact: document.getElementById('contactNo').value.trim(),
  };

  if (editIndex >= 0) {
    // Update existing record (inline edit mode, unlikely used on index page)
    students[editIndex] = record;
    document.getElementById('editIndex').value = '-1';
    document.getElementById('submitBtn').innerHTML = `
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M10 4v12M4 10h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      </svg>
      Add Student`;
    showToast('Record updated successfully!', 'success');
  } else {
    // New record
    students.push(record);
    showToast('Student registered successfully!', 'success');
  }

  saveStudents();
  updateCountDisplay(students.length);
  clearForm();
}

/**
 * Clear all form fields and error messages.
 */
function clearForm() {
  const fields = ['studentName', 'studentId', 'emailId', 'contactNo'];
  const errors = ['nameError', 'idError', 'emailError', 'contactError'];

  fields.forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.value = ''; el.classList.remove('input-error'); }
  });
  errors.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = '';
  });

  const editIndex = document.getElementById('editIndex');
  if (editIndex) editIndex.value = '-1';
}

/**
 * Initialise the registration page (index.html).
 */
function initRegisterPage() {
  students = loadStudents();
  updateCountDisplay(students.length);
  setFooterYear();

  const submitBtn = document.getElementById('submitBtn');
  const clearBtn  = document.getElementById('clearBtn');

  if (submitBtn) submitBtn.addEventListener('click', handleAddStudent);
  if (clearBtn)  clearBtn.addEventListener('click', clearForm);

  // Live inline validation — clear error once user starts correcting
  const fieldPairs = [
    ['studentName', 'nameError',    validateName],
    ['studentId',   'idError',      validateId],
    ['emailId',     'emailError',   validateEmail],
    ['contactNo',   'contactError', validateContact],
  ];

  fieldPairs.forEach(([fieldId, errId, validator]) => {
    const input = document.getElementById(fieldId);
    const errEl = document.getElementById(errId);
    if (!input || !errEl) return;

    input.addEventListener('input', () => {
      const msg = validator(input.value);
      msg ? showError(input, errEl, msg) : clearError(input, errEl);
    });
  });
}


/* ============================================================
   RECORDS PAGE (records.html)
   ============================================================ */

/** Current search query */
let searchQuery = '';

/**
 * Render the records table based on current students array and search query.
 */
function renderTable() {
  const tbody      = document.getElementById('recordsBody');
  const emptyState = document.getElementById('emptyState');
  const badge      = document.getElementById('recordCountBadge');

  if (!tbody) return;

  // Filter by search query
  const filtered = students.filter(s => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.id.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q)
    );
  });

  // Update badge
  if (badge) {
    badge.textContent = `${filtered.length} Record${filtered.length !== 1 ? 's' : ''}`;
  }

  // Clear table body
  tbody.innerHTML = '';

  if (filtered.length === 0) {
    // Show empty state
    emptyState && emptyState.classList.add('show');
    updateScrollbar();
    return;
  }

  emptyState && emptyState.classList.remove('show');

  // Build table rows
  filtered.forEach((student, idx) => {
    // Map filtered index back to original students index for edit/delete
    const originalIndex = students.indexOf(student);

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><span class="row-num">${idx + 1}</span></td>
      <td>${escapeHtml(student.name)}</td>
      <td>${escapeHtml(student.id)}</td>
      <td>${escapeHtml(student.email)}</td>
      <td>${escapeHtml(student.contact)}</td>
      <td>
        <div class="action-btns">
          <button class="btn-edit" onclick="openEditModal(${originalIndex})" aria-label="Edit ${escapeHtml(student.name)}">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M11 2l3 3-9 9H2v-3l9-9z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
            </svg>
            Edit
          </button>
          <button class="btn-delete" onclick="openDeleteModal(${originalIndex})" aria-label="Delete ${escapeHtml(student.name)}">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M3 5h10l-1 8H4L3 5zM6 5V3h4v2M1 5h14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            Delete
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  // Dynamically manage vertical scrollbar
  updateScrollbar();
}

/**
 * Escape HTML special characters to prevent XSS.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}


/* ---- EDIT MODAL ---- */

/**
 * Open the edit modal and pre-fill fields with the student's data.
 * @param {number} index - Index in the students array
 */
function openEditModal(index) {
  const student = students[index];
  if (!student) return;

  document.getElementById('modalIndex').value  = index;
  document.getElementById('modalName').value   = student.name;
  document.getElementById('modalId').value     = student.id;
  document.getElementById('modalEmail').value  = student.email;
  document.getElementById('modalContact').value = student.contact;

  // Clear any previous errors
  ['modalNameError','modalIdError','modalEmailError','modalContactError'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = '';
  });
  ['modalName','modalId','modalEmail','modalContact'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('input-error');
  });

  const modal = document.getElementById('editModal');
  modal.removeAttribute('hidden');
  modal.setAttribute('aria-hidden', 'false');
  document.getElementById('modalName').focus();
}

/**
 * Close the edit modal.
 */
function closeEditModal() {
  const modal = document.getElementById('editModal');
  modal.setAttribute('hidden', '');
  modal.setAttribute('aria-hidden', 'true');
}

/**
 * Validate and save changes from the edit modal.
 */
function saveEdit() {
  const index = parseInt(document.getElementById('modalIndex').value, 10);
  if (isNaN(index) || index < 0) return;

  const nameInput    = document.getElementById('modalName');
  const idInput      = document.getElementById('modalId');
  const emailInput   = document.getElementById('modalEmail');
  const contactInput = document.getElementById('modalContact');

  const nameErr    = document.getElementById('modalNameError');
  const idErr      = document.getElementById('modalIdError');
  const emailErr   = document.getElementById('modalEmailError');
  const contactErr = document.getElementById('modalContactError');

  const nameMsg    = validateName(nameInput.value);
  const idMsg      = validateId(idInput.value);
  const emailMsg   = validateEmail(emailInput.value);
  const contactMsg = validateContact(contactInput.value);

  nameMsg    ? showError(nameInput, nameErr, nameMsg)       : clearError(nameInput, nameErr);
  idMsg      ? showError(idInput, idErr, idMsg)             : clearError(idInput, idErr);
  emailMsg   ? showError(emailInput, emailErr, emailMsg)    : clearError(emailInput, emailErr);
  contactMsg ? showError(contactInput, contactErr, contactMsg) : clearError(contactInput, contactErr);

  if (nameMsg || idMsg || emailMsg || contactMsg) return;

  // Update record in array
  students[index] = {
    name:    nameInput.value.trim(),
    id:      idInput.value.trim(),
    email:   emailInput.value.trim(),
    contact: contactInput.value.trim(),
  };

  saveStudents();
  closeEditModal();
  renderTable();
}


/* ---- DELETE MODAL ---- */

/**
 * Open the delete confirmation modal.
 * @param {number} index
 */
function openDeleteModal(index) {
  pendingDeleteIndex = index;
  const modal = document.getElementById('deleteModal');
  modal.removeAttribute('hidden');
  modal.setAttribute('aria-hidden', 'false');
  document.getElementById('confirmDeleteBtn').focus();
}

/**
 * Close the delete confirmation modal.
 */
function closeDeleteModal() {
  const modal = document.getElementById('deleteModal');
  modal.setAttribute('hidden', '');
  modal.setAttribute('aria-hidden', 'true');
  pendingDeleteIndex = null;
}

/**
 * Confirm deletion of the pending record.
 */
function confirmDelete() {
  if (pendingDeleteIndex === null) return;
  students.splice(pendingDeleteIndex, 1);
  saveStudents();
  closeDeleteModal();
  renderTable();
}

/**
 * Delete ALL student records after user clicks "Clear All".
 */
function clearAllRecords() {
  if (students.length === 0) return;
  if (!confirm('Are you sure you want to delete ALL student records? This cannot be undone.')) return;
  students = [];
  saveStudents();
  renderTable();
}


/* ---- SEARCH ---- */

/**
 * Handle live search input — re-renders the table on each keystroke.
 */
function handleSearch(e) {
  searchQuery = e.target.value;
  renderTable();
}


/* ---- Records page init ---- */

/**
 * Initialise the records page (records.html).
 */
function initRecordsPage() {
  students = loadStudents();
  setFooterYear();
  renderTable();

  // Search
  const searchInput = document.getElementById('searchInput');
  if (searchInput) searchInput.addEventListener('input', handleSearch);

  // Clear All
  const clearAllBtn = document.getElementById('clearAllBtn');
  if (clearAllBtn) clearAllBtn.addEventListener('click', clearAllRecords);

  // Edit modal controls
  const saveEditBtn   = document.getElementById('saveEditBtn');
  const cancelEditBtn = document.getElementById('cancelEditBtn');
  const modalClose    = document.getElementById('modalClose');

  if (saveEditBtn)   saveEditBtn.addEventListener('click', saveEdit);
  if (cancelEditBtn) cancelEditBtn.addEventListener('click', closeEditModal);
  if (modalClose)    modalClose.addEventListener('click', closeEditModal);

  // Delete modal controls
  const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
  const cancelDeleteBtn  = document.getElementById('cancelDeleteBtn');

  if (confirmDeleteBtn) confirmDeleteBtn.addEventListener('click', confirmDelete);
  if (cancelDeleteBtn)  cancelDeleteBtn.addEventListener('click', closeDeleteModal);

  // Close modals on overlay click
  document.getElementById('editModal')?.addEventListener('click', function(e) {
    if (e.target === this) closeEditModal();
  });
  document.getElementById('deleteModal')?.addEventListener('click', function(e) {
    if (e.target === this) closeDeleteModal();
  });

  // Close modals on Escape key
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeEditModal();
      closeDeleteModal();
    }
  });

  // Live validation inside modal fields
  const modalFieldPairs = [
    ['modalName',    'modalNameError',    validateName],
    ['modalId',      'modalIdError',      validateId],
    ['modalEmail',   'modalEmailError',   validateEmail],
    ['modalContact', 'modalContactError', validateContact],
  ];

  modalFieldPairs.forEach(([fieldId, errId, validator]) => {
    const input = document.getElementById(fieldId);
    const errEl = document.getElementById(errId);
    if (!input || !errEl) return;
    input.addEventListener('input', () => {
      const msg = validator(input.value);
      msg ? showError(input, errEl, msg) : clearError(input, errEl);
    });
  });
}


/* ============================================================
   HAMBURGER / MOBILE NAV (shared by both pages)
   ============================================================ */

/**
 * Toggle the mobile navigation drawer.
 */
function initMobileNav() {
  const hamburger = document.getElementById('hamburger');
  const mobileNav = document.getElementById('mobileNav');
  if (!hamburger || !mobileNav) return;

  hamburger.addEventListener('click', () => {
    const isOpen = mobileNav.classList.toggle('open');
    hamburger.classList.toggle('open', isOpen);
    hamburger.setAttribute('aria-expanded', isOpen.toString());
    mobileNav.setAttribute('aria-hidden', (!isOpen).toString());
  });

  // Close nav when a link is clicked
  mobileNav.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      mobileNav.classList.remove('open');
      hamburger.classList.remove('open');
      hamburger.setAttribute('aria-expanded', 'false');
      mobileNav.setAttribute('aria-hidden', 'true');
    });
  });
}


/* ============================================================
   BOOT — detect which page we're on and initialise accordingly
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  initMobileNav();

  // Detect page by presence of page-specific elements
  if (document.getElementById('submitBtn')) {
    // index.html
    initRegisterPage();
  } else if (document.getElementById('recordsBody')) {
    // records.html
    initRecordsPage();
  }
});