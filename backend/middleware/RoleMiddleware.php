<?php

require_once __DIR__ . '/../utils/exceptions.php';
require_once __DIR__ . '/../utils/Roles.php';

/**
 * Authorization middleware (403): a reusable role check.
 *
 * Always registered AFTER AuthMiddleware, because it needs the logged-in user:
 *     ->addMiddleware([new AuthMiddleware(), new RoleMiddleware(Roles::ADMIN)]);
 *
 * Restricting any endpoint to admins is just adding "new RoleMiddleware(Roles::ADMIN)"
 * to that route.
 */
class RoleMiddleware
{
    /** @var string[] roles that may use the route */
    private array $roles;

    /** new RoleMiddleware(Roles::ADMIN) or new RoleMiddleware(Roles::ADMIN, Roles::USER) */
    public function __construct(string ...$roles)
    {
        $this->roles = $roles;
    }

    /** Runs before the route: 403 if the user's role is not in the allowed list. */
    public function before(array $params): void
    {
        // Set by AuthMiddleware, which ran just before this middleware
        $user = Flight::get('user');
        if (!$user) {
            // Safety net if someone forgets AuthMiddleware on the route
            throw new UnauthorizedException('You must be logged in.');
        }
        if (!in_array($user['role'], $this->roles, true)) {
            throw new ForbiddenException('You do not have permission to do this.');
        }
    }
}
