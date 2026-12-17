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

import {insertFields} from 'lucid-theme:helpers/preferences-layout';
import {getUserOptionList} from 'lucid-theme:helpers/options';

/**
 * Preferences: adds the Lucid options the administrator lets users change (mode, layout, density)
 * to the User Interface block, below the theme. They show while the theme chosen on the page is a
 * Lucid theme (the system theme when the user has none of their own): they do nothing under
 * another theme.
 *
 * The fields are inserted into EspoCRM's own layout of the page instead of replacing it, so the
 * page keeps what a later EspoCRM version adds to it. If anything fails, the page stays as
 * EspoCRM made it.
 */
export default class LucidPreferencesHandler {

    /**
     * @param {import('views/record/edit').default} view
     */
    constructor(view) {
        this.view = view;
    }

    process() {
        const view = /** @type {Object.<string, *>} */ this.view;

        try {
            if (view.model?.isPortal?.()) {
                return;
            }

            const names = getUserOptionList(view.getConfig());

            if (names.length === 0) {
                return;
            }

            if (view.detailLayout) {
                // The layout was read before this handler ran (it was cached): the fields are
                // built again, before the page is first shown.
                const layout = Espo.Utils.cloneDeep(view.detailLayout);

                if (!insertFields(layout, names)) {
                    return;
                }

                view.detailLayout = layout;
                view.gridLayout = null;
                // EspoCRM fills these lists each time it builds the form, without emptying them:
                // each extension that builds it again would add a copy of the tabs.
                view.middlePanelDefs = {};
                view.middlePanelDefsList = [];
                view.createMiddleView();
            } else {
                const modify = view.modifyDetailLayout.bind(view);

                view.hasModifyDetailLayout = true;

                view.modifyDetailLayout = layout => {
                    modify(layout);
                    insertFields(layout, names);
                };
            }

            const update = () => {
                const shown = this.isLucidTheme(view.model.get('theme'));

                names.forEach(name => shown ? view.showField(name) : view.hideField(name));
            };

            update();
            view.listenTo(view.model, 'change:theme', update);
        } catch (e) {
            console.warn('Lucid: the preferences could not be added to the page.', e);
        }
    }

    /**
     * @private
     * @param {string|null} theme The theme chosen on the page; empty for the system theme.
     * @return {boolean}
     */
    isLucidTheme(theme) {
        const view = /** @type {Object.<string, *>} */ this.view;
        const name = theme || view.getConfig().get('theme');

        return typeof view.getMetadata().get(['themes', name, 'lucidStyle']) === 'string';
    }
}
