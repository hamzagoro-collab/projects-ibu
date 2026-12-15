<?php

/** The two roles of the application. Use the constants instead of typing 'admin'/'user'. */
class Roles
{
    public const USER = 'user';
    public const ADMIN = 'admin';

    /** Every valid role (used to validate the role field). */
    public static function all(): array
    {
        return [self::USER, self::ADMIN];
    }
}
