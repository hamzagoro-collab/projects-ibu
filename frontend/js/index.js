/*
 * Entry point of the single-page app.
 * Registers every page with jQuery SPApp, protects pages that need a login (or the admin role)
 * and wires the controls that are on every page (menu, search, log out, dialog).
 */
import { isLoggedIn, isAdmin, currentUser, refreshUser, logout } from './services/auth-service.js';
import { setChrome, setActiveNav, setTitle, closeSidebar, closeModal, initModal, updateUserChrome, showToast } from './ui.js';
import { state } from './state.js';
import { initDashboard, renderDashboard } from './dashboard.js';
import { initLibrary, renderLibrary, drawLibrary } from './library.js';
import { initWishlist, renderWishlist, drawWishlist } from './wishlist.js';
import { initCatalog, renderCatalog, drawCatalog } from './catalog.js';
import { initDiscover, renderDiscover } from './discover.js';
import { initProfile, renderProfile } from './profile.js';
import { initLogin, initRegister } from './auth.js';
import { initAdmin, renderAdmin } from './admin.js';

/*
 * One entry per <section> in index.html.
 *   chrome: show sidebar + topbar           auth: only for logged-in users     admin: only for admins
 *   init:   runs once after the template loads (event listeners)
 *   render: runs every time the page is shown (loads fresh data from the API)
 *   redraw: re-draws the loaded list when the search text changes (no new request)
 */
const views = {
  "dashboard-main": { title: "Overview",       auth: true,  init: initDashboard, render: renderDashboard },
  "library-main":   { title: "My library",     auth: true,  init: initLibrary,   render: renderLibrary,  redraw: drawLibrary },
  "wishlist-main":  { title: "Wishlist",       auth: true,  init: initWishlist,  render: renderWishlist, redraw: drawWishlist },
  "catalog-main":   { title: "Game catalog",   auth: true,  init: initCatalog,   render: renderCatalog,  redraw: drawCatalog },
  "discover-main":  { title: "Discover",       auth: true,  init: initDiscover,  render: renderDiscover },
  "profile-main":   { title: "Profile",        auth: true,  init: initProfile,   render: renderProfile },
  "admin-main":     { title: "Admin",          auth: true,  admin: true, init: initAdmin, render: renderAdmin },
  "login-main":     { title: "Log in",         chrome: false, init: initLogin },
  "register-main":  { title: "Create account", chrome: false, init: initRegister },
  "hero-main":      { title: "Welcome",        chrome: false, render: renderHero }
};

const root = id => document.getElementById(id);
let currentView = null;

/* SPApp loads views/<data-load> into each <section> the first time its #hash is opened */
const app = $.spapp({
  defaultView: "#hero-main",
  templateDir: "./views/"
});

Object.entries(views).forEach(([id, view]) => {
  app.route({
    view: id,
    onCreate: () => { if (view.init) view.init(root(id)); },
    onReady: () => {
      // Page guard: no token -> login page; not an admin -> back to the dashboard
      if (view.auth && !isLoggedIn()) {
        window.location.hash = "login-main";
        return;
      }
      if (view.admin && !isAdmin()) {
        showToast("Access denied: this page is only for administrators.", "error");
        window.location.hash = "dashboard-main";
        return;
      }
      // Logged-in users do not need the login/register pages
      if ((id === "login-main" || id === "register-main") && isLoggedIn()) {
        window.location.hash = "dashboard-main";
        return;
      }
      currentView = id;
      setChrome(view.chrome !== false);
      setActiveNav(id);
      setTitle(view.title);
      updateUserChrome(currentUser());
      closeSidebar();
      window.scrollTo(0, 0);
      if (view.render) view.render(root(id));
    }
  });
});

/* Landing page: different buttons for visitors and logged-in users */
function renderHero(section) {
  section.querySelectorAll("[data-when]").forEach(el => {
    const show = el.dataset.when === (isLoggedIn() ? "in" : "out");
    el.classList.toggle("hidden", !show);
  });
}

/* ---------- controls that exist on every page ---------- */

initModal();

// Any page change closes an open dialog
window.addEventListener("hashchange", closeModal);

// Log out: forget the token and go to the landing page
document.getElementById("logout-link").addEventListener("click", e => {
  e.preventDefault();
  logout();
  updateUserChrome(null);
  showToast("You are logged out.");
  window.location.hash = "hero-main";
});

// Top-bar search filters the list of the current page (library, wishlist or catalog)
document.getElementById("global-search").addEventListener("input", e => {
  state.searchTerm = e.target.value;
  const view = views[currentView];
  if (view && view.redraw) view.redraw(root(currentView));
  else if (state.searchTerm) window.location.hash = "library-main";
});

// Mobile: the ☰ button opens and closes the sidebar
document.getElementById("mobile-menu").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
});

/* ---------- start ---------- */

updateUserChrome(currentUser());
// A saved token may be expired or the role may have changed: ask the backend who we are.
// A 401 here makes api.js log out and open the login page.
if (isLoggedIn()) {
  refreshUser().then(updateUserChrome).catch(() => {});
}
app.run();
