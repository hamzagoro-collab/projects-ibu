/*
 * Shared view helpers: HTML building, toasts, the page chrome (sidebar/topbar)
 * and one reusable modal dialog. No AJAX here: data comes from js/services/.
 */

/* ---------- safe HTML ---------- */

/* Text from the database or RAWG is always escaped before it goes into innerHTML (prevents XSS) */
export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[char]));
}

/* Fills every [data-bind="name"] element inside root with a text value */
export function bind(root, name, value) {
  root.querySelectorAll(`[data-bind="${name}"]`).forEach(el => { el.textContent = value; });
}

/* The [data-slot="name"] container inside root, where generated lists go */
export function slot(root, name) {
  return root.querySelector(`[data-slot="${name}"]`);
}

/* ---------- game cards ---------- */

/* CSS class for the coloured status pill */
export function statusClass(status) {
  return status === "Playing" ? "status-playing" : status === "Completed" ? "status-completed" : "status-want";
}

/* "★★★★☆" for a 1-5 rating, empty when there is no rating */
export function stars(rating) {
  if (!rating) return "";
  return `<span class="rating" title="${rating} of 5">${"★".repeat(rating)}${"☆".repeat(5 - rating)}</span>`;
}

/* The year part of "2011-04-18", or "TBA" when the date is unknown */
export function yearOf(date) {
  return date ? String(date).slice(0, 4) : "TBA";
}

/*
 * Cover block of a card. cover_url is either a real image URL (games imported from RAWG)
 * or a short key like "portal" that matches a CSS gradient class (.cover-portal).
 */
export function coverHtml(title, coverUrl) {
  const url = String(coverUrl || "");
  const isImage = /^https?:\/\//i.test(url);
  const style = isImage ? ` style="background-image:url('${escapeHtml(url)}')"` : "";
  const cssClass = isImage ? "has-image" : "cover-" + escapeHtml(url.replace(/[^a-z0-9_-]/gi, "") || "default");
  return `<div class="game-cover ${cssClass}"${style}>
      ${isImage ? "" : `<span class="cover-symbol">${escapeHtml(title.charAt(0).toUpperCase())}</span>`}
      <span class="cover-label">${escapeHtml(title)}</span>
    </div>`;
}

/*
 * One card. game needs title, cover_url, genre_name, release_date; status/rating/platform_name
 * are shown when present (collection entries). actions is extra HTML for buttons.
 */
export function gameCard(game, actions = "") {
  return `<article class="game-card">
    ${coverHtml(game.title, game.cover_url)}
    <div class="game-info">
      <div class="game-title" title="${escapeHtml(game.title)}">${escapeHtml(game.title)}</div>
      <div class="game-meta"><span>${escapeHtml(game.genre_name || "No genre")}</span><span>${yearOf(game.release_date)}</span></div>
      ${game.platform_name ? `<div class="game-meta"><span>${escapeHtml(game.platform_name)}</span>${stars(game.rating)}</div>` : ""}
      ${game.status ? `<span class="status ${statusClass(game.status)}">${escapeHtml(game.status)}</span>` : ""}
      ${actions ? `<div class="card-actions">${actions}</div>` : ""}
    </div>
  </article>`;
}

/* A small button inside a card; data-action/data-id tell the view what was clicked */
export function cardButton(action, id, label, extraClass = "") {
  return `<button type="button" class="card-button ${extraClass}" data-action="${action}" data-id="${id}">${label}</button>`;
}

/* Grey box shown when a list is empty */
export function emptyState(title, text) {
  return `<div class="empty-state"><strong>${escapeHtml(title)}</strong>${escapeHtml(text)}</div>`;
}

/* Placeholder while data is loading */
export function loadingState() {
  return `<div class="empty-state"><strong>Loading…</strong></div>`;
}

/* ---------- messages ---------- */

/* Short message in the bottom-right corner; type "error" shows it in red */
export function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = "toast" + (type === "error" ? " toast-error" : "");
  toast.setAttribute("role", "status");
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

/* Shows a failed request's message, unless api.js already did (401/403) */
export function showError(error) {
  if (!error.handled) showToast(error.message || "Something went wrong.", "error");
}

/* ---------- page chrome (sidebar, topbar, breadcrumb) ---------- */

/* Login/register/landing pages have no sidebar and topbar ("bare" layout) */
export function setChrome(visible) {
  document.querySelector(".app-shell").classList.toggle("bare", !visible);
}

/* Highlights the menu entry of the current view */
export function setActiveNav(viewId) {
  document.querySelectorAll(".main-nav .nav-link").forEach(link => {
    link.classList.toggle("active", link.getAttribute("href") === "#" + viewId);
  });
}

/* Breadcrumb text and browser tab title */
export function setTitle(title) {
  document.getElementById("page-title").textContent = title;
  document.title = title + " · GameVault";
}

/* Closes the mobile menu after navigating */
export function closeSidebar() {
  document.getElementById("sidebar").classList.remove("open");
}

/* Number next to "My library" in the menu */
export function setLibraryCount(count) {
  document.getElementById("library-count").textContent = count;
}

/*
 * Puts the logged-in user's name and role into the sidebar/topbar and shows
 * admin-only elements ([data-role="admin"]) only to admins.
 */
