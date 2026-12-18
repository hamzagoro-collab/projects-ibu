<?php

require_once __DIR__ . "/BaseDao.php";

/** Data access for the "platforms" table. */
class PlatformDao extends BaseDao
{
    protected $table_name;

    /** Works with the "platforms" table, primary key platform_id. */
    public function __construct()
    {
        $this->table_name = "platforms";
        parent::__construct($this->table_name, "platform_id");
    }

    /** The platform with exactly this name, or false. */
    public function get_platform_by_name($name)
    {
        return $this->query_unique(
            'SELECT * FROM ' . $this->table_name . ' WHERE name = :name',
            ['name' => $name]
        );
    }
}
