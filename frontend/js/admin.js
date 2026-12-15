/*
 * Admin panel (admins only; index.js keeps other users out and the backend answers 403 anyway).
 * Manages users, genres and platforms. Games are managed on the Catalog page,
 * collection entries of any user through the "Collection" button of a user.
 */
import { getUsers, createUser, updateUser, deleteUser } from './services/user-service.js';
import { getGenres, createGenre, updateGenre, deleteGenre } from './services/genre-service.js';
import { getPlatforms, createPlatform, updatePlatform, deletePlatform } from './services/platform-service.js';
import { getGames } from './services/game-service.js';
import { getCollection, removeEntry } from './services/collection-service.js';
import { currentUser, setCurrentUser } from './services/auth-service.js';
import { bind, escapeHtml, openForm, openDialog, closeModal, showToast, showError, updateUserChrome } from './ui.js';
import { checkUsername, checkEmail, checkPassword, checkNoHtml, firstError } from './validation.js';

let users = [];
let genres = [];
let platforms = [];

/*
 * Genres and platforms have the same shape (name + description), so one description
 * of each lets the same functions draw their tables and forms.
 */
const LOOKUPS = {
  genre: {
    label: "Genre", idKey: "genre_id", list: () => genres,
    create: createGenre, update: updateGenre, remove: deleteGenre
  },
  platform: {
    label: "Platform", idKey: "platform_id", list: () => platforms,
    create: createPlatform, update: updatePlatform, remove: deletePlatform
  }
};

/* Runs once: tab buttons, "new" buttons and the table buttons */
export function initAdmin(root) {
  // Tabs: show one panel, hide the others
  root.querySelectorAll("[data-tab]").forEach(tab => tab.addEventListener("click", () => {
    root.querySelectorAll("[data-tab]").forEach(t => t.classList.toggle("active", t === tab));
    root.querySelectorAll("[data-panel]").forEach(p => p.classList.toggle("hidden", p.dataset.panel !== tab.dataset.tab));
  }));

  root.querySelector("#new-user-btn").addEventListener("click", () => openUserForm(root, null));
  root.querySelector("#new-genre-btn").addEventListener("click", () => openLookupForm(root, "genre", null));
  root.querySelector("#new-platform-btn").addEventListener("click", () => openLookupForm(root, "platform", null));

  // One click handler for all three tables: data-kind (user/genre/platform), data-action, data-id
  root.addEventListener("click", e => {
    const button = e.target.closest("[data-kind]");
    if (!button) return;
    const { kind, action } = button.dataset;
    const id = Number(button.dataset.id);
    if (kind === "user") {
      const user = users.find(u => u.user_id === id);
      if (action === "edit") openUserForm(root, user);
      if (action === "delete") removeUser(root, user);
      if (action === "collection") showCollection(user);
    } else {
      const item = LOOKUPS[kind].list().find(x => x[LOOKUPS[kind].idKey] === id);
      if (action === "edit") openLookupForm(root, kind, item);
      if (action === "delete") removeLookup(root, kind, item);
    }
  });
}

/* Runs every time the page is shown: loads all four lists in parallel */
export function renderAdmin(root) {
  Promise.all([getUsers(), getGenres(), getPlatforms(), getGames()])
    .then(([userList, genreList, platformList, games]) => {
      users = userList;
      genres = genreList;
      platforms = platformList;
      bind(root, "user-count", users.length);
      bind(root, "catalog-count", games.length);
      bind(root, "genre-count", genres.length);
      bind(root, "platform-count", platforms.length);
      drawUsers(root);
      drawLookup(root, "genre");
      drawLookup(root, "platform");
    })
    .catch(showError);
}

/* ---------- users ---------- */

/* A table button; data-kind/data-action/data-id tell the click handler what to do */
function actionButton(kind, action, id, label, extraClass = "") {
  return `<button type="button" class="card-button ${extraClass}" data-kind="${kind}" data-action="${action}" data-id="${id}">${label}</button>`;
}

/* Fills the users table */
function drawUsers(root) {
  root.querySelector("#users-table tbody").innerHTML = users.map(user => `<tr>
      <td><strong>${escapeHtml(user.username)}</strong></td>
      <td>${escapeHtml(user.email)}</td>
      <td><span class="role-pill ${user.role === "admin" ? "role-admin" : ""}">${escapeHtml(user.role)}</span></td>
      <td>${escapeHtml(String(user.created_at).slice(0, 10))}</td>
      <td class="table-actions">
        ${actionButton("user", "collection", user.user_id, "Collection")}
        ${actionButton("user", "edit", user.user_id, "Edit")}
        ${actionButton("user", "delete", user.user_id, "Delete", "danger")}
      </td>
    </tr>`).join("");
}

