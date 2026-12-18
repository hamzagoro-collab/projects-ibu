<?php

/*
 * Platforms (PC, PlayStation 5, ...). Read: any logged-in user. Create / update / delete: admins only.
 * Documentation: public/v1/docs/paths/PlatformPaths.php
 */

// All platforms
Flight::route('GET /platforms', function () {
    Flight::json(Flight::platform_service()->get_all());
})->addMiddleware([new AuthMiddleware()]);

// One platform (404 if it does not exist)
Flight::route('GET /platforms/@id:[0-9]+', function ($id) {
    Flight::json(Flight::platform_service()->get_by_id($id));
})->addMiddleware([new AuthMiddleware()]);

// Create: 201 with the new platform
Flight::route('POST /platforms', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::platform_service()->add($data), 201);
})->addMiddleware([new AuthMiddleware(), new RoleMiddleware(Roles::ADMIN)]);

// Update: 200 with the changed platform
Flight::route('PUT /platforms/@id:[0-9]+', function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::platform_service()->update($data, $id));
})->addMiddleware([new AuthMiddleware(), new RoleMiddleware(Roles::ADMIN)]);

// Delete (400 while collection entries still use the platform)
Flight::route('DELETE /platforms/@id:[0-9]+', function ($id) {
    Flight::platform_service()->delete($id);
    Flight::json(['message' => 'Platform deleted.']);
})->addMiddleware([new AuthMiddleware(), new RoleMiddleware(Roles::ADMIN)]);
