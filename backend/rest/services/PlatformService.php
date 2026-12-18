<?php

require_once __DIR__ . '/LookupService.php';
require_once __DIR__ . '/../dao/PlatformDao.php';
require_once __DIR__ . '/../dao/UserGameDao.php';

/** Business rules for platforms (shared rules are in LookupService). */
class PlatformService extends LookupService
{
    /** The UserGameDao is needed to see whether collection entries still use a platform. */
    public function __construct(PlatformDao $dao = new PlatformDao(), private UserGameDao $user_game_dao = new UserGameDao())
    {
        parent::__construct($dao, 'Platform');
    }

    /** The platform with this name (for the "unique name" rule). */
    protected function find_by_name(string $name)
    {
        return $this->dao->get_platform_by_name($name);
    }

    /** A platform that collection entries still use cannot be deleted. */
    protected function delete_blocker($id): ?string
    {
        $entries = $this->user_game_dao->count_by_platform($id);
        return $entries > 0
            ? "This platform is still used by $entries collection entr" . ($entries === 1 ? 'y' : 'ies') . '. Remove them first.'
            : null;
    }
}
