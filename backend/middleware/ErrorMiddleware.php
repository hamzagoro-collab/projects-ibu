<?php

require_once __DIR__ . '/../utils/exceptions.php';
require_once __DIR__ . '/../utils/Logger.php';

/**
 * Error handling middleware. Registered in index.php with
 *     Flight::map('error', [ErrorMiddleware::class, 'handle']);
 *     Flight::map('notFound', [ErrorMiddleware::class, 'not_found']);
 *
 * Every exception that a route, a middleware or a service throws ends up here and is
 * answered as JSON: {"status": 404, "error": "Game not found."}
 *
 * - HttpException (ValidationException, NotFoundException, ...): its status and message are
 *   safe to show. 401 and 403 are also written to logs/error.log (rejected requests).
 * - Anything else (PDOException, a PHP error, a bug): a general 500 message. The details
 *   (class, message, file:line) go ONLY to logs/error.log, never to the client, so no stack
 *   traces, SQL or file paths leak out.
 */
class ErrorMiddleware
{
    /** Turns any exception into a JSON answer and logs what needs logging. */
    public static function handle(Throwable $e): void
    {
        if ($e instanceof HttpException) {
            // Our own exceptions: the status and text were written for the client
            $status = $e->get_status();
            $message = $e->getMessage();
            if ($status === 401 || $status === 403) {
                // Rejected requests belong in the error log
                Logger::error(Logger::request_line() . " $status " . Logger::who() . ' ' . $message);
            }
        } else {
            // Unexpected error: log the technical details, show the client only a general message
            $status = 500;
            $message = 'Something went wrong on the server. Please try again later.';
            Logger::error(
                Logger::request_line() . " 500 " . Logger::who() . ' '
                . get_class($e) . ': ' . $e->getMessage()
                . ' (' . basename($e->getFile()) . ':' . $e->getLine() . ')'
            );
        }
        self::send_json($status, $message);
    }

    /** A URL that matches no route: 404 that says which endpoint is missing. */
    public static function not_found(): void
    {
        $request = Flight::request();
        $path = strtok($request->url, '?');
        self::send_json(404, "Endpoint {$request->method} $path does not exist.");
    }

    /** Replaces whatever was already in the response with {"status": ..., "error": ...}. */
    private static function send_json(int $status, string $message): void
    {
        Flight::response()
            ->clearBody()
            ->status($status)
            ->header('Content-Type', 'application/json')
            ->write(json_encode(['status' => $status, 'error' => $message]))
            ->send();
    }
}
