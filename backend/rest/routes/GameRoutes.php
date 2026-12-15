<?php

/*
 * The shared game catalog.
 * Read: any logged-in user. Create / update / delete: admins only.
 * Documentation: public/v1/docs/paths/GamePaths.php
 */

// List: ?search=witcher and/or ?genre_id=2; without parameters the whole catalog
Flight::route('GET /games', function () {
    $query = Flight::request()->query;
    // Only these two URL parameters are used as filters; anything else is ignored
    $filters = array_intersect_key($query->getData(), array_flip(['search', 'genre_id']));
    if (count($filters) > 0) {
        Flight::json(Flight::game_service()->filter($filters));
        return;
    }
    Flight::json(Flight::game_service()->get_all());
})->addMiddleware([new AuthMiddleware()]);

// One game (404 if it does not exist). @id:[0-9]+ only matches numbers.
Flight::route('GET /games/@id:[0-9]+', function ($id) {
    Flight::json(Flight::game_service()->get_by_id($id));
})->addMiddleware([new AuthMiddleware()]);

// Create: 201 with the new game
Flight::route('POST /games', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::game_service()->add($data), 201);
})->addMiddleware([new AuthMiddleware(), new RoleMiddleware(Roles::ADMIN)]);

// Update: 200 with the changed game
Flight::route('PUT /games/@id:[0-9]+', function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::game_service()->update($data, $id));
})->addMiddleware([new AuthMiddleware(), new RoleMiddleware(Roles::ADMIN)]);

// Delete (also removes the game from every collection)
Flight::route('DELETE /games/@id:[0-9]+', function ($id) {
    Flight::game_service()->delete($id);
    Flight::json(['message' => 'Game deleted.']);
})->addMiddleware([new AuthMiddleware(), new RoleMiddleware(Roles::ADMIN)]);
