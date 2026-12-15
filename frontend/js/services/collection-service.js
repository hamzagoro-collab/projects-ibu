/*
 * The user's collection (library + wishlist): /user-games.
 * The backend only returns the logged-in user's own entries (admins may pass user_id).
 */
import { request } from './api.js';

// The three statuses the database allows
export const STATUS = { PLAYING: "Playing", COMPLETED: "Completed", WANT: "Want to play" };

/* filters = {status: "Playing", search: "zel", user_id: 2} (all optional) */
export function getCollection(filters = {}) {
  const query = $.param(filters);
  return request("GET", "/user-games" + (query ? "?" + query : ""));
}

/* {total, by_status: {Playing: 3, ...}, by_genre: [{genre_name, total_games}]} */
export function getStats() {
  return request("GET", "/user-games/stats");
}

/* entry = {game_id, platform_id, status, rating} */
export function addEntry(entry) {
  return request("POST", "/user-games", entry);
}

/* changes = any of {status, rating, platform_id} */
export function updateEntry(id, changes) {
  return request("PUT", "/user-games/" + id, changes);
}

/* DELETE one entry */
export function removeEntry(id) {
  return request("DELETE", "/user-games/" + id);
}
