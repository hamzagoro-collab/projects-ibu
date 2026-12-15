/*
 * Overview page: personal numbers, recently added games, progress bars and the genre chart.
 * Data: GET /user-games/stats and GET /user-games (only the logged-in user's collection).
 */
import { getStats, getCollection } from './services/collection-service.js';
import { currentUser } from './services/auth-service.js';
import { gameCard, bind, slot, escapeHtml, emptyState, loadingState, showError, setLibraryCount } from './ui.js';
import { openAddToCollection } from './collection-forms.js';

const GENRE_COLORS = ["#a78bfa", "#72e0ba", "#f5b66b", "#f18d9b", "#7aa7ff", "#c5a3ff", "#5fd0e0"];

/* Runs once when the template is loaded: the "Add a game" button */
export function initDashboard(root) {
  root.querySelector(".js-open-add").addEventListener("click", () => openAddToCollection(() => renderDashboard(root)));
}

/* Runs every time the page is shown: loads fresh numbers from the API */
export function renderDashboard(root) {
  bind(root, "username", currentUser()?.username || "");
  slot(root, "recent-games").innerHTML = loadingState();

  Promise.all([getStats(), getCollection()])
    .then(([stats, entries]) => {
      // The four number cards
      bind(root, "total", stats.total);
      bind(root, "playing", stats.by_status["Playing"]);
      bind(root, "completed", stats.by_status["Completed"]);
      bind(root, "wishlist", stats.by_status["Want to play"]);
      setLibraryCount(stats.total);

      // Newest entries first (higher user_game_id = added later)
      const newest = [...entries].sort((a, b) => b.user_game_id - a.user_game_id);
      slot(root, "recent-games").innerHTML = newest.slice(0, 4).map(entry => gameCard(entry)).join("")
        || emptyState("Your collection is empty", "Add your first game with the button above.");
      slot(root, "activity").innerHTML = newest.slice(0, 4).map(activityItem).join("")
        || emptyState("Nothing yet", "Games you add will show up here.");

      renderProgress(root, stats);
      renderGenreBreakdown(root, stats.by_genre);
    })
    .catch(showError);
}

/* One line of the "recently in your collection" list */
function activityItem(entry) {
  const text = entry.status === "Completed" ? "Completed" : entry.status === "Playing" ? "Currently playing" : "On the wishlist";
  return `<div class="activity-item">
      <div class="activity-thumb">${escapeHtml(entry.title.charAt(0))}</div>
      <div class="activity-copy"><strong>${escapeHtml(entry.title)}</strong><span>${text} · ${escapeHtml(entry.platform_name)}</span></div>
      <span class="activity-time">${escapeHtml(entry.date_added)}</span>
    </div>`;
}

/* Progress bars: share of each status in the whole collection */
function renderProgress(root, stats) {
  root.querySelectorAll("[data-progress]").forEach(row => {
    const value = stats.by_status[row.dataset.progress] || 0;
    const percent = stats.total ? Math.round(value / stats.total * 100) : 0;
    row.querySelector("[data-progress-text]").textContent = `${value} · ${percent}%`;
    row.querySelector("[data-progress-fill]").style.width = `${percent}%`;
  });
}

/* Genre legend (always) + Chart.js doughnut (only if the Chart.js script loaded) */
function renderGenreBreakdown(root, genres) {
  slot(root, "genre-list").innerHTML = genres.map((genre, i) =>
    `<div class="genre-row"><span class="genre-dot" style="background:${GENRE_COLORS[i % GENRE_COLORS.length]}"></span><span>${escapeHtml(genre.genre_name)}</span><strong>${genre.total_games}</strong></div>`
  ).join("") || emptyState("No genres yet", "Add games to see your favourite genres.");

  const canvas = root.querySelector("[data-genre-chart]");
  const hasChart = canvas && typeof Chart !== "undefined" && genres.length > 0;
  root.querySelector(".genre-layout").classList.toggle("no-chart", !hasChart);
  if (!hasChart) return;
  // A canvas can only hold one chart: remove the old one before drawing the new numbers
  Chart.getChart(canvas)?.destroy();
  new Chart(canvas, {
    type: "doughnut",
    data: {
      labels: genres.map(g => g.genre_name),
      datasets: [{
        data: genres.map(g => g.total_games),
        backgroundColor: genres.map((g, i) => GENRE_COLORS[i % GENRE_COLORS.length]),
        borderColor: "#121925"
      }]
    },
    options: { plugins: { legend: { display: false } } }
  });
}
