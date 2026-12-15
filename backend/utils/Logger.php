<?php

/**
 * Writes the two log files the project needs:
 *
 *   backend/logs/info.log   every request, successful logins/registrations, external API calls
 *   backend/logs/error.log  unhandled exceptions, database errors, failed logins,
 *                           rejected requests (401/403), external API failures
 *
 * One line per event, for example:
 *   [2026-12-01 14:05:12] INFO GET /games 200 user=1 role=admin 35ms
 *   [2026-12-01 14:05:13] ERROR POST /games 500 user=1 role=admin PDOException: ... (GameDao.php:42)
 *
 * The logs folder is git-ignored and is created automatically the first time something is logged.
 */
class Logger
{
    /** Folder that holds info.log and error.log (backend/logs). */
    private static function dir(): string
    {
        return __DIR__ . '/../logs';
    }

    /** Adds an INFO line to logs/info.log. */
    public static function info(string $message): void
    {
        self::write('info.log', 'INFO', $message);
    }

    /** Adds an ERROR line to logs/error.log. */
    public static function error(string $message): void
    {
        self::write('error.log', 'ERROR', $message);
    }

    /**
     * Appends one line "[date time] LEVEL message" to the file.
     * A logging problem (e.g. no write permission) must never break the API,
     * so it falls back to PHP's own error_log instead of throwing.
     */
    private static function write(string $file, string $level, string $message): void
    {
        // Line breaks would split one event over several lines, so they are replaced by spaces
        $message = str_replace(["\r", "\n"], ' ', $message);
        $line = '[' . date('Y-m-d H:i:s') . "] $level $message" . PHP_EOL;

        $dir = self::dir();
        if (!is_dir($dir)) {
            @mkdir($dir, 0775, true);
        }
        // FILE_APPEND adds to the end of the file, LOCK_EX stops two requests from mixing their lines
        if (@file_put_contents($dir . '/' . $file, $line, FILE_APPEND | LOCK_EX) === false) {
            error_log("GameVault could not write to logs/$file: $line");
        }
    }

    /**
     * "user=1 role=admin" for the logged-in user of this request, or "user=- role=-"
     * when nobody is logged in. AuthMiddleware stores the user with Flight::set('user', ...).
     */
    public static function who(): string
    {
        $user = Flight::has('user') ? Flight::get('user') : null;
        if (!$user) {
            return 'user=- role=-';
        }
        return 'user=' . $user['user_id'] . ' role=' . $user['role'];
    }

    /** "GET /games" for the current request (the path without ?query, so no search text or secrets). */
    public static function request_line(): string
    {
        $request = Flight::request();
        return $request->method . ' ' . strtok($request->url, '?');
    }
}
