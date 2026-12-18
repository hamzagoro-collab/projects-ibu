/*
 * External API feature: the RAWG video game database.
 * The browser calls OUR backend (/external/games), which calls RAWG with the secret key.
 */
import { request } from './api.js';

/* Search RAWG by title -> {search, page, total, has_next, results: [...]} */
export function searchExternalGames(text, page = 1) {
  return request("GET", "/external/games?" + $.param({ search: text, page: page, page_size: 12 }));
}

/* One RAWG game with its description */
export function getExternalGame(externalId) {
  return request("GET", "/external/games/" + externalId);
}
