<?php

/**
 * Configuration for GameVault.
 *
 * Copy this file to config.php (git-ignored) and put your own MySQL password,
 * JWT secret and RAWG API key into it. Environment variables with the same
 * names override the values below. NEVER commit config.php.
 */
class Config
{
    /* ---------------- Database ---------------- */

    /** Name of the MySQL database (created by game_collection_manager.sql). */
    public static function DB_NAME()
    {
        return Config::get_env("DB_NAME", "gamevault");
    }

    /** MySQL port (XAMPP default: 3306). */
    public static function DB_PORT()
    {
        return Config::get_env("DB_PORT", 3306);
    }

    /** MySQL user name. */
    public static function DB_USER()
    {
        return Config::get_env("DB_USER", "root");
    }

    /** MySQL password (empty by default in XAMPP). */
    public static function DB_PASSWORD()
    {
        return Config::get_env("DB_PASSWORD", "");
    }

    /** Address of the MySQL server. */
    public static function DB_HOST()
    {
        return Config::get_env("DB_HOST", "127.0.0.1");
    }

    /* ---------------- Authentication (JWT) ---------------- */

    /** Secret used to sign login tokens. MUST be changed outside local development. */
    public static function JWT_SECRET()
    {
        return Config::get_env("JWT_SECRET", "gamevault-dev-secret-change-me-before-deploying-0123456789");
    }

    /** Token lifetime in seconds (default: 24 hours). */
    public static function JWT_EXPIRY()
    {
        return (int) Config::get_env("JWT_EXPIRY", 86400);
    }

    /* ---------------- External API (RAWG Video Games Database) ---------------- */

    /** Free key from https://rawg.io/apidocs . Keep the real value in the environment or config/local.php. */
    public static function RAWG_API_KEY()
    {
        return Config::get_env("RAWG_API_KEY", "YOUR_RAWG_API_KEY");
    }

    /** Base address of the RAWG API. */
    public static function RAWG_BASE_URL()
    {
        return Config::get_env("RAWG_BASE_URL", "https://api.rawg.io/api");
    }

    /** Maximum seconds to wait for the whole external request. */
    public static function RAWG_TIMEOUT()
    {
        return (int) Config::get_env("RAWG_TIMEOUT", 5);
    }

    /** Maximum seconds to wait while connecting to the external server. */
    public static function RAWG_CONNECT_TIMEOUT()
    {
        return (int) Config::get_env("RAWG_CONNECT_TIMEOUT", 3);
    }

    /* ---------------- Logs ---------------- */

    /** Time zone used for the times in logs/info.log and logs/error.log. */
    public static function TIMEZONE()
    {
        return Config::get_env("TIMEZONE", "Europe/Sarajevo");
    }

    /* ---------------- HTTP ---------------- */

    /** Origin allowed to call the API from a browser (CORS). */
    public static function CORS_ORIGIN()
    {
        return Config::get_env("CORS_ORIGIN", "*");
    }

    /** The environment variable $name if it is set (e.g. on the hosting server), otherwise $default. */
    public static function get_env($name, $default)
    {
        $value = getenv($name);
        if ($value === false && isset($_ENV[$name])) {
            $value = $_ENV[$name];
        }
        return $value !== false && trim($value) != "" ? $value : $default;
    }
}
