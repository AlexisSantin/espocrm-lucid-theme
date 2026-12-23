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

import View from 'view';
import {getStyle, isLucidTheme, LAYOUTS} from 'lucid-theme:lucid';
import {applyAppearance, installThemeParams, setToday} from 'lucid-theme:helpers/appearance';
import {
    DENSITY,
    LAYOUT,
    MODE,
    getDefault,
    getValue,
    isUserEditable,
    toStoredValue,
} from 'lucid-theme:helpers/options';

/** Order of the Lucid themes in the menu, by style; a theme with another style comes last. */
const STYLE_ORDER = ['lucid', 'monochrome', 'brut', 'illustre'];

const MODES = [
    {value: 'light', icon: 'fas fa-sun', label: 'lucidSchemeLight'},
    {value: 'dark', icon: 'fas fa-moon', label: 'lucidSchemeDark'},
    {value: 'system', icon: 'fas fa-circle-half-stroke', label: 'lucidSchemeSystem'},
];

const LAYOUT_OPTIONS = [
    {value: 'split', icon: 'fas fa-table-columns', label: 'lucidLayoutSplit'},
    {value: 'classic', icon: 'fas fa-table-list', label: 'lucidLayoutClassic'},
];

const DENSITIES = [
    {value: 'comfortable', icon: 'fas fa-grip-lines', label: 'lucidDensityComfortable'},
    {value: 'compact', icon: 'fas fa-align-justify', label: 'lucidDensityCompact'},
];

const OPTIONS = {
    mode: MODES,
    layout: LAYOUT_OPTIONS.filter(item => LAYOUTS.includes(item.value)),
    density: DENSITIES,
};

/**
 * Preference holding each choice, and the setting holding the administrator's value (Administration
 * > Lucid, see helpers/options.js): they share their name.
 */
const PREFERENCES = {
    mode: MODE,
    layout: LAYOUT,
    density: DENSITY,
};

/**
 * Appearance button of the top bar, under a Lucid theme:
 * - Theme: Lucid, Lucid Monochrome, Lucid Brut or Lucid Illustré, EspoCRM's own theme preference.
 *   Shown only when users may choose their theme; the administrator's theme is marked as the default;
 * - Mode: Light, Dark, or System, which follows the operating system;
 * - Layout of the record view: Split or Classic;
 * - Density: Comfortable or Compact.
 *
 * The administrator gives the mode, the layout and the density of everyone (Administration >
 * Lucid), marked as the default, and decides for each whether users may change it: only those
 * show here. Each choice is saved in the user's preferences and applies at once, without reloading
 * the page; choosing the administrator's value stores nothing, so that the user keeps following it.
 * Mode, layout and density stay available when the administrator imposes the theme. Without
 * anything left to choose, the button is not shown.
 */
export default class LucidAppearanceNavbarView extends View {

    // language=Handlebars
    templateContent = `
        {{#if enabled}}
        <a
            id="nav-lucid-appearance"
            class="dropdown-toggle lucid-scheme-toggle"
            data-toggle="dropdown"
            role="button"
            tabindex="0"
            title="{{title}}"
            aria-label="{{title}}"
        ><span class="{{iconClass}}" aria-hidden="true"></span></a>
        <ul class="dropdown-menu lucid-scheme-menu" role="menu" aria-labelledby="nav-lucid-appearance">
            {{#each groups}}
            {{#unless @first}}<li class="divider" role="separator"></li>{{/unless}}
            <li class="dropdown-header">{{label}}</li>
            {{#each options}}
            <li><a
                role="menuitemradio"
                tabindex="0"
                data-action="lucidSetAppearance"
                data-name="{{../name}}"
                data-value="{{value}}"
                aria-checked="{{#if selected}}true{{else}}false{{/if}}"
            >{{#if swatch}}<span class="lucid-style-swatch" data-style="{{swatch}}" aria-hidden="true"></span>{{else}}<span class="lucid-scheme-icon {{icon}}" aria-hidden="true"></span>{{/if}}<span>{{label}}{{#if note}} <span class="lucid-scheme-note">{{note}}</span>{{/if}}</span>{{#if selected}}<span class="lucid-scheme-check fas fa-check" aria-hidden="true"></span>{{/if}}</a></li>
            {{/each}}
            {{/each}}
        </ul>
        {{/if}}
    `

    data() {
        const label = name => this.translate(name, 'labels', 'Global');
        const defaultNote = label('lucidDefault');
        const mode = MODES.find(item => item.value === this.getChoice('mode')) || MODES[0];

        const group = (name, titleLabel) => ({
            name: name,
            label: label(titleLabel),
            options: OPTIONS[name].map(item => ({
                value: item.value,
                icon: item.icon,
                label: label(item.label),
                note: item.value === getDefault(this.getConfig(), PREFERENCES[name]) ? defaultNote : null,
                selected: item.value === this.getChoice(name),
            })),
        });

        const groups = [];

        if (this.canChooseTheme()) {
            const current = this.getThemeManager().getName();
            const systemTheme = this.getConfig().get('theme');

            groups.push({
                name: 'theme',
                label: this.translate('theme', 'fields', 'Preferences'),
                options: this.getLucidThemes().map(item => ({
                    value: item.name,
                    swatch: item.style,
                    label: this.translate(item.name, 'themes', 'Global'),
                    note: item.name === systemTheme ? defaultNote : null,
                    selected: item.name === current,
                })),
            });
        }

        [
            ['mode', 'lucidMode'],
            ['layout', 'lucidLayout'],
            ['density', 'lucidDensity'],
        ].forEach(([name, titleLabel]) => {
            if (this.isEditable(name)) {
                groups.push(group(name, titleLabel));
            }
        });

        return {
            enabled: this.enabled,
            title: label('lucidScheme'),
            iconClass: mode.icon,
            groups: groups,
        };
    }

