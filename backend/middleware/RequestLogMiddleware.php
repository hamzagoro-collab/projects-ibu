<?php

require_once __DIR__ . '/../utils/Logger.php';

/**
 * Request logging middleware: writes EVERY request to logs/info.log, e.g.
 *     [2026-12-01 14:05:12] INFO GET /games 200 user=1 role=admin 35ms
 *
 * It is registered once for the whole API in index.php (RequestLogMiddleware::register()).
 * It hooks into FlightPHP's "flight.request.received" event and writes the log line when
 * PHP has finished the request, so the final status code is known, also for 401/403/404/500
 * answers that never reached a route.
 */
class RequestLogMiddleware
{
    /** Registers the logger with FlightPHP. Called once in index.php. */
    public static function register(): void
    {
        Flight::onEvent('flight.request.received', function () {
            // register_shutdown_function runs log() after the response has been produced
            register_shutdown_function([self::class, 'log']);
        });
    }

    /** Writes the info line for the request that just finished. */
    public static function log(): void
    {
        // Status code that was sent (200, 201, 401, 404, 500, ...)
        $status = http_response_code() ?: 200;
        // REQUEST_TIME_FLOAT is the moment PHP received the request, so this is the total time in ms
        $ms = (int) round((microtime(true) - $_SERVER['REQUEST_TIME_FLOAT']) * 1000);

        Logger::info(Logger::request_line() . " $status " . Logger::who() . " {$ms}ms");
    }
}
