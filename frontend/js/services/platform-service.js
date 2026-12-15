/* Platforms: /platforms (read: everyone, write: admins). */
import { request } from './api.js';

/* GET all platforms */
export function getPlatforms() {
  return request("GET", "/platforms");
}

/* POST a new platform {name, description} (admins) */
export function createPlatform(platform) {
  return request("POST", "/platforms", platform);
}

/* PUT changes to a platform (admins) */
export function updatePlatform(id, platform) {
  return request("PUT", "/platforms/" + id, platform);
}

/* DELETE a platform (admins; 400 while collection entries use it) */
export function deletePlatform(id) {
  return request("DELETE", "/platforms/" + id);
}
