/************************************************************************
 * This file is part of Lucid Theme for EspoCRM.
 *
 * Copyright (C) 2026 Alexis SANTIN
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 ************************************************************************/

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
    DENSITY,
    LAYOUT,
    MODE,
    OPTION_LIST,
    getDefault,
    getDefaultSettings,
    getUserOptionList,
    getValue,
    getValues,
    isUserEditable,
    toStoredValue,
    userEditableParam,
} from '../src/files/client/custom/modules/lucid-theme/src/helpers/options.js';

const store = values => ({get: name => values[name]});

test('the options, in the order they are shown', () => {
    assert.deepEqual(OPTION_LIST, [MODE, LAYOUT, DENSITY]);
    assert.deepEqual(getValues(MODE), ['light', 'dark', 'system']);
    assert.deepEqual(getValues(LAYOUT), ['split', 'classic']);
    assert.deepEqual(getValues(DENSITY), ['comfortable', 'compact']);
});

test('settings never saved: the behaviour of earlier versions', () => {
    const config = store({});

    assert.equal(getDefault(config, MODE), 'light');
    assert.equal(getDefault(config, LAYOUT), 'split');
    assert.equal(getDefault(config, DENSITY), 'comfortable');
    assert.deepEqual(getUserOptionList(config), [MODE, LAYOUT, DENSITY]);
});

test('a user follows the administrator until they choose', () => {
    const config = store({[MODE]: 'dark', [LAYOUT]: 'classic'});

    assert.equal(getValue(config, store({}), MODE), 'dark');
    assert.equal(getValue(config, store({[MODE]: ''}), MODE), 'dark');
    assert.equal(getValue(config, store({[MODE]: 'system'}), MODE), 'system');
    assert.equal(getValue(config, store({[LAYOUT]: 'split'}), LAYOUT), 'split');
    assert.equal(getValue(config, null, LAYOUT), 'classic');
});

test('an option not left to users: the administrator\'s value, whatever is stored', () => {
    const config = store({[DENSITY]: 'compact', [userEditableParam(DENSITY)]: false});

    assert.equal(isUserEditable(config, DENSITY), false);
    assert.equal(getValue(config, store({[DENSITY]: 'comfortable'}), DENSITY), 'compact');
    assert.deepEqual(getUserOptionList(config), [MODE, LAYOUT]);
});

test('unknown values are ignored', () => {
    const config = store({[MODE]: 'purple'});

    assert.equal(getDefault(config, MODE), 'light');
    assert.equal(getValue(config, store({[MODE]: 'neon'}), MODE), 'light');
});

test('a user\'s choice is stored only when it differs from the administrator\'s value', () => {
    const config = store({[MODE]: 'dark'});

    assert.equal(toStoredValue(config, MODE, 'dark'), null);
    assert.equal(toStoredValue(config, MODE, 'light'), 'light');
    assert.equal(toStoredValue(config, MODE, 'neon'), null);
    assert.equal(toStoredValue(store({}), DENSITY, 'comfortable'), null);
    assert.equal(toStoredValue(store({}), DENSITY, 'compact'), 'compact');
});

test('default settings for the administration page', () => {
    assert.deepEqual(getDefaultSettings(), {
        [MODE]: 'light',
        [userEditableParam(MODE)]: true,
        [LAYOUT]: 'split',
        [userEditableParam(LAYOUT)]: true,
        [DENSITY]: 'comfortable',
        [userEditableParam(DENSITY)]: true,
    });
});
