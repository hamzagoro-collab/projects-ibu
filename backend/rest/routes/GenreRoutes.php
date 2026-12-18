<?php

/*
 * Genres. Read: any logged-in user. Create / update / delete: admins only.
 * Documentation: public/v1/docs/paths/GenrePaths.php
 */

// All genres
Flight::route('GET /genres', function () {
    Flight::json(Flight::genre_service()->get_all());
})->addMiddleware([new AuthMiddleware()]);

// One genre (404 if it does not exist)
Flight::route('GET /genres/@id:[0-9]+', function ($id) {
    Flight::json(Flight::genre_service()->get_by_id($id));
})->addMiddleware([new AuthMiddleware()]);

// Create: 201 with the new genre (400 if the name is taken)
Flight::route('POST /genres', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::genre_service()->add($data), 201);
})->addMiddleware([new AuthMiddleware(), new RoleMiddleware(Roles::ADMIN)]);

// Update: 200 with the changed genre
Flight::route('PUT /genres/@id:[0-9]+', function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::genre_service()->update($data, $id));
})->addMiddleware([new AuthMiddleware(), new RoleMiddleware(Roles::ADMIN)]);

// Delete (400 while games still use the genre)
Flight::route('DELETE /genres/@id:[0-9]+', function ($id) {
    Flight::genre_service()->delete($id);
    Flight::json(['message' => 'Genre deleted.']);
})->addMiddleware([new AuthMiddleware(), new RoleMiddleware(Roles::ADMIN)]);

// The games of one genre
Flight::route('GET /genres/@id:[0-9]+/games', function ($id) {
    Flight::json(Flight::game_service()->get_by_genre($id));
})->addMiddleware([new AuthMiddleware()]);
