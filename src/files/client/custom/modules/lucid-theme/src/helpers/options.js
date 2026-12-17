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

/**
 * The appearance options of the Lucid themes and the choices each user may make.
 *
 * The theme itself is EspoCRM's (Administration > User Interface). For the mode, the record layout
 * and the density, the administrator gives a value for everyone and decides whether users may
 * change it. An option a user may change shows in the Appearance menu of the top bar and in their
 * Preferences. A user follows the administrator's value until they choose another one: their
 * preference is stored only when it differs from that value, so a later change by the
 * administrator reaches everyone who had not chosen otherwise. A preference the administrator no
 * longer lets users change is ignored, even if it is still stored.
 *
 * The settings and the preferences share their names. `config` and `preferences` are anything
 * with a `get(name)` method: EspoCRM's settings and a Preferences model.
 */

/** The option: light, dark, or following the operating system. */
export const MODE = 'lucidColorScheme';

/** The option: the record view layout. */
export const LAYOUT = 'lucidLayout';

/** The option: the density. */
export const DENSITY = 'lucidDensity';

/** The options, in the order they are shown, with their allowed values; the first is the default. */
const VALUES = {
    [MODE]: ['light', 'dark', 'system'],
    [LAYOUT]: ['split', 'classic'],
    [DENSITY]: ['comfortable', 'compact'],
};

/** Appended to an option's name: the setting that lets users change it. */
const USER_EDITABLE = 'UserEditable';

/** @type {string[]} */
export const OPTION_LIST = Object.keys(VALUES);

/**
 * @param {string} name An option.
 * @return {string[]} Its allowed values, the default first.
 */
export function getValues(name) {
    return [...(VALUES[name] || [])];
}

/**
 * @param {string} name An option.
 * @return {string} The setting that lets users change it.
 */
export function userEditableParam(name) {
    return name + USER_EDITABLE;
}

/**
 * @param {string} name
 * @param {*} value
 * @return {boolean}
 */
function isAllowed(name, value) {
    return (VALUES[name] || []).includes(value);
}

/**
 * The administrator's value of an option.
 *
 * @param {{get: function(string): *}} config
 * @param {string} name
 * @return {string}
 */
export function getDefault(config, name) {
    const value = config.get(name);

    return isAllowed(name, value) ? value : VALUES[name][0];
}

/**
 * @param {{get: function(string): *}} config
 * @param {string} name
 * @return {boolean}
 */
export function isUserEditable(config, name) {
    return config.get(userEditableParam(name)) !== false;
}

/**
 * The value that applies to a user.
 *
 * @param {{get: function(string): *}} config
 * @param {{get: function(string): *}|null} preferences
 * @param {string} name
 * @return {string}
 */
export function getValue(config, preferences, name) {
    const value = getDefault(config, name);

    if (!preferences || !isUserEditable(config, name)) {
        return value;
    }

    const own = preferences.get(name);

    return isAllowed(name, own) ? own : value;
}

/**
 * The options a user may change, in the order they are shown.
 *
 * @param {{get: function(string): *}} config
 * @return {string[]}
 */
export function getUserOptionList(config) {
    return OPTION_LIST.filter(name => isUserEditable(config, name));
}

/**
 * What to store for a user's choice: nothing when it is the administrator's value, so that they
 * keep following it.
 *
 * @param {{get: function(string): *}} config
 * @param {string} name
 * @param {*} value
 * @return {string|null}
 */
export function toStoredValue(config, name, value) {
    return !isAllowed(name, value) || value === getDefault(config, name) ? null : value;
}

/**
 * The settings with their values when nothing is set yet, for the administration page.
 *
 * @return {Object.<string, *>}
 */
export function getDefaultSettings() {
    const settings = {};

    for (const name of OPTION_LIST) {
        settings[name] = VALUES[name][0];
        settings[userEditableParam(name)] = true;
    }

    return settings;
}
