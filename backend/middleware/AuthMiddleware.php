<?php

require_once __DIR__ . '/../utils/exceptions.php';

/**
 * Authentication middleware (401).
 *
 * Registered on every protected route in rest/routes/*.php:
 *     Flight::route('GET /games', ...)->addMiddleware([new AuthMiddleware()]);
 *
 * FlightPHP calls before() before the route's function runs. If the JWT is
 * missing, malformed, invalid or expired, an UnauthorizedException (401) stops
 * the request and ErrorMiddleware answers it. If the token is fine, the current
 * user is stored with Flight::set('user', ...) so the route, RoleMiddleware and
 * the request log can read it with Flight::get('user').
 */
class AuthMiddleware
{
    /** Runs before the route. $params are the URL parameters (unused here). */
    public function before(array $params): void
    {
        Flight::set('user', $this->authenticate());
    }

    /** Needs "Authorization: Bearer <jwt>"; returns the current user (without the password hash). */
    public function authenticate(): array
    {
        $header = $this->authorization_header();
        // The header must look like "Bearer <token>"; the token itself ends up in $matches[1]
        if (!$header || !preg_match('/^Bearer\s+(\S+)$/i', $header, $matches)) {
            throw new UnauthorizedException('Missing or malformed Authorization header. Expected: Bearer <token>.');
        }
        // AuthService checks the signature and expiry and loads the user from the database
        return Flight::auth_service()->verify_token($matches[1]);
    }

    /** The Authorization header, wherever the web server put it. */
    private function authorization_header(): ?string
    {
        $header = Flight::request()->getHeader('Authorization');
        if (!empty($header)) {
            return $header;
        }
        // Apache sometimes hides the header from PHP; .htaccess copies it into one of these
        return $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? null;
    }
}
