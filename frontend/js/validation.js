/*
 * Client-side validation rules. They mirror the backend's rules (utils/Validator.php,
 * UserService, GameService) so the user sees a mistake before the request is sent.
 * The backend still checks everything again: client-side checks can be bypassed.
 *
 * Every function returns an error message, or null when the value is fine.
 */

/* 3-50 characters: letters, digits and underscores (like UserService::validate) */
export function checkUsername(value) {
  if (!/^[A-Za-z0-9_]{3,50}$/.test(value.trim())) {
    return "Username: 3-50 characters, only letters, digits and underscores.";
  }
  return null;
}

/* A simple "something@something.something" check, max 120 characters */
export function checkEmail(value) {
  const email = value.trim();
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Please enter a valid email address.";
  }
  return null;
}

/* 8-72 characters with at least one letter and one number (like Validator::password) */
export function checkPassword(value) {
  if (value.length < 8 || value.length > 72 || !/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
    return "Password: 8-72 characters, including a letter and a number.";
  }
  return null;
}

/* The two password fields must be the same */
export function checkPasswordsMatch(password, confirm) {
  return password === confirm ? null : "The passwords do not match.";
}

/* The backend refuses < and > in text (protection against HTML/JavaScript injection) */
export function checkNoHtml(value, label) {
  return /[<>]/.test(value) ? `${label} must not contain < or >.` : null;
}

/* A game on the wishlist ("Want to play") cannot have a rating yet */
export function checkRatingForStatus(status, rating) {
  if (status === "Want to play" && rating !== "" && rating !== null) {
    return "A game you only want to play cannot be rated yet.";
  }
  return null;
}

/* Returns the first error of a list of checks, or null when all passed */
export function firstError(...errors) {
  return errors.find(error => error) || null;
}
