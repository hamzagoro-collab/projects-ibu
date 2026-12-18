<?php
/**
 * GameVault API front controller: every request to the backend enters here.
 *
 *   composer install
 *   cp config/config.example.php config/config.php      (then edit it)
 *   php -S localhost:8000 server.php                      (in the project's main folder)
 *
 * API:     http://localhost:8000/backend/
 * Swagger: http://localhost:8000/backend/public/v1/docs/
 *
 * Path of one request:
 *   RequestLogMiddleware -> route -> AuthMiddleware (401) -> RoleMiddleware (403)
 *   -> service (rules, 400/404) -> DAO (SQL) -> JSON answer
 *   Any exception on the way -> ErrorMiddleware -> JSON error + error.log
 */

/* ---------------- Libraries and our own classes ---------------- */

// Composer's autoloader: FlightPHP, firebase/php-jwt, swagger-php
require __DIR__ . '/vendor/autoload.php';

require_once __DIR__ . '/config/config.php';
require_once __DIR__ . '/utils/exceptions.php';
require_once __DIR__ . '/utils/Validator.php';
require_once __DIR__ . '/utils/Roles.php';
require_once __DIR__ . '/utils/Logger.php';
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/middleware/RoleMiddleware.php';
require_once __DIR__ . '/middleware/RequestLogMiddleware.php';
require_once __DIR__ . '/middleware/ErrorMiddleware.php';
require_once __DIR__ . '/rest/services/AuthService.php';
require_once __DIR__ . '/rest/services/UserService.php';
require_once __DIR__ . '/rest/services/GenreService.php';
require_once __DIR__ . '/rest/services/PlatformService.php';
require_once __DIR__ . '/rest/services/GameService.php';
require_once __DIR__ . '/rest/services/UserGameService.php';
require_once __DIR__ . '/rest/services/RawgService.php';

// Times in the logs use the local time zone from the configuration
date_default_timezone_set(Config::TIMEZONE());

/* ---------------- Services ---------------- */

// Flight::register creates each service the first time it is used (Flight::game_service()) and reuses it afterwards
Flight::register('auth_service', 'AuthService');
Flight::register('user_service', 'UserService');
Flight::register('genre_service', 'GenreService');
Flight::register('platform_service', 'PlatformService');
Flight::register('game_service', 'GameService');
Flight::register('user_game_service', 'UserGameService');
Flight::register('rawg_service', 'RawgService');

/* ---------------- CORS ---------------- */

// The frontend may run on another port/domain, so the browser must be told that it may call this API
header('Access-Control-Allow-Origin: ' . Config::CORS_ORIGIN());
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
// Browsers send an OPTIONS "preflight" request before PUT/DELETE/JSON calls; it only needs the headers above
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

/* ---------------- Global middleware ---------------- */

// Every request is written to logs/info.log
RequestLogMiddleware::register();

// Every exception becomes a JSON error (and unexpected ones go to logs/error.log)
Flight::map('error', [ErrorMiddleware::class, 'handle']);

// A URL that matches no route gets a JSON 404
Flight::map('notFound', [ErrorMiddleware::class, 'not_found']);

/* ---------------- Routes ---------------- */

// Health check: open http://localhost:8000/backend/ to see that the API runs
Flight::route('GET /', function () {
    Flight::json(['message' => 'The backend is running.']);
});

require_once __DIR__ . '/rest/routes/AuthRoutes.php';
require_once __DIR__ . '/rest/routes/UserRoutes.php';
require_once __DIR__ . '/rest/routes/GenreRoutes.php';
require_once __DIR__ . '/rest/routes/PlatformRoutes.php';
require_once __DIR__ . '/rest/routes/GameRoutes.php';
require_once __DIR__ . '/rest/routes/UserGameRoutes.php';
require_once __DIR__ . '/rest/routes/RawgRoutes.php';

// Finds the route that matches the URL and runs it (with its middleware)
Flight::start();
