<?php

/*
 * External API (RAWG Video Games Database). The browser calls OUR endpoints and
 * RawgService calls RAWG, so the API key never leaves the server.
 * Documentation: public/v1/docs/paths/RawgPaths.php
 */

// Search RAWG by title: ?search=hades&page=1&page_size=10
Flight::route('GET /external/games', function () {
    $query = Flight::request()->query;
    Flight::json(Flight::rawg_service()->search(
        $query['search'] ?? '',
        $query['page'] ?? 1,
        $query['page_size'] ?? 10
    ));
})->addMiddleware([new AuthMiddleware()]);

// Details of one RAWG game (its RAWG id, not our game_id)
Flight::route('GET /external/games/@id:[0-9]+', function ($id) {
    Flight::json(Flight::rawg_service()->get_game($id));
})->addMiddleware([new AuthMiddleware()]);
