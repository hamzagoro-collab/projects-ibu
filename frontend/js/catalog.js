/*
 * Game catalog: every game in the database (GET /games, filter by genre).
 * Everyone: "Add to my collection". Admins also: create, edit and delete games.
 */
import { getGames, createGame, updateGame, deleteGame } from './services/game-service.js';
import { getGenres } from './services/genre-service.js';
import { isAdmin } from './services/auth-service.js';
import { gameCard, cardButton, bind, emptyState, loadingState, openForm, showToast, showError, escapeHtml } from './ui.js';
import { openAddToCollection } from './collection-forms.js';
import { checkNoHtml, firstError } from './validation.js';
import { matchesSearch } from './state.js';

let games = [];            // last loaded catalog
let genres = [];           // genres for the filter and the game form

/* Runs once: genre filter, admin "New game" button and the card buttons */
export function initCatalog(root) {
  root.querySelector("#genre-filter").addEventListener("change", () => renderCatalog(root));
  root.querySelector("#new-game-btn").addEventListener("click", () => openGameForm(null, () => renderCatalog(root)));

  root.querySelector("#catalog-games").addEventListener("click", e => {
    const button = e.target.closest("[data-action]");
    if (!button) return;
    const game = games.find(g => g.game_id === Number(button.dataset.id));
    if (button.dataset.action === "collect") openAddToCollection(null, { gameId: game.game_id });
    if (button.dataset.action === "edit") openGameForm(game, () => renderCatalog(root));
    if (button.dataset.action === "delete") removeGame(root, game);
  });
}

/* Runs every time the page is shown: loads genres + games */
export function renderCatalog(root) {
  const filter = root.querySelector("#genre-filter");
  const genreId = filter.value;
  root.querySelector("#catalog-games").innerHTML = loadingState();

  Promise.all([getGenres(), getGames(genreId ? { genre_id: genreId } : {})])
    .then(([genreList, gameList]) => {
      genres = genreList;
      games = gameList;
      // Rebuild the genre dropdown from the database, keeping the current choice
      filter.innerHTML = `<option value="">All genres</option>` + genres.map(g =>
        `<option value="${g.genre_id}" ${String(g.genre_id) === genreId ? "selected" : ""}>${escapeHtml(g.name)}</option>`).join("");
      drawCatalog(root);
    })
    .catch(showError);
}

/* Draws the cards; admins get Edit/Delete buttons */
export function drawCatalog(root) {
  const admin = isAdmin();
  const list = games.filter(g => matchesSearch(g.title, g.genre_name));
  root.querySelector("#catalog-games").innerHTML = list.map(game => gameCard(game,
    cardButton("collect", game.game_id, "＋ Add to my collection") +
    (admin ? cardButton("edit", game.game_id, "Edit") + cardButton("delete", game.game_id, "Delete", "danger") : "")
  )).join("") || emptyState("No games found", "Try another genre or search.");
  bind(root, "shown-count", `${list.length} ${list.length === 1 ? "game" : "games"}`);
}

/*
 * Create (game = null) or edit a catalog game. Admin only (the backend checks it too: 403).
 * onSaved runs after a successful save. prefill fills a NEW game's form
 * (the Discover page uses it with data from RAWG).
 */
export function openGameForm(game, onSaved, prefill = {}) {
  const data = game || prefill;
  openForm({
    kicker: "CATALOG · ADMIN",
    title: game ? "Edit game" : "New game",
    fields: [
      { name: "title", label: "Title", required: true, maxlength: 150, value: data.title },
      { name: "description", label: "Description", type: "textarea", maxlength: 5000, value: data.description },
      [
        { name: "release_date", label: "Release date", type: "date", value: data.release_date },
        { name: "genre_id", label: "Genre", type: "select", value: data.genre_id ?? "",
          options: [{ value: "", label: "No genre" }].concat(genres.map(g => ({ value: g.genre_id, label: g.name }))) }
      ],
      { name: "cover_url", label: "Cover image URL (optional)", type: "url", maxlength: 500, value: data.cover_url,
        help: "A link to an image, e.g. from the Discover page." }
    ],
    validate: values => firstError(
      checkNoHtml(values.title, "Title"),
      checkNoHtml(values.description, "Description")
    ),
    onSubmit: values => {
      // Empty optional fields are sent as null
      const body = {
        title: values.title.trim(),
        description: values.description.trim() || null,
        release_date: values.release_date || null,
        genre_id: values.genre_id ? Number(values.genre_id) : null,
        cover_url: values.cover_url.trim() || null
      };
      const save = game ? updateGame(game.game_id, body) : createGame(body);
      return save.then(saved => {
        showToast(`${saved.title} ${game ? "updated" : "added to the catalog"}`);
        if (onSaved) onSaved(saved);
      });
    }
  });
}

/* DELETE /games/{id}: also removes the game from every collection, so ask first */
function removeGame(root, game) {
  if (!confirm(`Delete "${game.title}" from the catalog? It is also removed from every player's collection.`)) return;
  deleteGame(game.game_id)
    .then(() => { showToast(`${game.title} deleted`); renderCatalog(root); })
    .catch(showError);
}

/* Lets the Discover page reuse the genre list for its "import" form */
export function setGenres(list) {
  genres = list;
}
