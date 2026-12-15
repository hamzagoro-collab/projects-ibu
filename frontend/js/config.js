/*
 * Frontend configuration.
 *
 * API_BASE_URL is where the FlightPHP backend answers. The frontend and the backend
 * sit next to each other (project/frontend and project/backend), so "../backend"
 * relative to this page works locally (php -S, XAMPP) and after deployment.
 * Change it to a full URL (e.g. "https://api.example.com") if the backend is hosted elsewhere.
 */
export const API_BASE_URL = new URL("../backend", window.location.href).href;

// Keys under which the JWT and the logged-in user are kept in the browser's localStorage
export const TOKEN_KEY = "gamevault_token";
export const USER_KEY = "gamevault_user";