    setup() {
        this.enabled = false;

        if (!isLucidTheme(this)) {
            return;
        }

        // The stored preferences win over what the browser remembered from a previous session.
        this.applyChoices();

        installThemeParams(this.getThemeManager(), () => isLucidTheme(this));

        // Again on each page change: a tab left open overnight shows the new day.
        this.showToday();
        this.listenTo(this.getRouter(), 'routed', () => this.showToday());

        this.enabled = this.canChooseTheme() || Object.keys(PREFERENCES).some(name => this.isEditable(name));

        // Saved from the Preferences page: applies at once, as from this menu.
        this.listenTo(this.getPreferences(), 'update', () => {
            this.applyChoices();
            this.reRender();
        });

        this.addActionHandler('lucidSetAppearance', (e, element) => {
            e.preventDefault();

            if (element.dataset.name === 'theme') {
                this.setTheme(element.dataset.value);

                return;
            }

            this.setChoice(element.dataset.name, element.dataset.value);
        });
    }

    /**
     * The installed Lucid themes, in menu order.
     *
     * @return {{name: string, style: string}[]}
     */
    getLucidThemes() {
        const themes = this.getMetadata().get(['themes']) || {};
        const rank = style => {
            const index = STYLE_ORDER.indexOf(style);

            return index === -1 ? STYLE_ORDER.length : index;
        };

        return Object.keys(themes)
            .filter(name => themes[name] && typeof themes[name].lucidStyle === 'string')
            .map(name => ({name: name, style: themes[name].lucidStyle}))
            .sort((a, b) => rank(a.style) - rank(b.style) || a.name.localeCompare(b.name));
    }

    /**
     * Users choose their theme unless the administrator imposes it; portal users get the portal's.
     *
     * @return {boolean}
     */
    canChooseTheme() {
        return !this.getConfig().get('userThemesDisabled') &&
            !this.getUser().isPortal() &&
            this.getLucidThemes().length > 1;
    }

    /**
     * Saves the theme in EspoCRM's theme preference. The administrator's theme is saved as no
     * theme of one's own, so that the user follows it again if it changes. The Lucid themes share
     * their stylesheet, so the new style applies at once; the next page load uses the theme's own
     * stylesheet, as EspoCRM does.
     *
     * @param {string} name
     */
    setTheme(name) {
        const theme = this.getLucidThemes().find(item => item.name === name);

        if (!theme || !this.canChooseTheme() || name === this.getThemeManager().getName()) {
            return;
        }

        const value = name === this.getConfig().get('theme') ? '' : name;

        applyAppearance({style: theme.style});

        this.getPreferences()
            .save({theme: value}, {patch: true})
            .catch(() => {});

        this.reRender();
    }

    /**
     * @param {string} name
     * @param {*} value
     * @return {boolean}
     */
    isOption(name, value) {
        return (OPTIONS[name] || []).some(item => item.value === value);
    }

    /**
     * @private
     */
    applyChoices() {
        applyAppearance({
            style: getStyle(this),
            mode: this.getChoice('mode'),
            density: this.getChoice('density'),
        });
    }

    /**
     * @private
     */
    showToday() {
        setToday(
            this.getLanguage().name || this.getConfig().get('language') || 'en_US',
            this.getPreferences().get('timeZone') || this.getConfig().get('timeZone') || undefined
        );
    }

    /**
     * Whether the administrator lets users change this choice.
     *
     * @param {'layout'|'mode'|'density'} name
     * @return {boolean}
     */
    isEditable(name) {
        return isUserEditable(this.getConfig(), PREFERENCES[name]);
    }

    /**
     * The value that applies: the user's own, else the administrator's.
     *
     * @param {'layout'|'mode'|'density'} name
     * @return {string}
     */
    getChoice(name) {
        return getValue(this.getConfig(), this.getPreferences(), PREFERENCES[name]);
    }

    /**
     * @param {string} name
     * @param {string} value
     */
    setChoice(name, value) {
        if (
            !(name in PREFERENCES) ||
            !this.isEditable(name) ||
            !this.isOption(name, value) ||
            value === this.getChoice(name)
        ) {
            return;
        }

        if (name === 'layout' && this.isRecordShown()) {
            // The record on screen is shown again in the new layout. A form with unsaved changes
            // asks first, as when leaving it; cancelling changes nothing.
            this.confirmLeaveOut(() => {
                this.saveChoice(name, value);
                Backbone.history.loadUrl();
            });

            return;
        }

        // Any other page picks the layout up on the next record.
        this.saveChoice(name, value);
    }

    /**
     * @private
     * @param {string} name
     * @param {string} value
     */
    saveChoice(name, value) {
        applyAppearance({[name]: value});

        // Set locally at once: a record shown again right after already reads the new layout. The
        // administrator's value is stored as no choice, so that the user keeps following it.
        this.getPreferences()
            .save({[PREFERENCES[name]]: toStoredValue(this.getConfig(), PREFERENCES[name], value)}, {patch: true})
            .catch(() => {});

        this.reRender();
    }

    /**
     * @private
     * @return {boolean}
     */
    isRecordShown() {
        const router = this.getRouter();
        const last = router && router.getLast ? router.getLast() : null;

        return !!last && last.action === 'view' && !!window.Backbone && !!Backbone.history;
    }

    /**
     * @private
     * @param {function(): void} proceed
     */
    confirmLeaveOut(proceed) {
        const router = this.getRouter();

        if (typeof router.checkConfirmLeaveOut === 'function') {
            router.checkConfirmLeaveOut(proceed, this);

            return;
        }

        proceed();
    }
}
