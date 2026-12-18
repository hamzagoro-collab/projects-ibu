/*
 * Login, registration, logout and "who is logged in".
 * The JWT and the user object are kept in localStorage, so a page reload keeps you logged in.
 */
import { request } from './api.js';
import { TOKEN_KEY, USER_KEY } from '../config.js';

/* Saves the token and the user that the backend sent after login/registration. */
function saveSession(result) {
  localStorage.setItem(TOKEN_KEY, result.token);
  localStorage.setItem(USER_KEY, JSON.stringify(result.user));
  return result.user;
}

/* POST /auth/login -> stores the token, resolves with the user */
export function login(email, password) {
  return request("POST", "/auth/login", { email, password }, { auth: false }).then(saveSession);
}

/* POST /auth/register -> the backend logs the new user in right away */
export function register(username, email, password) {
  return request("POST", "/auth/register", { username, email, password }, { auth: false }).then(saveSession);
}

/* GET /auth/me -> the current user from the database (e.g. after an admin changed the role) */
export function refreshUser() {
  return request("GET", "/auth/me").then(user => {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    return user;
  });
}

/* Forgets the session in this browser (a JWT cannot be "deleted" on the server; it just expires). */
export function logout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

/* Updates the stored user after the profile was edited */
export function setCurrentUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

/* The logged-in user {user_id, username, email, role, created_at} or null */
export function currentUser() {
  const json = localStorage.getItem(USER_KEY);
  return json ? JSON.parse(json) : null;
}

/* true when a token and a user are stored */
export function isLoggedIn() {
  return !!localStorage.getItem(TOKEN_KEY) && !!currentUser();
}

/* true when the logged-in user has the admin role (only for the UI; the backend checks again) */
export function isAdmin() {
  return currentUser()?.role === "admin";
}
