/* The shared game catalog: /games (read: everyone, write: admins). */
import { request } from './api.js';

/* All games; filters = {search: "port", genre_id: 2} (both optional) */
export function getGames(filters = {}) {
  const query = $.param(filters);                     // {genre_id: 2} -> "genre_id=2"
  return request("GET", "/games" + (query ? "?" + query : ""));
}

/* GET one game */
export function getGame(id) {
  return request("GET", "/games/" + id);
}

/* POST a new game (admins) */
export function createGame(game) {
  return request("POST", "/games", game);
}

/* PUT changes to a game (admins) */
export function updateGame(id, game) {
  return request("PUT", "/games/" + id, game);
}

/* DELETE a game (admins) */
export function deleteGame(id) {
  return request("DELETE", "/games/" + id);
}