/* Create (user = null) or edit an account; only admins can choose the role */
function openUserForm(root, user) {
  openForm({
    kicker: "USERS · ADMIN",
    title: user ? `Edit ${user.username}` : "New user",
    fields: [
      { name: "username", label: "Username", required: true, minlength: 3, maxlength: 50, value: user?.username },
      { name: "email", label: "Email", type: "email", required: true, maxlength: 120, value: user?.email },
      [
        { name: "password", label: user ? "New password (optional)" : "Password", type: "password",
          required: !user, maxlength: 72, placeholder: user ? "Leave blank to keep" : "8+ characters" },
        { name: "role", label: "Role", type: "select", value: user?.role || "user",
          options: [{ value: "user", label: "User" }, { value: "admin", label: "Admin" }] }
      ]
    ],
    validate: values => firstError(
      checkUsername(values.username),
      checkEmail(values.email),
      values.password || !user ? checkPassword(values.password) : null
    ),
    onSubmit: values => {
      const body = { username: values.username.trim(), email: values.email.trim(), role: values.role };
      if (values.password) body.password = values.password;
      const save = user ? updateUser(user.user_id, body) : createUser(body);
      return save.then(saved => {
        // Editing yourself: keep the sidebar and the stored user up to date
        if (saved.user_id === currentUser().user_id) { setCurrentUser(saved); updateUserChrome(saved); }
        showToast(`User ${saved.username} saved`);
        renderAdmin(root);
      });
    }
  });
}

/* DELETE /users/{id} after the admin confirms */
function removeUser(root, user) {
  if (!confirm(`Delete the account "${user.username}" and its whole collection?`)) return;
  deleteUser(user.user_id)
    .then(() => { showToast(`User ${user.username} deleted`); renderAdmin(root); })
    .catch(showError);                    // e.g. "The last administrator cannot be deleted"
}

/* Shows one user's collection in the dialog; admins can remove entries (DELETE /user-games/{id}) */
function showCollection(user) {
  getCollection({ user_id: user.user_id })
    .then(entries => {
      const body = openDialog({
        kicker: "COLLECTION · ADMIN",
        title: `${user.username}'s collection`,
        text: `${entries.length} ${entries.length === 1 ? "entry" : "entries"}`,
        html: entries.length
          ? `<div class="table-wrap"><table class="data-table"><tbody>${entries.map(entry => `<tr>
              <td><strong>${escapeHtml(entry.title)}</strong><br><small>${escapeHtml(entry.platform_name)}</small></td>
              <td>${escapeHtml(entry.status)}</td>
              <td class="table-actions"><button type="button" class="card-button danger" data-entry="${entry.user_game_id}">Remove</button></td>
            </tr>`).join("")}</tbody></table></div>`
          : `<div class="empty-state">No games in this collection.</div>`
      });
      body.querySelectorAll("[data-entry]").forEach(button => button.addEventListener("click", () => {
        removeEntry(Number(button.dataset.entry))
          .then(() => { showToast("Entry removed"); closeModal(); showCollection(user); })
          .catch(showError);
      }));
    })
    .catch(showError);
}

/* ---------- genres and platforms ---------- */

/* Fills the genres or platforms table */
function drawLookup(root, kind) {
  const config = LOOKUPS[kind];
  root.querySelector(`#${kind}s-table tbody`).innerHTML = config.list().map(item => `<tr>
      <td><strong>${escapeHtml(item.name)}</strong></td>
      <td>${escapeHtml(item.description || "—")}</td>
      <td class="table-actions">
        ${actionButton(kind, "edit", item[config.idKey], "Edit")}
        ${actionButton(kind, "delete", item[config.idKey], "Delete", "danger")}
      </td>
    </tr>`).join("");
}

/* Create (item = null) or edit a genre/platform */
function openLookupForm(root, kind, item) {
  const config = LOOKUPS[kind];
  openForm({
    kicker: `${config.label.toUpperCase()}S · ADMIN`,
    title: item ? `Edit ${item.name}` : `New ${config.label.toLowerCase()}`,
    fields: [
      { name: "name", label: "Name", required: true, minlength: 2, maxlength: 60, value: item?.name },
      { name: "description", label: "Description (optional)", maxlength: 255, value: item?.description }
    ],
    validate: values => firstError(checkNoHtml(values.name, "Name"), checkNoHtml(values.description, "Description")),
    onSubmit: values => {
      const body = { name: values.name.trim(), description: values.description.trim() || null };
      const save = item ? config.update(item[config.idKey], body) : config.create(body);
      return save.then(saved => { showToast(`${config.label} ${saved.name} saved`); renderAdmin(root); });
    }
  });
}

/* DELETE a genre/platform after the admin confirms (400 while it is still in use) */
function removeLookup(root, kind, item) {
  const config = LOOKUPS[kind];
  if (!confirm(`Delete the ${config.label.toLowerCase()} "${item.name}"?`)) return;
  config.remove(item[config.idKey])
    .then(() => { showToast(`${config.label} ${item.name} deleted`); renderAdmin(root); })
    .catch(showError);                    // e.g. "This genre still contains 2 game(s)."
}
