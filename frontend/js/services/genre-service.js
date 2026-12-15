/* Genres: /genres (read: everyone, write: admins). */
import { request } from './api.js';

/* GET all genres */
export function getGenres() {
  return request("GET", "/genres");
}

/* POST a new genre {name, description} (admins) */
export function createGenre(genre) {
  return request("POST", "/genres", genre);
}

/* PUT changes to a genre (admins) */
export function updateGenre(id, genre) {
  return request("PUT", "/genres/" + id, genre);
}

/* DELETE a genre (admins; 400 while games use it) */
export function deleteGenre(id) {
  return request("DELETE", "/genres/" + id);
}
