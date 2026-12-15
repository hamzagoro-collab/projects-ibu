/*
 * Profile page: the logged-in user's account. Edit username, email and password
 * (PUT /users/{id}) or delete the account (DELETE /users/{id}).
 */
import { currentUser, refreshUser, setCurrentUser, logout } from './services/auth-service.js';
import { updateUser, deleteUser } from './services/user-service.js';
import { getStats } from './services/collection-service.js';
import { bind, showToast, showError, updateUserChrome } from './ui.js';
import { checkUsername, checkEmail, checkPassword, checkPasswordsMatch, firstError } from './validation.js';

/* Runs once: the save and delete buttons */
export function initProfile(root) {
  const form = root.querySelector("#profile-form");
  const errorBox = root.querySelector(".form-error");

  form.addEventListener("submit", e => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const user = currentUser();
    const password = form.password.value;
    const body = { username: form.username.value.trim(), email: form.email.value.trim() };
    // The password is optional: only checked and sent when something was typed
    const error = firstError(
      checkUsername(body.username),
      checkEmail(body.email),
      password ? checkPassword(password) : null,
      password ? checkPasswordsMatch(password, form["confirm-password"].value) : null
    );
    errorBox.textContent = error || "";
    errorBox.classList.toggle("hidden", !error);
    if (error) return;
    if (password) body.password = password;

    updateUser(user.user_id, body)
      .then(updated => {
        setCurrentUser(updated);               // keep the stored user in sync
        updateUserChrome(updated);
        form.password.value = "";
        form["confirm-password"].value = "";
        showToast("Your account was saved");
        renderProfile(root);
      })
      .catch(err => { errorBox.textContent = err.message; errorBox.classList.remove("hidden"); });
  });

  root.querySelector("#delete-account-btn").addEventListener("click", () => {
    const user = currentUser();
    if (!confirm("Delete your account and your whole collection? This cannot be undone.")) return;
    deleteUser(user.user_id)
      .then(() => {
        logout();
        updateUserChrome(null);
        showToast("Your account was deleted");
        window.location.hash = "hero-main";
      })
      .catch(showError);                       // e.g. the last admin cannot be deleted
  });
}

/* Runs every time the page is shown: fresh account data from GET /auth/me */
export function renderProfile(root) {
  refreshUser()
    .then(user => {
      const form = root.querySelector("#profile-form");
      form.username.value = user.username;
      form.email.value = user.email;
      bind(root, "username", user.username);
      bind(root, "initial", user.username.charAt(0).toUpperCase());
      bind(root, "member-since", "Member since " + String(user.created_at).slice(0, 10));
      bind(root, "role", user.role === "admin" ? "✦ Administrator" : "✦ Player");
      updateUserChrome(user);
    })
    .catch(showError);
  getStats().then(stats => bind(root, "total", stats.total)).catch(showError);
}
