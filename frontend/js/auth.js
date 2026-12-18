/*
 * Login and registration pages.
 * On success the backend returns a JWT; auth-service.js stores it and we go to the dashboard.
 */
import { login, register } from './services/auth-service.js';
import { showToast } from './ui.js';
import { checkEmail, checkUsername, checkPassword, checkPasswordsMatch, firstError } from './validation.js';

/* Shows (or hides, with "") the red message under a form */
function setFormError(form, message) {
  const box = form.querySelector(".form-error");
  box.textContent = message;
  box.classList.toggle("hidden", !message);
}

/* Runs once when the login template is loaded */
export function initLogin(root) {
  const form = root.querySelector("#login-form");
  form.addEventListener("submit", e => {
    e.preventDefault();
    const email = form.email.value.trim();
    const password = form.password.value;
    // Client-side checks first; the browser's own (required, type=email) run via checkValidity
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const error = checkEmail(email);
    if (error) { setFormError(form, error); return; }

    setFormError(form, "");
    form.querySelector("button[type=submit]").disabled = true;
    login(email, password)
      .then(user => {
        form.reset();
        showToast(`Welcome back, ${user.username}!`);
        window.location.hash = "dashboard-main";
      })
      .catch(err => setFormError(form, err.message))        // e.g. "Invalid email or password."
      .finally(() => { form.querySelector("button[type=submit]").disabled = false; });
  });
}

/* Runs once when the register template is loaded */
export function initRegister(root) {
  const form = root.querySelector("#register-form");
  form.addEventListener("submit", e => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const username = form.username.value.trim();
    const email = form.email.value.trim();
    const password = form.password.value;
    // Same rules as the backend, so most mistakes are caught before the request
    const error = firstError(
      checkUsername(username),
      checkEmail(email),
      checkPassword(password),
      checkPasswordsMatch(password, form["confirm-password"].value)
    );
    if (error) { setFormError(form, error); return; }

    setFormError(form, "");
    form.querySelector("button[type=submit]").disabled = true;
    register(username, email, password)
      .then(user => {
        form.reset();
        showToast(`Welcome to GameVault, ${user.username}!`);
        window.location.hash = "dashboard-main";
      })
      .catch(err => setFormError(form, err.message))        // e.g. "Username 'x' is already taken."
      .finally(() => { form.querySelector("button[type=submit]").disabled = false; });
  });
}
