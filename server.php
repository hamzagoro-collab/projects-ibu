<?php
/*
 * Router for PHP's built-in web server, so the whole project runs with one command
 * from the project's main folder:
 *
 *     php -S localhost:8000 server.php
 *
 *   http://localhost:8000/                          -> redirects to the frontend
 *   http://localhost:8000/frontend/                 -> the single-page app
 *   http://localhost:8000/backend/...               -> the FlightPHP API
 *   http://localhost:8000/backend/public/v1/docs/   -> Swagger UI
 *
 * Under Apache (XAMPP) this file is not used: backend/.htaccess does the same job.
 */

// Only the path part of the URL matters here (no ?query)
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// The bare domain opens the app
if ($path === '/' || $path === '/index.html') {
    header('Location: /frontend/');
    exit;
}

// Requests for the backend
if (str_starts_with($path, '/backend')) {
    // Code, secrets, logs and libraries are never served as files (same rule as backend/.htaccess)
    if (preg_match('#^/backend/(config|vendor|rest|utils|middleware|tests|logs)(/|$)#', $path)) {
        http_response_code(403);
        echo 'Forbidden';
        exit;
    }

    // Real files (Swagger UI page, swagger.php) are served by PHP's server as they are
    $file = __DIR__ . $path;
    if ($path !== '/backend/' && $path !== '/backend' && (is_file($file) || is_dir($file))) {
        return false;
    }

    // Everything else is an API call: hand it to FlightPHP.
    // SCRIPT_NAME tells Flight that the API lives under /backend, so it strips that prefix from the URL.
    $_SERVER['SCRIPT_NAME'] = '/backend/index.php';
    require __DIR__ . '/backend/index.php';
    return true;
}

// Anything else (the frontend's HTML, CSS, JS) is a normal file
return false;