export function updateUserChrome(user) {
  const initial = user ? user.username.charAt(0).toUpperCase() : "?";
  document.querySelectorAll("[data-user-initial]").forEach(el => { el.textContent = initial; });
  document.querySelectorAll("[data-user-name]").forEach(el => { el.textContent = user ? user.username : "Guest"; });
  document.querySelectorAll("[data-user-role]").forEach(el => {
    el.textContent = user ? (user.role === "admin" ? "Administrator" : "Player") : "";
  });
  document.querySelectorAll('[data-role="admin"]').forEach(el => {
    el.classList.toggle("hidden", !user || user.role !== "admin");
  });
}

/* ---------- one reusable modal dialog ---------- */

const modalEl = () => document.getElementById("modal-backdrop");
let onModalSubmit = null;          // what the open form does on submit
let validateModal = null;          // extra client-side checks of the open form

/* Builds the HTML of one form field from a description {name, label, type, ...} */
function fieldHtml(field) {
  // A nested array means "put these fields next to each other"
  if (Array.isArray(field)) {
    return `<div class="form-row">${field.map(fieldHtml).join("")}</div>`;
  }
  // Optional HTML validation attributes (required, minlength, max, ...)
  const attrs = ["required", "minlength", "maxlength", "min", "max", "pattern", "placeholder", "step"]
    .filter(attr => field[attr] !== undefined && field[attr] !== false)
    .map(attr => field[attr] === true ? attr : `${attr}="${escapeHtml(field[attr])}"`)
    .join(" ");
  const value = field.value ?? "";
  let input;
  if (field.type === "select") {
    const options = field.options.map(option =>
      `<option value="${escapeHtml(option.value)}" ${String(option.value) === String(value) ? "selected" : ""}>${escapeHtml(option.label)}</option>`
    ).join("");
    input = `<select name="${field.name}" ${attrs}>${options}</select>`;
  } else if (field.type === "textarea") {
    input = `<textarea name="${field.name}" rows="3" ${attrs}>${escapeHtml(value)}</textarea>`;
  } else {
    input = `<input name="${field.name}" type="${field.type || "text"}" value="${escapeHtml(value)}" ${attrs}>`;
  }
  return `<label>${escapeHtml(field.label)}${input}${field.help ? `<small class="field-help">${escapeHtml(field.help)}</small>` : ""}</label>`;
}

/*
 * Opens the modal with a form.
 *   fields:   list of field descriptions (see fieldHtml)
 *   validate: (values) => error message or null   (client-side check before sending)
 *   onSubmit: (values) => Promise                  (usually a service call)
 * The modal closes when the Promise resolves; on failure the backend's message is shown in the form.
 */
export function openForm({ kicker = "", title, text = "", fields, submitLabel = "Save", validate = null, onSubmit }) {
  document.getElementById("modal-kicker").textContent = kicker;
  document.getElementById("modal-title").textContent = title;
  document.getElementById("modal-text").textContent = text;
  document.getElementById("modal-body").innerHTML = "";
  const form = document.getElementById("modal-form");
  form.classList.remove("hidden");
  document.getElementById("modal-fields").innerHTML = fields.map(fieldHtml).join("");
  document.getElementById("modal-submit").textContent = submitLabel;
  setModalError("");
  onModalSubmit = onSubmit;
  validateModal = validate;
  modalEl().classList.remove("hidden");
  form.querySelector("input, select, textarea")?.focus();
}

/* Opens the modal with custom HTML instead of a form (e.g. a list) */
export function openDialog({ kicker = "", title, text = "", html }) {
  document.getElementById("modal-kicker").textContent = kicker;
  document.getElementById("modal-title").textContent = title;
  document.getElementById("modal-text").textContent = text;
  document.getElementById("modal-form").classList.add("hidden");
  document.getElementById("modal-body").innerHTML = html;
  modalEl().classList.remove("hidden");
  return document.getElementById("modal-body");
}

/* Hides the dialog and clears the form */
export function closeModal() {
  modalEl().classList.add("hidden");
  document.getElementById("modal-form").reset();
  onModalSubmit = null;
  validateModal = null;
}

/* Red message inside the dialog ("" hides it) */
function setModalError(message) {
  const box = document.getElementById("modal-error");
  box.textContent = message;
  box.classList.toggle("hidden", !message);
}

/* Wires the modal's buttons once at start-up (called from index.js) */
export function initModal() {
  const form = document.getElementById("modal-form");
  document.getElementById("modal-close").addEventListener("click", closeModal);
  // A click on the dark background (not on the dialog itself) closes it
  modalEl().addEventListener("click", e => { if (e.target === modalEl()) closeModal(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

  form.addEventListener("submit", e => {
    e.preventDefault();
    // 1. the browser's own checks (required, minlength, type="email", ...)
    if (!form.checkValidity()) { form.reportValidity(); return; }
    // 2. all field values as {name: value}
    const values = Object.fromEntries(new FormData(form).entries());
    // 3. our extra checks (validation.js)
    const error = validateModal ? validateModal(values) : null;
    if (error) { setModalError(error); return; }
    // 4. send it; keep the dialog open and show the backend's message if it fails
    const button = document.getElementById("modal-submit");
    button.disabled = true;
    onModalSubmit(values)
      .then(() => closeModal())
      .catch(err => setModalError(err.message || "Something went wrong."))
      .finally(() => { button.disabled = false; });
  });
}
