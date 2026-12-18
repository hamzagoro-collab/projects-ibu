# Frontend

Single-page app built with **jQuery SPApp**: every `<section>` in `index.html` has a `data-load` attribute, and the
first time its hash (e.g. `#library-main`) is visited, SPApp loads that template from this folder into the section.

## Templates (views/)

| Template         | Hash               | Purpose                                         | Who |
| ---------------- | ------------------ | ----------------------------------------------- | --- |
| `hero.html`      | `#hero-main`       | Landing page (default view)                     | everyone |
| `login.html`     | `#login-main`      | Log in (JWT)                                    | visitors |
| `register.html`  | `#register-main`   | Create an account                               | visitors |
| `dashboard.html` | `#dashboard-main`  | Personal stats, recent games, genre chart       | logged in |
| `library.html`   | `#library-main`    | Whole collection: filter, sort, edit, remove    | logged in |
| `wishlist.html`  | `#wishlist-main`   | "Want to play" games, start playing             | logged in |
| `catalog.html`   | `#catalog-main`    | Shared game catalog (admins: create/edit/delete) | logged in |
| `discover.html`  | `#discover-main`   | RAWG search (external API), import to catalog   | logged in |
| `profile.html`   | `#profile-main`    | Edit or delete your account                     | logged in |
| `admin.html`     | `#admin-main`      | Users, genres, platforms                        | admins |

Templates hold markup only. Dynamic parts are hooks that the matching module in `js/` fills in:
`data-bind="name"` (text), `data-slot="name"` (generated lists), `data-progress="Status"` (progress bars),
`data-role="admin"` (shown only to admins), `data-when="in|out"` (landing page buttons).

## JavaScript (js/) — MVC

- **Services (`js/services/`)** are the only files that talk to the backend. `api.js` does every `$.ajax` call,
  adds the JWT, and handles 401 (log out → login page) and 403 (message). The other files
  (`game-service.js`, `collection-service.js`, ...) have one function per endpoint.
- **Views/controllers (`js/*.js`)**: `dashboard.js`, `library.js`, `wishlist.js`, `catalog.js`, `discover.js`,
  `profile.js`, `admin.js`, `auth.js` call the services and draw the HTML. They contain no AJAX.
- **Shared:** `index.js` (routes, page guards, global controls), `ui.js` (HTML helpers, toasts, the dialog),
  `collection-forms.js` (add/edit collection dialogs), `validation.js` (client-side rules), `state.js`
  (search text), `config.js` (API address).

The templates are loaded with AJAX and the scripts are ES modules, so open the app through a web server
(`php -S localhost:8000 server.php` in the project folder, or XAMPP), not from disk.
