/*
 * Wishlist: the collection entries with status "Want to play".
 * "Start playing" moves a game to Playing. Data: GET /user-games?status=Want to play
 */
import { getCollection, updateEntry, removeEntry, STATUS } from './services/collection-service.js';
import { gameCard, cardButton, slot, emptyState, loadingState, showToast, showError } from './ui.js';
import { openAddToCollection, openEditEntry } from './collection-forms.js';
import { matchesSearch } from './state.js';

let entries = [];

/* Runs once: the "Add" button and the card buttons */
export function initWishlist(root) {
  // Games added from this page go straight onto the wishlist
  root.querySelector(".js-open-add").addEventListener("click", () =>
    openAddToCollection(() => renderWishlist(root), { status: STATUS.WANT }));

  slot(root, "wishlist-games").addEventListener("click", e => {
    const button = e.target.closest("[data-action]");
    if (!button) return;
    const entry = entries.find(item => item.user_game_id === Number(button.dataset.id));
    if (button.dataset.action === "play") startPlaying(root, entry);
    if (button.dataset.action === "edit") openEditEntry(entry, () => renderWishlist(root));
    if (button.dataset.action === "remove") {
      if (!confirm(`Remove "${entry.title}" from your wishlist?`)) return;
      removeEntry(entry.user_game_id)
        .then(() => { showToast(`${entry.title} removed`); renderWishlist(root); })
        .catch(showError);
    }
  });
}

/* Runs every time the page is shown: loads the wishlist from the API */
export function renderWishlist(root) {
  slot(root, "wishlist-games").innerHTML = loadingState();
  getCollection({ status: STATUS.WANT })
    .then(list => { entries = list; drawWishlist(root); })
    .catch(showError);
}

/* Draws the loaded entries, filtered by the top-bar search */
export function drawWishlist(root) {
  const list = entries.filter(e => matchesSearch(e.title, e.genre_name, e.platform_name));
  slot(root, "wishlist-games").innerHTML = list.map(entry => gameCard(entry,
    cardButton("play", entry.user_game_id, "▶ Start playing") +
    cardButton("edit", entry.user_game_id, "Edit") +
    cardButton("remove", entry.user_game_id, "Remove", "danger")
  )).join("") || emptyState("Your wishlist is clear", "Add a game with the status “Want to play”.");
}

/* PUT status=Playing (the backend refuses it for games that are not released yet) */
function startPlaying(root, entry) {
  updateEntry(entry.user_game_id, { status: STATUS.PLAYING })
    .then(() => { showToast(`Have fun with ${entry.title}!`); renderWishlist(root); })
    .catch(showError);
}
