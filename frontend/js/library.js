/*
 * "My library": the whole collection of the logged-in user, with status filter,
 * sorting and the search box from the top bar. Each card can be edited or removed.
 * Data: GET/PUT/DELETE /user-games
 */
import { getCollection, removeEntry } from './services/collection-service.js';
import { gameCard, cardButton, bind, emptyState, loadingState, showToast, showError, setLibraryCount } from './ui.js';
import { openAddToCollection, openEditEntry } from './collection-forms.js';
import { matchesSearch } from './state.js';

let entries = [];          // the last list loaded from the API (used for sorting/searching without reloading)

/* Runs once when the template is loaded: filters, "Add" button and the card buttons */
export function initLibrary(root) {
  root.querySelector("#status-filter").addEventListener("change", () => renderLibrary(root));   // new API call
  root.querySelector("#sort-filter").addEventListener("change", () => drawLibrary(root));      // only redraw
  root.querySelector(".js-open-add").addEventListener("click", () => openAddToCollection(() => renderLibrary(root)));

  // One click handler for all cards ("event delegation"): data-action says which button was clicked
  root.querySelector("#library-games").addEventListener("click", e => {
    const button = e.target.closest("[data-action]");
    if (!button) return;
    const entry = entries.find(item => item.user_game_id === Number(button.dataset.id));
    if (button.dataset.action === "edit") openEditEntry(entry, () => renderLibrary(root));
    if (button.dataset.action === "remove") removeFromLibrary(root, entry);
  });
}

/* Runs every time the page is shown (and after a change): loads the collection from the API */
export function renderLibrary(root) {
  const status = root.querySelector("#status-filter").value;
  root.querySelector("#library-games").innerHTML = loadingState();
  // The status filter is done by the backend (?status=Playing)
  getCollection(status === "All" ? {} : { status })
    .then(list => {
      entries = list;
      if (status === "All") setLibraryCount(list.length);
      drawLibrary(root);
    })
    .catch(showError);
}

/* Applies search + sorting to the loaded entries and draws the cards */
export function drawLibrary(root) {
  const sort = root.querySelector("#sort-filter").value;
  const list = entries.filter(e => matchesSearch(e.title, e.genre_name, e.platform_name));
  if (sort === "recent") list.sort((a, b) => b.user_game_id - a.user_game_id);
  if (sort === "az") list.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === "year") list.sort((a, b) => String(b.release_date || "").localeCompare(String(a.release_date || "")));
  if (sort === "rating") list.sort((a, b) => (b.rating || 0) - (a.rating || 0));

  root.querySelector("#library-games").innerHTML = list.map(entry => gameCard(entry,
    cardButton("edit", entry.user_game_id, "Edit") + cardButton("remove", entry.user_game_id, "Remove", "danger")
  )).join("") || emptyState("No games found", "Try another search or filter, or add a game to your collection.");
  bind(root, "shown-count", `${list.length} ${list.length === 1 ? "game" : "games"} shown`);
}

/* DELETE /user-games/{id} after the user confirms */
function removeFromLibrary(root, entry) {
  if (!confirm(`Remove "${entry.title}" (${entry.platform_name}) from your collection?`)) return;
  removeEntry(entry.user_game_id)
    .then(() => { showToast(`${entry.title} removed`); renderLibrary(root); })
    .catch(showError);
}
