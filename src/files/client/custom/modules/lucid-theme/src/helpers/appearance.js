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
 * Appearance of the Lucid themes (style, palette, density), shared by the top bar button.
 *
 * The appearance itself is applied by js/appearance.js, a plain script that runs before the
 * stylesheet: it sets data-lucid-style, data-lucid-scheme and data-lucid-density on the root
 * element and remembers the choices in the browser. This module asks it to apply a choice, and
 * makes EspoCRM's own theme parameters follow the palette.
 */

const EVENT = 'lucid:appearance';

/**
 * @param {{mode?: string, style?: string, density?: string}} choice
 */
export function applyAppearance(choice) {
    document.dispatchEvent(new CustomEvent(EVENT, {detail: choice}));
}

/**
 * Today's date in the user's language and time zone ("Mercredi 23 décembre"), as a CSS string in
 * --lucid-today: the Illustré style shows it on the drawing of the dashboard, a page without any
 * setup handler. Without it the drawing simply has no text.
 *
 * @param {string} language EspoCRM's language code, `fr_FR` for instance.
 * @param {string} [timeZone]
 */
export function setToday(language, timeZone) {
    const options = {weekday: 'long', day: 'numeric', month: 'long'};

    try {
        const locale = language.replace('_', '-');
        const date = new Intl.DateTimeFormat(locale, {...options, timeZone}).format(new Date());
        const title = date.charAt(0).toLocaleUpperCase(locale) + date.slice(1);

        document.documentElement.style.setProperty('--lucid-today', JSON.stringify(title));
    } catch (e) {
        // A language or time zone the browser doesn't know: no date rather than a wrong one.
        document.documentElement.style.removeProperty('--lucid-today');
    }
}

/**
 * @return {boolean}
 */
export function isDarkScheme() {
    return document.documentElement.dataset.lucidScheme === 'dark';
}

/**
 * EspoCRM reads parts of its look from theme parameters: `isDark` (e-mail bodies, code editors,
 * calendar shades), the e-mail stylesheets and the chart and calendar colours. Each Lucid theme
 * declares them for the light palette, while the dark palette is a choice of each user that can
 * follow the operating system. Each theme's `lucidDark` block holds the values to use in the dark
 * palette; they are returned while it applies. Views read them when they render, so a chart
 * already shown keeps its colours until it is displayed again.
 *
 * If a later EspoCRM version changes the theme manager, nothing is replaced: these elements then
 * keep the look of the light palette.
 *
 * @param {import('theme-manager').default} themeManager
 * @param {function(): boolean} isActive Whether a Lucid theme is in use.
 */
export function installThemeParams(themeManager, isActive) {
    if (!themeManager || typeof themeManager.getParam !== 'function' || themeManager.lucidThemeParams) {
        return;
    }

    const getParam = themeManager.getParam;

    themeManager.lucidThemeParams = true;

    // Names never taken from the dark palette; EspoCRM's getParam reads `params` and
    // `mappedParams` for every other name.
    const ownParams = ['lucidDark', 'lucidStyle', 'params', 'mappedParams'];

    // isActive() reads theme parameters too: while it runs, they come straight from the theme.
    let checking = false;

    themeManager.getParam = function (name) {
        if (!checking && !ownParams.includes(name) && isDarkScheme()) {
            checking = true;

            let active = false;

            try {
                active = isActive();
            } finally {
                checking = false;
            }

            // Read each time: the theme can change from the top bar without reloading the page.
            const darkParams = active ? asObject(getParam.call(this, 'lucidDark')) : null;

            if (darkParams && Object.prototype.hasOwnProperty.call(darkParams, name)) {
                return darkParams[name];
            }
        }

        return getParam.call(this, name);
    };
}

/**
 * @param {*} value
 * @return {Object|null}
 */
function asObject(value) {
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}
