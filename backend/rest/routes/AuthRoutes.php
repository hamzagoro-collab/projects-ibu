<?php

/*
 * Authentication endpoints (presentation layer for AuthService).
 * Documentation: public/v1/docs/paths/AuthPaths.php
 */

// Sign-up: anyone may call it; the new account always gets the role 'user'. Answers 201 with a token.
Flight::route('POST /auth/register', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::auth_service()->register($data), 201);
});

// Login: email + password -> {token, user}. Wrong credentials -> 401.
Flight::route('POST /auth/login', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::auth_service()->login($data));
});

// The logged-in user (the frontend uses it to check that a saved token still works)
Flight::route('GET /auth/me', function () {
    Flight::json(Flight::get('user'));
})->addMiddleware([new AuthMiddleware()]);
