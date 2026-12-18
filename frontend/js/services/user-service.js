/* User accounts: /users (list/create: admins; one account: yourself or an admin). */
import { request } from './api.js';

/* GET all users (admins) */
export function getUsers() {
  return request("GET", "/users");
}

/* POST a new account with a chosen role (admins) */
export function createUser(user) {
  return request("POST", "/users", user);
}

/* user = {username, email} plus optional password and (admins only) role */
export function updateUser(id, user) {
  return request("PUT", "/users/" + id, user);
}

/* DELETE an account (yourself or, for admins, anybody) */
export function deleteUser(id) {
  return request("DELETE", "/users/" + id);
}
