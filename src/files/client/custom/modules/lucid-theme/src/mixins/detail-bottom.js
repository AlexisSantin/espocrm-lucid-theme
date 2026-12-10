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

import {ACTIVITY_PANELS, el} from 'lucid-theme:lucid';

const ACTIVITY_TAB = 'activity';
const MORE_TAB = 'lucid-more';

/**
 * Main column of the Lucid record view: an Activity tab (quick actions, then the stream) and
 * one tab per relationship panel. Tabs defined by the administrator in the bottom layout
 * group their panels under their label. The panels shown are those of the bottom layout,
 * as in EspoCRM; side panels stay on the left.
 * Applies to the bottom view configured for the entity, standard or custom.
 *
 * @param {typeof import('views/record/detail-bottom').default} Base
 */
export default function lucidDetailBottom(Base) {
    return class extends Base {

        /** @private */
        lucidTab = ACTIVITY_TAB

        /** @private */
        lucidBoundViews = new Set()

        alterPanels(layoutData) {
            const data = {...(layoutData || this.layoutData || {})};

            // Tabs replace the panels' "show more".
            delete data._delimiter_;

            this.layoutData = data;

            super.alterPanels(data);
        }

        afterRender() {
            super.afterRender();

            this.lucidRenderTabs();
            this.lucidWatchResize();
        }

        /** @private */
        lucidWatchResize() {
            if (this.lucidResizeHandler) {
                return;
            }

            let timer;

            this.lucidResizeHandler = () => {
                clearTimeout(timer);
                timer = setTimeout(() => this.lucidRefresh(), 150);
            };

            window.addEventListener('resize', this.lucidResizeHandler);

            this.once('remove', () => window.removeEventListener('resize', this.lucidResizeHandler));
        }

        showPanel(...args) {
            const result = super.showPanel(...args);

            this.lucidRefresh();

            return result;
        }

        hidePanel(...args) {
            const result = super.hidePanel(...args);

            this.lucidRefresh();

            return result;
        }

        /** @private */
        lucidRefresh() {
            if (this.isRendered()) {
                this.lucidRenderTabs();
            }
        }

        /**
         * @private
         * @return {boolean}
         */
        lucidIsEnabled() {
            return this.mode === 'detail' && !!this.element;
        }

        /**
         * @private
         * @return {HTMLElement[]}
         */
        lucidGetPanels() {
            return [...this.element.querySelectorAll(':scope > .panel[data-name]')];
        }

        /**
         * @private
         * @return {{id: string, label: string, names: string[]}[]}
         */
        lucidGetTabs() {
            const panels = this.lucidGetPanels().filter(panel => !panel.classList.contains('hidden'));
            const activityNames = panels
                .map(panel => panel.dataset.name)
                .filter(name => ACTIVITY_PANELS.includes(name));

            const tabs = [];

            if (activityNames.length) {
                tabs.push({
                    id: ACTIVITY_TAB,
                    label: this.translate('Stream', 'labels', 'Global'),
                    names: activityNames,
                });
            }

            const nativeTabs = this.hasTabs ? this.getTabDataList() : [];
            const nativeGroups = new Map();

            panels
                .filter(panel => !ACTIVITY_PANELS.includes(panel.dataset.name))
                .forEach(panel => {
                    const name = panel.dataset.name;
                    const title = panel.querySelector(':scope > .panel-heading .panel-title');
                    const label = (title ? title.textContent : name).replace(/\s+/g, ' ').trim();
                    const item = this.panelList.find(panelItem => panelItem.name === name);
                    const tabNumber = this.hasTabs && item ? item.tabNumber : -1;

                    if (tabNumber === -1 || tabNumber === undefined || !nativeTabs[tabNumber]) {
                        tabs.push({id: name, label, names: [name]});

                        return;
                    }

                    if (!nativeGroups.has(tabNumber)) {
                        const group = {id: `lucid-native-${tabNumber}`, label: nativeTabs[tabNumber].label, names: []};

                        nativeGroups.set(tabNumber, group);
                        tabs.push(group);
                    }

                    nativeGroups.get(tabNumber).names.push(name);
                });

            return tabs;
        }

        /** @private */
        lucidRenderTabs() {
            if (!this.lucidIsEnabled()) {
                return;
            }

            const root = this.element;

            root.classList.add('lucid-bottom');
            root.querySelectorAll(':scope > .lucid-tabbar, :scope > .lucid-composer').forEach(item => item.remove());

            const tabs = this.lucidGetTabs();

            if (!tabs.length) {
                return;
            }

            if (!tabs.find(tab => tab.id === this.lucidTab)) {
                this.lucidTab = tabs[0].id;
            }

            const bar = this.lucidBuildTabBar(tabs, tabs.length);

            root.prepend(bar);

            this.lucidFitTabBar(tabs, bar);

            const composer = this.lucidBuildComposer(tabs);

            if (composer) {
                root.querySelector(':scope > .lucid-tabbar').after(composer);
            }

            this.lucidApplyTab(tabs);
            this.lucidBindCounts(tabs);
            this.lucidUpdateCounts();
        }

        /**
         * As many tabs as the width allows, the rest under "More". Decided once the browser has
         * laid out the bar, before it is painted: measuring earlier would force an extra layout.
         *
         * @private
         * @param {{id: string, label: string, names: string[]}[]} tabs
         * @param {HTMLElement} firstBar
         */
        lucidFitTabBar(tabs, firstBar) {
            if (this.lucidFitObserver) {
                this.lucidFitObserver.disconnect();
            }

            this.lucidFitObserver = new ResizeObserver(() => {
                this.lucidFitObserver.disconnect();

                if (!firstBar.isConnected || firstBar.scrollWidth <= firstBar.clientWidth + 1) {
                    return;
                }

                let bar = firstBar;

                for (let count = tabs.length - 1; count >= 1 && bar.scrollWidth > bar.clientWidth + 1; count--) {
                    const smaller = this.lucidBuildTabBar(tabs, count);

                    bar.replaceWith(smaller);
                    bar = smaller;
                }

                this.lucidUpdateCounts();
            });

            this.lucidFitObserver.observe(firstBar);
        }

        /**
         * @private
         * @param {{id: string, label: string, names: string[]}[]} tabs
         * @param {number} visibleCount
         * @return {HTMLElement}
         */
        lucidBuildTabBar(tabs, visibleCount) {
            const bar = el('div', 'lucid-tabbar');

            // Toggle buttons (aria-pressed) in a named group: the ARIA "tabs" pattern
            // would assume one panel per tab and arrow-key navigation.
            bar.setAttribute('role', 'group');
            bar.setAttribute('aria-label', this.translate(this.scope, 'scopeNames'));

            const visible = tabs.slice(0, visibleCount);
            const overflow = tabs.slice(visibleCount);

            visible.forEach(tab => bar.append(this.lucidBuildTab(tab)));

            if (overflow.length) {
                const group = el('div', 'btn-group lucid-tab-more');
                const toggle = el('button', 'lucid-tab dropdown-toggle');
                const current = overflow.find(tab => tab.id === this.lucidTab);

                toggle.type = 'button';
                toggle.dataset.toggle = 'dropdown';
                toggle.dataset.lucidTab = MORE_TAB;
                toggle.setAttribute('aria-haspopup', 'true');
                toggle.setAttribute('aria-expanded', 'false');
                toggle.setAttribute('aria-pressed', current ? 'true' : 'false');
                toggle.append(current ? current.label : this.translate('More', 'labels', 'Global'));
                toggle.append(el('span', 'caret'));

                const menu = el('ul', 'dropdown-menu pull-right');

                overflow.forEach(tab => {
                    const item = el('li');
                    const link = el('a', 'lucid-tab-more-item');

                    link.setAttribute('role', 'button');
                    link.tabIndex = 0;
                    link.dataset.lucidTab = tab.id;

                    if (tab.id === this.lucidTab) {
                        link.setAttribute('aria-current', 'true');
                    }

                    link.append(el('span', '', tab.label), el('span', 'lucid-tab-count', ''));
                    link.addEventListener('click', () => this.lucidSelectTab(tab.id));

                    // A link without an href doesn't react to Enter: the keyboard goes through here.
                    link.addEventListener('keydown', event => {
                        if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            this.lucidSelectTab(tab.id);
                        }
                    });

                    item.append(link);
                    menu.append(item);
                });

                group.append(toggle, menu);
                bar.append(group);
            }

            return bar;
        }

        /**
         * @private
         * @param {{id: string, label: string}} tab
         * @return {HTMLElement}
         */
        lucidBuildTab(tab) {
            const button = el('button', 'lucid-tab');

            button.type = 'button';
            button.dataset.lucidTab = tab.id;
            button.setAttribute('aria-pressed', tab.id === this.lucidTab ? 'true' : 'false');
            button.append(el('span', 'lucid-tab-label', tab.label));

            if (tab.id !== ACTIVITY_TAB) {
                button.append(el('span', 'lucid-tab-count', ''));
            }

            button.addEventListener('click', () => this.lucidSelectTab(tab.id));

            return button;
        }

        /**
         * @private
         * @param {string} id
         */
        lucidSelectTab(id) {
            this.lucidTab = id;
            this.lucidRenderTabs();
        }

        /**
         * @private
         * @param {{id: string, names: string[]}[]} tabs
         */
        lucidApplyTab(tabs) {
            const current = tabs.find(tab => tab.id === this.lucidTab);
            const shown = current ? current.names : [];

            this.element.classList.toggle('lucid-tab-activity', this.lucidTab === ACTIVITY_TAB);

            this.lucidGetPanels().forEach(panel => {
                const name = panel.dataset.name;
                const wasHidden = panel.classList.contains('lucid-tab-hidden') || panel.classList.contains('tab-hidden');
                const isShown = shown.includes(name);

                panel.classList.toggle('lucid-tab-hidden', !isShown);

                if (isShown) {
                    // Hidden native tab: EspoCRM only loads the panel when it is shown.
                    panel.classList.remove('tab-hidden');
                }

                if (isShown && wasHidden) {
                    const view = this.getPanelView(name);

                    if (view) {
                        view.trigger('tab-show');
                        view.propagateEvent('panel-show-propagated');
                    }
                }
            });

            if (this.lucidTab === ACTIVITY_TAB) {
                this.lucidOrderActivityPanels(shown);
            }
        }

        /**
         * The Activity tab follows the layout order; quick actions stay first.
         * The stream is split up (heading, lists): its order goes through CSS variables set
         * on the panel element, which survives re-renders of the stream view.
         *
         * @private
         * @param {string[]} names
         */
        lucidOrderActivityPanels(names) {
            let order = 2;

            this.lucidGetPanels()
                .filter(panel => names.includes(panel.dataset.name))
                .forEach(panel => {
                    if (panel.dataset.name === 'stream') {
                        panel.style.setProperty('--lucid-stream-order', String(order++));
                        panel.style.setProperty('--lucid-stream-list-order', String(order++));

                        return;
                    }

                    panel.style.order = String(order++);
                });
        }

        /**
         * Quick actions, to record what happened with the record: a note, an e-mail sent or
         * archived, a call or a meeting held (logged as EspoCRM's History panel does), and a task.
         * Each button runs the native action of a panel of the record: History first, else
         * Activities, so they stay when the Activities panel is not shown. A panel only offers an
         * action the user is allowed to do.
         *
         * They head the Activity tab; for a record type without a stream, there is no such tab and
         * they head every tab.
         *
         * @private
         * @param {{id: string}[]} tabs
         * @return {HTMLElement|null}
         */
        lucidBuildComposer(tabs) {
            if (tabs.some(tab => tab.id === ACTIVITY_TAB) && this.lucidTab !== ACTIVITY_TAB) {
                return null;
            }

            const label = (name, scope) => this.translate(name, 'labels', scope);

            const items = [
                {
                    kind: 'note',
                    label: this.translate('Note', 'scopeNames'),
                    icon: 'fas fa-pen',
                    run: this.lucidLazy('.panel[data-name="stream"] .post-container:not(.hidden) textarea', 'focus'),
                },
                {
                    kind: 'email',
                    label: this.translate('Email', 'scopeNames'),
                    title: label('Compose Email', 'Global'),
                    icon: 'fas fa-envelope',
                    run: this.lucidPanelAction(['activities', 'history'], 'actionComposeEmail', 'Email'),
                },
                {
                    kind: 'archive',
                    label: label('lucidArchive', 'Global'),
                    title: label('Archive Email', 'Email'),
                    icon: 'fas fa-box-archive',
                    run: this.lucidPanelAction(['history'], 'actionArchiveEmail', 'Email'),
                },
                {
                    kind: 'call',
                    label: this.translate('Call', 'scopeNames'),
                    title: label('Log Call', 'Global'),
                    icon: 'fas fa-phone',
                    run: this.lucidLogAction('Call'),
                },
                {
                    kind: 'meeting',
                    label: this.translate('Meeting', 'scopeNames'),
                    title: label('Log Meeting', 'Global'),
                    icon: 'fas fa-calendar-check',
                    run: this.lucidLogAction('Meeting'),
                },
                {
                    kind: 'task',
                    label: this.translate('Task', 'scopeNames'),
                    title: label('Create Task', 'Task'),
                    icon: 'fas fa-check-square',
                    run: this.lucidFindAction('tasks', 'createTask') || this.lucidFindAction('tasks', 'createRelated'),
                },
            ].filter(item => item.run);

            if (!items.length) {
                return null;
            }

            const composer = el('div', 'lucid-composer');
            const groupLabel = this.translate('Create', 'labels', 'Global');
            const hasPost = !!this.element
                .querySelector('.panel[data-name="stream"]:not(.hidden) .post-container:not(.hidden)');

            // Without a note field below, the quick actions box closes at the bottom.
            composer.classList.toggle('lucid-composer-solo', !hasPost);

            composer.setAttribute('role', 'group');
            composer.setAttribute('aria-label', groupLabel);

            items.forEach(item => {
                const button = el('button', 'lucid-composer-button');

                button.type = 'button';
                button.dataset.kind = item.kind;

                if (item.title && item.title !== item.label) {
                    button.title = item.title;
                }

                button.append(el('span', item.icon + ' lucid-composer-icon'), el('span', '', item.label));
                button.addEventListener('click', () => item.run());

                composer.append(button);
            });

            return composer;
        }

        /**
         * A panel view of the record, bottom or side, wherever the layout puts it.
         *
         * @private
         * @param {string} name
         * @return {import('view').default|null}
         */
        lucidPanelView(name) {
            const record = this.options.recordViewObject || this.getParentView();
            const side = record && typeof record.getView === 'function' ? record.getView('side') : null;

            const view = this.getPanelView(name) ||
                (side && typeof side.getPanelView === 'function' ? side.getPanelView(name) : null);

            return view && !(typeof view.isRemoved === 'function' && view.isRemoved()) ? view : null;
        }

        /**
         * The native action of the first of these panels that the record shows. The panel is
         * looked up again at click time: panels are re-created independently.
         *
         * @private
         * @param {string[]} panels
         * @param {string} method
         * @param {string} aclScope
         * @return {function(): void|null}
         */
        lucidPanelAction(panels, method, aclScope) {
            if (!this.getAcl().checkScope(aclScope, 'create')) {
                return null;
            }

            const find = () => panels.map(name => this.lucidPanelView(name))
                .find(view => view && typeof view[method] === 'function') || null;

            if (!find()) {
                return null;
            }

            return () => {
                const view = find();

                if (view) {
                    view[method]({});
                }
            };
        }

        /**
         * Logs a call or a meeting that took place, with the first history status (Held), as the
         * History panel's "Log Call". Uses the History panel, else the Activities panel, whose
         * entries are the ones the user may create for this record.
         *
         * @private
         * @param {string} entityType
         * @return {function(): void|null}
         */
        lucidLogAction(entityType) {
            const findEntry = view => (view && Array.isArray(view.actionList) ? view.actionList : [])
                .find(item => {
                    const data = item && item.action === 'createActivity' ? item.data || {} : null;

                    if (!data) {
                        return false;
                    }

                    return data.scope ?
                        data.scope === entityType :
                        !!data.link && this.model.getLinkParam(data.link, 'entity') === entityType;
                });

            const find = () => {
                for (const name of ['history', 'activities']) {
                    const view = this.lucidPanelView(name);
                    const entry = findEntry(view);

                    if (entry && typeof view.actionCreateActivity === 'function') {
                        return {view, entry};
                    }
                }

                return null;
            };

            if (!find()) {
                return null;
            }

            return () => {
                const found = find();

                if (!found) {
                    return;
                }

                const status = (this.getMetadata().get(['scopes', entityType, 'historyStatusList']) || [])[0];
                const data = Espo.Utils.cloneDeep(found.entry.data);

                if (status) {
                    data.status = status;
                }

                found.view.actionCreateActivity(data);
            };
        }

        /**
         * @private
         * @param {string} panel
         * @param {string} action
         * @return {function(): void|null}
         */
        lucidFindAction(panel, action) {
            return this.lucidLazy(`.panel[data-name="${panel}"] [data-action="${action}"]`, 'click');
        }

        /**
         * Actions also come from side panels: the whole record is searched.
         *
         * @private
         * @return {HTMLElement}
         */
        lucidRecordRoot() {
            return this.element.closest('.lucid-record') || this.element;
        }

        /**
         * Finds the target at click time: panels are redrawn independently.
         *
         * @private
         * @param {string} selector
         * @param {'click'|'focus'} method
         * @return {function(): void|null}
         */
        lucidLazy(selector, method) {
            if (!this.lucidRecordRoot().querySelector(selector)) {
                return null;
            }

            return () => {
                const target = this.lucidRecordRoot().querySelector(selector);

                if (target) {
                    target[method]();
                }
            };
        }

        /**
         * @private
         * @param {{id: string, names: string[]}[]} tabs
         */
        lucidBindCounts(tabs) {
            tabs.filter(tab => tab.id !== ACTIVITY_TAB).forEach(tab => {
                const view = this.getPanelView(tab.id);

                if (!view || this.lucidBoundViews.has(view)) {
                    return;
                }

                this.lucidBoundViews.add(view);
                this.listenTo(view, 'after:render', () => this.lucidUpdateCounts());

                if (view.collection) {
                    this.listenTo(view.collection, 'sync reset update', () => this.lucidUpdateCounts());
                }
            });
        }

        /** @private */
        lucidUpdateCounts() {
            if (!this.element) {
                return;
            }

            this.element.querySelectorAll('.lucid-tabbar [data-lucid-tab]').forEach(item => {
                const count = item.querySelector('.lucid-tab-count');

                if (!count) {
                    return;
                }

                const view = item.dataset.lucidTab.startsWith('lucid-native-') ? null : this.getPanelView(item.dataset.lucidTab);
                const total = view && view.collection ? view.collection.total : null;

                count.textContent = typeof total === 'number' && total >= 0 ? String(total) : '';
                count.classList.toggle('lucid-tab-count-empty', total === 0);
            });
        }
    };
}
