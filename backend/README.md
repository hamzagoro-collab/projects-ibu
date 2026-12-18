# GameVault backend

PHP REST API (FlightPHP) in three layers, following the structure of the course labs:

```
project/
├── server.php                      router for PHP's built-in web server (php -S localhost:8000 server.php)
└── backend/
    ├── index.php                   front controller: services, middleware, routes
    ├── composer.json               flightphp/core, firebase/php-jwt, zircote/swagger-php
    ├── .htaccess                   Apache (XAMPP): every request goes to index.php
    ├── config/config.example.php   copy to config.php (git-ignored) and edit
    ├── logs/                       info.log and error.log (git-ignored, created automatically)
    ├── utils/                      exceptions.php, Validator.php, Roles.php, Logger.php
    ├── middleware/
    │   ├── AuthMiddleware.php        401: verifies the JWT, stores the user (Flight::get('user'))
    │   ├── RoleMiddleware.php        403: reusable role check, e.g. new RoleMiddleware(Roles::ADMIN)
    │   ├── RequestLogMiddleware.php  every request -> logs/info.log
    │   └── ErrorMiddleware.php       every exception -> JSON error (+ logs/error.log)
    ├── rest/
    │   ├── dao/                    data access (the only code that talks to MySQL)
    │   ├── services/               business logic + validation (the only code that calls the DAOs)
    │   └── routes/                 presentation layer: one *Routes.php per entity
    ├── public/v1/docs/             OpenAPI + Swagger UI
    └── tests/tests.php             manual DAO test script
```

## Setup

1. Import `game_collection_manager.sql` (demo logins below).
2. `cd backend && composer install` (PHP 8.2 or newer, with the curl, mbstring and pdo_mysql extensions).
3. `cp config/config.example.php config/config.php` and edit it: MySQL password/port, `JWT_SECRET`,
   and `RAWG_API_KEY` (free key from https://rawg.io/apidocs). Never commit `config.php`.
4. In the main project folder: `php -S localhost:8000 server.php`
   - API: http://localhost:8000/backend/ (`GET /` answers "The backend is running.")
   - Swagger UI: http://localhost:8000/backend/public/v1/docs/
   - XAMPP instead: copy the folder to `htdocs`; the base URL is `http://localhost/<folder>/backend`.

Demo logins (password `password123`): `player1@example.com` (admin), `player2@example.com` (user).

## Path of a request

```
click in the browser -> js/services/*.js ($.ajax with "Authorization: Bearer <token>")
 -> index.php -> RequestLogMiddleware (registered once for every request)
 -> route in rest/routes/*Routes.php
    -> AuthMiddleware   (401 if the token is missing/invalid/expired; stores the user)
    -> RoleMiddleware   (403 if the role is not allowed; only on admin routes)
 -> service (rules, 400/404) -> DAO (prepared SQL) -> MySQL
 -> Flight::json(...) -> the view redraws
 any exception on the way -> ErrorMiddleware -> {"status": ..., "error": ...}
 -> one line in logs/info.log (+ logs/error.log for 401/403/500 and failures)
```

## Layers

**Business logic (`rest/services`)**: one service per entity (`UserService`, `GenreService`, `PlatformService`,
`GameService`, `UserGameService`) plus `AuthService` and `RawgService`. All entity services extend `BaseService`
(`get_all`, `get_by_id`, `add`, `update`, `delete`, a `validate()` hook and an allow-list `$fields`).
Services contain no SQL and no HTTP: they report problems by throwing `ValidationException` (400),
`UnauthorizedException` (401), `ForbiddenException` (403), `NotFoundException` (404) or
`ServiceUnavailableException` (503).

Rules: unique usernames, emails, genre/platform names and game titles; valid email and dates; password 8-72
characters with a letter and a number, hashed with bcrypt; a genre that still has games and a platform that is
still used cannot be deleted; collection rating 1-5, no rating for "Want to play", unreleased games only on the
wishlist, one entry per user + game + platform; users touch only their own collection and account; the last admin
cannot be deleted or demoted.

**Presentation (`rest/routes`)**: routes read the request, call one service method and answer `Flight::json(...)`
(201 for POST, 200 otherwise). Login and role checks are middleware registered on the route:

```php
Flight::route('POST /games', function () { ... })
    ->addMiddleware([new AuthMiddleware(), new RoleMiddleware(Roles::ADMIN)]);
```

| Area | Endpoints | Access |
|---|---|---|
| auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` | public / logged in |
| users | `GET,POST /users`, `GET,PUT,DELETE /users/{id}` | list/create: admin; others: yourself or admin |
| genres | `GET,POST /genres`, `GET,PUT,DELETE /genres/{id}`, `GET /genres/{id}/games` | read: logged in; write: admin |
| platforms | `GET,POST /platforms`, `GET,PUT,DELETE /platforms/{id}` | read: logged in; write: admin |
| games | `GET,POST /games` (`?search=`, `?genre_id=`), `GET,PUT,DELETE /games/{id}` | read: logged in; write: admin |
| collection | `GET,POST /user-games` (`?status=`, `?search=`), `GET /user-games/stats`, `GET,PUT,DELETE /user-games/{id}` | own entries (admin: all) |
| external | `GET /external/games?search=`, `GET /external/games/{id}` | logged in |

## Logging

`utils/Logger.php` writes one line per event:

- `logs/info.log`: every request (time, method, route, status, user, role, duration), successful logins and
  registrations, every RAWG call.
  `[2026-12-15 23:34:05] INFO GET /games 200 user=1 role=admin 3ms`
- `logs/error.log`: unhandled exceptions and database errors (class, message, file:line, never sent to the
  client), failed logins, rejected requests (401/403), RAWG failures.
  `[2026-12-15 23:34:12] ERROR POST /auth/login 500 user=- role=- PDOException: ... (BaseDao.php:20)`

## External API (RAWG)

`GET /external/games?search=hades` calls `https://api.rawg.io/api/games` through `RawgService`; the browser never
sees the key (`RAWG_API_KEY` in `config/config.php`). cURL uses a connect timeout (3 s) and a total timeout (5 s),
both set in the config. Answers: 200 result, 400 search text shorter than 2 characters or bad page, 404 unknown
game (details endpoint), 503 RAWG not available (timeout, no connection, rejected key, rate limit, invalid answer,
or no key configured; the technical reason is only in `logs/error.log`).

## Quick check with curl

```
curl -X POST localhost:8000/backend/auth/login -H "Content-Type: application/json" \
     -d '{"email":"player1@example.com","password":"password123"}'
curl localhost:8000/backend/games -H "Authorization: Bearer <token>"
curl -i localhost:8000/backend/games/999 -H "Authorization: Bearer <token>"      # 404
curl -i localhost:8000/backend/games                                             # 401
```
