<?php

/*
 * Collection entries (library + wishlist): one row per user + game + platform.
 * Any logged-in user; the service makes sure regular users only touch their OWN
 * entries (403 otherwise), admins can work with everybody's.
 * Documentation: public/v1/docs/paths/UserGamePaths.php
 */

// List: ?status=Playing, ?search=zelda, ?user_id=2 (admin only)
Flight::route('GET /user-games', function () {
    $query = Flight::request()->query;
    Flight::json(Flight::user_game_service()->list_for(
        Flight::get('user'),            // the logged-in user, set by AuthMiddleware
        $query['user_id'] ?? null,
        $query['status'] ?? null,
        $query['search'] ?? null
    ));
})->addMiddleware([new AuthMiddleware()]);

// Dashboard numbers: entries per status and per genre
Flight::route('GET /user-games/stats', function () {
    Flight::json(Flight::user_game_service()->stats(Flight::get('user'), Flight::request()->query['user_id'] ?? null));
})->addMiddleware([new AuthMiddleware()]);

// One entry with game, genre and platform details
Flight::route('GET /user-games/@id:[0-9]+', function ($id) {
    Flight::json(Flight::user_game_service()->get_entry($id, Flight::get('user')));
})->addMiddleware([new AuthMiddleware()]);

// Add a catalog game to the collection: 201 with the new entry
Flight::route('POST /user-games', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::user_game_service()->add_entry($data, Flight::get('user')), 201);
})->addMiddleware([new AuthMiddleware()]);

// Change status, rating and/or platform of an entry
Flight::route('PUT /user-games/@id:[0-9]+', function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::user_game_service()->update_entry($data, $id, Flight::get('user')));
})->addMiddleware([new AuthMiddleware()]);

// Remove an entry from the collection
Flight::route('DELETE /user-games/@id:[0-9]+', function ($id) {
    Flight::user_game_service()->delete_entry($id, Flight::get('user'));
    Flight::json(['message' => 'Collection entry removed.']);
})->addMiddleware([new AuthMiddleware()]);
