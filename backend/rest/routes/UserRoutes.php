<?php

/*
 * User accounts.
 * List / create: admins only. Read / update / delete one account: the user themself or an admin
 * (the service throws 403 otherwise). Only admins can change roles.
 * Documentation: public/v1/docs/paths/UserPaths.php
 */

// All users (without password hashes)
Flight::route('GET /users', function () {
    Flight::json(Flight::user_service()->get_all());
})->addMiddleware([new AuthMiddleware(), new RoleMiddleware(Roles::ADMIN)]);

// One user: yourself, or anybody if you are an admin
Flight::route('GET /users/@id:[0-9]+', function ($id) {
    $actor = Flight::get('user');
    if ($actor['role'] !== Roles::ADMIN && (int) $actor['user_id'] !== (int) $id) {
        throw new ForbiddenException('You can only view your own account.');
    }
    Flight::json(Flight::user_service()->get_by_id($id));
})->addMiddleware([new AuthMiddleware()]);

// Admin creates an account and may choose its role (true = role allowed)
Flight::route('POST /users', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::user_service()->add($data, true), 201);
})->addMiddleware([new AuthMiddleware(), new RoleMiddleware(Roles::ADMIN)]);

// Edit an account (the service checks "yourself or admin")
Flight::route('PUT /users/@id:[0-9]+', function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::user_service()->update($data, $id, Flight::get('user')));
})->addMiddleware([new AuthMiddleware()]);

// Delete an account and its collection (the last admin cannot be deleted)
Flight::route('DELETE /users/@id:[0-9]+', function ($id) {
    Flight::user_service()->delete($id, Flight::get('user'));
    Flight::json(['message' => 'User deleted.']);
})->addMiddleware([new AuthMiddleware()]);
