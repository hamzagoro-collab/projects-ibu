<?php
require_once __DIR__ . '/BaseDao.php';

/** Data access for the "users" table. */
class UserDao extends BaseDao
{
    protected $table_name;

    /** Works with the "users" table, primary key user_id. */
    public function __construct()
    {
        $this->table_name = "users";
        parent::__construct($this->table_name, "user_id");
    }

    /** The user with this email, or false (login and the "unique email" rule). */
    public function get_by_email($email)
    {
        return $this->query_unique(
            'SELECT * FROM ' . $this->table_name . ' WHERE email = :email',
            ['email' => $email]
        );
    }

    /** The user with this username, or false. */
    public function get_by_username($username)
    {
        return $this->query_unique(
            'SELECT * FROM ' . $this->table_name . ' WHERE username = :username',
            ['username' => $username]
        );
    }

    /** Inserts a user; the service has already hashed the password. */
    public function add_user($params)
    {
        return $this->add($params);
    }

    /** Updates the given columns of one user. */
    public function edit_user($params, $id)
    {
        return $this->update($params, $id);
    }

    /** Deleting a user also deletes their collection (ON DELETE CASCADE). */
    public function delete_user($id)
    {
        $this->delete($id);
    }
}
