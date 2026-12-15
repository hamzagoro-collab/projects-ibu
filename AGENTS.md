# AGENTS.md

## Project
Name: GameVault, a video game collection manager that tracks and manages a collection of games.
Roles: admin, user.
Entities: users, genres, platforms, games (shared catalog), user_games (a user's collection: game + platform + status + rating).
External API: RAWG video game database (Discover page).

## Technology stack
- Frontend: HTML, CSS, JavaScript (ES modules), jQuery, jQuery SPApp, Chart.js, single-page application (SPA)
- Backend: PHP 8.2 with FlightPHP 3 (REST API), PDO, MySQL, firebase/php-jwt, swagger-php
- Local server: XAMPP or `php -S localhost:8000 server.php`

## Folder structure
- frontend/: index.html, css/, js/ (controllers), js/services/ (AJAX only), views/ (one HTML file per view), assets/
- backend/: index.php, config/, middleware/, utils/, logs/ (git-ignored), rest/dao/, rest/services/, rest/routes/,
  public/v1/docs/ (OpenAPI + Swagger), tests/
- docs/: AI_LOG.md

## Frontend rules
- Each view is in its own file in frontend/views/ and has one controller module in frontend/js/.
- Only files in frontend/js/services/ talk to the backend; all AJAX goes through services/api.js.
- No hard-coded data: everything shown comes from the API.
- Every value from the API is escaped with escapeHtml() before it goes into innerHTML.
- Forms are validated on the client (validation.js + HTML attributes) and again on the server.
- Reuse the existing CSS classes in css/styles.css; avoid inline styles.

## Backend rules
- Requests go: route -> middleware -> service -> DAO -> database.
- Only services call DAO classes. Routes never call DAO classes directly.
- Login and role checks are middleware on the route: `->addMiddleware([new AuthMiddleware(), new RoleMiddleware(Roles::ADMIN)])`.
- Services throw HttpException subclasses for errors; ErrorMiddleware turns them into JSON. No try/catch in routes.
- All SQL uses PDO prepared statements.
- Routes return JSON with correct HTTP status codes (200, 201, 400, 401, 403, 404, 500, 503).
- Every endpoint is documented in public/v1/docs/paths/*Paths.php.
- Log with Logger::info() / Logger::error(); never log passwords or tokens.

## Conventions
- PHP classes: PascalCase (UserService, UserDao). Files are named after the class. PHP methods: snake_case.
- JavaScript functions and variables: camelCase. JS files: kebab-case in services/.
- Database tables and columns: snake_case.
- Every function and every larger block of code gets a short comment that says what it does.

## Rules for AI assistants
- Do not add new libraries or frameworks without asking me first.
- Do not change the database schema without asking me first.
- Never put passwords, keys or secrets in code; they belong in backend/config/config.php,
  which is not committed. Update config.example.php instead.
- Do not edit files in backend/logs/.
- Never push to GitHub; I commit and push myself.
- Make small changes and explain what you changed and why.
