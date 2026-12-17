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

import SettingsEditRecordView from 'views/settings/record/edit';
import {getDefaultSettings} from 'lucid-theme:helpers/options';

/**
 * Administration > Lucid: the mode, the record layout and the density of the Lucid themes for
 * everyone, and whether users may choose their own. The theme itself is chosen in Administration >
 * User Interface, like any theme.
 */
export default class LucidSettingsView extends SettingsEditRecordView {

    layoutName = 'lucid'

    setup() {
        // Settings never saved yet show the values that apply.
        for (const [name, value] of Object.entries(getDefaultSettings())) {
            if (typeof this.model.get(name) !== typeof value || this.model.get(name) === '') {
                this.model.set(name, value);
            }
        }

        super.setup();
    }
}
