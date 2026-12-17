<?php
/************************************************************************
 * This file is part of Lucid Theme for EspoCRM.
 *
 * Copyright (C) 2026 Alexis SANTIN
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 ************************************************************************/

use Espo\Core\Container;
use Espo\Core\InjectableFactory;
use Espo\Core\Utils\Config;
use Espo\Core\Utils\Config\ConfigWriter;

/**
 * Removes the settings of Administration > Lucid. The users' own choices stay in their
 * preferences, where nothing reads them any more.
 *
 * Not called on upgrades (EspoCRM skips the uninstall "after" script of the replaced version).
 */
class AfterUninstall
{
    private const SETTING_LIST = [
        'lucidColorScheme',
        'lucidColorSchemeUserEditable',
        'lucidLayout',
        'lucidLayoutUserEditable',
        'lucidDensity',
        'lucidDensityUserEditable',
    ];

    public function run(Container $container): void
    {
        $config = $container->getByClass(Config::class);
        $configWriter = $container->getByClass(InjectableFactory::class)->create(ConfigWriter::class);

        $changed = false;

        foreach (self::SETTING_LIST as $name) {
            if ($config->has($name)) {
                $configWriter->remove($name);
                $changed = true;
            }
        }

        if ($changed) {
            $configWriter->save();
        }
    }
}
