/*
 * Discover page: the external API feature.
 * Searches the RAWG database through our backend (GET /external/games) and shows the
 * results as cards with cover, RAWG rating, Metacritic score, genres and platforms.
 *   - Game already in our catalog -> "Add to my collection"
 *   - Not in the catalog, admin    -> "Import to catalog" (prefilled form, POST /games)
 *   - Not in the catalog, player   -> a note that an admin has to add it
 * If RAWG is down or slow, the backend answers 503 and a friendly message is shown;
 * the rest of the app keeps working.
 */
import { searchExternalGames, getExternalGame } from './services/rawg-service.js';
import { getGames } from './services/game-service.js';
import { getGenres } from './services/genre-service.js';
import { isAdmin } from './services/auth-service.js';
import { escapeHtml, bind, emptyState, loadingState, showError, yearOf } from './ui.js';
import { openAddToCollection } from './collection-forms.js';
import { openGameForm, setGenres } from './catalog.js';

let results = [];          // RAWG results shown on the page
let catalog = [];          // our own games, to know which RAWG results are already in the catalog
let genres = [];
let lastSearch = "";
let page = 1;

/* Runs once: search form, "load more" and the card buttons */
export function initDiscover(root) {
  root.querySelector("#discover-form").addEventListener("submit", e => {
    e.preventDefault();
    const input = root.querySelector("#discover-search");
    const text = input.value.trim();
    // Client-side check: the backend needs 2-100 characters
    if (text.length < 2) {
      bind(root, "result-info", "Type at least 2 characters.");
      input.focus();
      return;
    }
    lastSearch = text;
    page = 1;
    results = [];
    search(root);
  });

  root.querySelector("#discover-next").addEventListener("click", () => { page++; search(root); });

  root.querySelector("#discover-results").addEventListener("click", e => {
    const button = e.target.closest("[data-action]");
    if (!button) return;
    const game = results.find(r => r.external_id === Number(button.dataset.id));
    if (button.dataset.action === "collect") openAddToCollection(null, { gameId: catalogMatch(game).game_id });
    if (button.dataset.action === "import") importGame(root, game);
  });
}

/* Runs every time the page is shown: refreshes our catalog and genres (for matching/importing) */
export function renderDiscover(root) {
  Promise.all([getGames(), getGenres()])
    .then(([gameList, genreList]) => {
      catalog = gameList;
      genres = genreList;
      if (results.length) drawResults(root);
    })
    .catch(showError);
}

/* GET /external/games?search=...&page=... */
function search(root) {
  const box = root.querySelector("#discover-results");
  if (page === 1) box.innerHTML = loadingState();
  bind(root, "result-info", "");
  searchExternalGames(lastSearch, page)
    .then(data => {
      results = results.concat(data.results);
      bind(root, "result-info", `${data.total.toLocaleString()} games found for “${data.search}”`);
      root.querySelector("#discover-more").classList.toggle("hidden", !data.has_next);
      drawResults(root);
    })
    .catch(error => {
      // 503 (RAWG down/slow) or 400: show the backend's friendly message in the page
      root.querySelector("#discover-more").classList.add("hidden");
      box.innerHTML = emptyState("Game discovery is unavailable", error.message + " The rest of GameVault keeps working.");
    });
}

/* The catalog game with the same title (case-insensitive), or undefined */
function catalogMatch(game) {
  return catalog.find(g => g.title.toLowerCase() === String(game.title).toLowerCase());
}

/* Draws the RAWG results */
function drawResults(root) {
  const admin = isAdmin();
  root.querySelector("#discover-results").innerHTML = results.map(game => {
    const inCatalog = catalogMatch(game);
    let action;
    if (inCatalog) {
      action = `<button type="button" class="card-button" data-action="collect" data-id="${game.external_id}">＋ Add to my collection</button>`;
    } else if (admin) {
      action = `<button type="button" class="card-button" data-action="import" data-id="${game.external_id}">⇩ Import to catalog</button>`;
    } else {
      action = `<span class="field-help">Not in the catalog yet. Ask an admin to import it.</span>`;
    }
    return rawgCard(game, action, inCatalog);
  }).join("") || emptyState("No games found", "Try another title.");
}

/* One RAWG result card (cover image from RAWG, ratings, genres, platforms) */
function rawgCard(game, action, inCatalog) {
  const cover = game.cover_url
    ? `<div class="game-cover has-image" style="background-image:url('${escapeHtml(game.cover_url)}')"><span class="cover-label">${escapeHtml(game.title)}</span></div>`
    : `<div class="game-cover"><span class="cover-label">${escapeHtml(game.title)}</span></div>`;
  return `<article class="game-card">
    ${cover}
    <div class="game-info">
      <div class="game-title" title="${escapeHtml(game.title)}">${escapeHtml(game.title)}</div>
      <div class="game-meta"><span>${escapeHtml(game.genres.slice(0, 2).join(", ") || "No genre")}</span><span>${yearOf(game.release_date)}</span></div>
      <div class="game-meta">
        <span>★ ${game.rating ? Number(game.rating).toFixed(1) : "–"} RAWG</span>
        ${game.metacritic ? `<span class="metacritic">${escapeHtml(game.metacritic)} MC</span>` : ""}
      </div>
      <div class="game-platforms">${escapeHtml(game.platforms.slice(0, 4).join(" · "))}</div>
      ${inCatalog ? `<span class="status status-completed">In the catalog</span>` : ""}
      <div class="card-actions">${action}</div>
    </div>
  </article>`;
}

/*
 * Admin: copy a RAWG game into our catalog. Loads the description from RAWG first,
 * then opens the normal "New game" form prefilled, so the admin can check it before saving.
 */
function importGame(root, game) {
  getExternalGame(game.external_id)
    .then(details => {
      // Use our genre with the same name as RAWG's first genre, if we have one
      const genre = genres.find(g => details.genres.some(name => name.toLowerCase() === g.name.toLowerCase()));
      setGenres(genres);
      openGameForm(null, () => renderDiscover(root), {
        title: details.title,
        // The backend refuses < and > and allows 5000 characters: drop HTML tags, then any stray < or >
        description: (details.description || "").replace(/<[^>]*>/g, "").replace(/[<>]/g, "").slice(0, 5000),
        release_date: details.release_date || "",
        genre_id: genre ? genre.genre_id : "",
        cover_url: details.cover_url || ""
      });
    })
    .catch(showError);
}
