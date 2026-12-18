/*
 * The "add a game to my collection" and "edit an entry" dialogs.
 * Shared by the dashboard, library, wishlist, catalog and discover views.
 */
import { getGames } from './services/game-service.js';
import { getPlatforms } from './services/platform-service.js';
import { addEntry, updateEntry, STATUS } from './services/collection-service.js';
import { openForm, showToast, showError } from './ui.js';
import { checkRatingForStatus } from './validation.js';

// Options for the status and rating dropdowns
const STATUS_OPTIONS = Object.values(STATUS).map(status => ({ value: status, label: status }));
const RATING_OPTIONS = [{ value: "", label: "No rating" }]
  .concat([5, 4, 3, 2, 1].map(n => ({ value: n, label: "★".repeat(n) + ` (${n})` })));

/* "Want to play" has no rating; "" in the form becomes null for the API */
function ratingValue(values) {
  return values.rating === "" ? null : Number(values.rating);
}

/*
 * Add-to-collection dialog. Loads the catalog and the platforms from the API first.
 * options.gameId preselects a game (e.g. clicked in the catalog), options.status a status.
 * onDone(entry) runs after the entry was saved.
 */
export function openAddToCollection(onDone, options = {}) {
  // Both lists are needed for the dropdowns; Promise.all waits for both requests
  Promise.all([getGames(), getPlatforms()])
    .then(([games, platforms]) => {
      if (games.length === 0) { showToast("The catalog is empty. An admin has to add games first.", "error"); return; }
      openForm({
        kicker: "YOUR COLLECTION",
        title: "Add a game",
        text: "Pick a game from the catalog and the platform you play it on.",
        submitLabel: "Add to collection ＋",
        fields: [
          { name: "game_id", label: "Game", type: "select", required: true, value: options.gameId,
            options: games.map(g => ({ value: g.game_id, label: g.title })) },
          [
            { name: "platform_id", label: "Platform", type: "select", required: true,
              options: platforms.map(p => ({ value: p.platform_id, label: p.name })) },
            { name: "status", label: "Status", type: "select", value: options.status || STATUS.WANT, options: STATUS_OPTIONS }
          ],
          { name: "rating", label: "Rating (optional)", type: "select", options: RATING_OPTIONS,
            help: "Only for games you are playing or have completed." }
        ],
        validate: values => checkRatingForStatus(values.status, values.rating),
        onSubmit: values => addEntry({
          game_id: Number(values.game_id),
          platform_id: Number(values.platform_id),
          status: values.status,
          rating: ratingValue(values)
        }).then(entry => {
          showToast(`${entry.title} added to your collection`);
          if (onDone) onDone(entry);
        })
      });
    })
    .catch(showError);
}

/* Edit status, rating and platform of an existing collection entry */
export function openEditEntry(entry, onDone) {
  getPlatforms()
    .then(platforms => {
      openForm({
        kicker: "YOUR COLLECTION",
        title: entry.title,
        text: "Change the status, your rating or the platform.",
        fields: [
          [
            { name: "status", label: "Status", type: "select", value: entry.status, options: STATUS_OPTIONS },
            { name: "platform_id", label: "Platform", type: "select", value: entry.platform_id,
              options: platforms.map(p => ({ value: p.platform_id, label: p.name })) }
          ],
          { name: "rating", label: "Rating", type: "select", value: entry.rating ?? "", options: RATING_OPTIONS }
        ],
        validate: values => checkRatingForStatus(values.status, values.rating),
        onSubmit: values => updateEntry(entry.user_game_id, {
          status: values.status,
          platform_id: Number(values.platform_id),
          rating: ratingValue(values)
        }).then(updated => {
          showToast(`${updated.title} updated`);
          if (onDone) onDone(updated);
        })
      });
    })
    .catch(showError);
}
