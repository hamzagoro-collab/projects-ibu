# GameVault

A video game collection manager. Players keep a personal library of games (with the platform they play on,
a status and a 1-5 rating), a wishlist, and a dashboard that summarizes their collection. A shared game catalog,
genres and platforms are managed by administrators. The **Discover** page searches the RAWG video game database
for covers, ratings and platforms, and admins can import games from it into the catalog.

- **Frontend:** HTML, CSS, JavaScript (ES modules), jQuery, jQuery SPApp (single-page app), Chart.js
- **Backend:** PHP 8.2+, FlightPHP 3 (REST API), PDO, MySQL/MariaDB, JWT (firebase/php-jwt), OpenAPI (swagger-php)

```
.
├── game_collection_manager.sql   MySQL schema + demo data (database: gamevault)
├── erd.png                       Entity relationship diagram
├── server.php                    router for PHP's built-in server (php -S)
├── backend/                      FlightPHP REST API (see backend/README.md)
├── frontend/                     single-page app (see frontend/views/README.md)
├── docs/AI_LOG.md                AI usage per milestone
└── AGENTS.md                     rules for AI coding assistants
```

## Entities and relationships

| Entity | Table | Main columns |
|---|---|---|
| User | `users` | username, email, password_hash (bcrypt), role (`user` / `admin`) |
| Genre | `genres` | name, description |
| Platform | `platforms` | name, description |
| Game | `games` | title, description, release_date, genre_id, cover_url |
| Collection entry | `user_games` | user_id, game_id, platform_id, status, rating (1-5), date_added |

- A **genre** has many **games**; a game has at most one genre (`games.genre_id`, `ON DELETE SET NULL`).
- A **user** has many **collection entries** (`ON DELETE CASCADE`: deleting a user deletes their collection).
- A **game** appears in many collection entries (`ON DELETE CASCADE`).
- A **platform** is used by many collection entries (`ON DELETE RESTRICT`: a platform in use cannot be deleted).
- A user can have the same game once per platform (`UNIQUE (user_id, game_id, platform_id)`).
- `user_games` is the many-to-many link between users and games. Diagram: `erd.png`.

## Roles and test accounts

| Role | Email | Password | Can do |
|---|---|---|---|
| admin | `player1@example.com` | `password123` | everything: users, genres, platforms, catalog games, any collection |
| user | `player2@example.com` | `password123` | own collection and account; catalog, genres and platforms are view-only |

## External API: RAWG

The **Discover** page searches [RAWG](https://rawg.io/apidocs) by title and shows each game's cover, RAWG rating,
Metacritic score, genres and platforms. If the game is already in the catalog, it can be added to your collection;
admins can import a new one into the catalog with a prefilled form. The browser calls our backend
(`GET /external/games`), and only the backend calls RAWG with the key from `config.php`. Timeouts (3 s connect, 5 s
total), connection errors, rejected keys and rate limits are written to `backend/logs/error.log` and answered with a
friendly 503 message; the rest of the app keeps working.

## Run it locally

1. **Database:** import `game_collection_manager.sql` (phpMyAdmin → Import, or `mysql -u root -p < game_collection_manager.sql`).
2. **Libraries:** `cd backend && composer install` (PHP 8.2+ with the `pdo_mysql`, `curl` and `mbstring` extensions).
3. **Configuration:** copy `backend/config/config.example.php` to `backend/config/config.php` and set the MySQL
   password, a long random `JWT_SECRET` and your free `RAWG_API_KEY`. `config.php` is git-ignored: never commit it.
4. **Start:** in the project's main folder run `php -S localhost:8000 server.php`, then open
   - App: http://localhost:8000/ (forwards to `/frontend/`)
   - API: http://localhost:8000/backend/
   - Swagger: http://localhost:8000/backend/public/v1/docs/

   With XAMPP instead: put the project folder into `htdocs` and open `http://localhost/<folder>/frontend/`
   (Swagger: `http://localhost/<folder>/backend/public/v1/docs/`).

Logs are written to `backend/logs/info.log` and `backend/logs/error.log` (the folder is created automatically
and git-ignored).

## Links

- Swagger documentation: `<your domain>/backend/public/v1/docs/` (locally: http://localhost:8000/backend/public/v1/docs/)
- Deployed application: _added in Milestone 5_
