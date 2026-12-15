/*
 * The ONLY place that talks to the backend over HTTP (jQuery AJAX).
 * Every other service file (game-service.js, ...) calls request() from here.
 *
 * - Sends the JWT as "Authorization: Bearer <token>" with every request.
 * - Sends and receives JSON.
 * - 401 (not logged in / token expired): forgets the token and sends the user to the login page.
 * - 403 (not allowed): shows a message.
 * - Returns a Promise: .then(data) on success, .catch(error) with {status, message} on failure.
 */
import { API_BASE_URL, TOKEN_KEY, USER_KEY } from '../config.js';
import { showToast } from '../ui.js';

/**
 * request("GET", "/games") or request("POST", "/games", {title: "Portal 2"}).
 * options.auth = false for login/register: their 401 means "wrong password", not "session expired".
 */
export function request(method, path, data = null, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);

  return new Promise((resolve, reject) => {
    $.ajax({
      url: API_BASE_URL + path,
      method: method,
      dataType: "json",                                       // we expect JSON back
      contentType: "application/json",                        // and send JSON
      data: data === null ? undefined : JSON.stringify(data),
      headers: token ? { Authorization: "Bearer " + token } : {}
    })
      .done(response => resolve(response))
      .fail(xhr => reject(handleError(xhr, options)));
  });
}

/* Turns a failed jQuery request into {status, message, handled} and reacts to 401 / 403. */
function handleError(xhr, options) {
  // Our backend answers errors as {"status": 404, "error": "Game not found."}
  const message = xhr.responseJSON?.error
    || (xhr.status === 0 ? "Cannot reach the server. Is the backend running?" : "Something went wrong.");
  const error = { status: xhr.status, message: message, handled: false };

  if (xhr.status === 401 && options.auth !== false) {
    // The token is missing, wrong or expired: log out locally and go to the login page
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    showToast(message + " Please log in.", "error");
    window.location.hash = "login-main";
    error.handled = true;
  } else if (xhr.status === 403) {
    // Logged in, but this role may not do it
    showToast("Access denied: " + message, "error");
    error.handled = true;
  }
  return error;
}
