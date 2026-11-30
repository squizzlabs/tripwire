const assert = require('assert');
const vm = require('vm');
const {readSource} = require('./helpers/source');

describe('Tab-local follow preference', function() {
    function load(session = new Map(), shared = new Map(), userID = 1) {
        const element = new Proxy(function() {}, {get: () => element, apply: () => element});
        const $ = () => element;
        $.map = values => values;
        $.inArray = () => -1;
        $.extend = Object.assign;
        let posted;
        $.ajax = request => { posted = JSON.parse(request.data.options); };
        const context = vm.createContext({
            $, init: {userID, corporationID: 2},
            localStorage: {getItem: key => shared.get(key) || null, setItem: (key, value) => shared.set(key, value)},
            sessionStorage: {getItem: key => session.get(key) || null, setItem: (key, value) => session.set(key, value)},
            bookmarkSettings: require('../../public/js/bookmark-settings'),
            setTimeout: () => 1, window: {}, tripwire: null, guidance: null,
            chain: {redraw() {}}, viewingSystemID: 1
        });
        vm.runInContext('init.options = {buttons: {follow: true}}', context);
        vm.runInContext(readSource('options'), context);
        context.window.options = context.options;
        return {context, options: context.options, posted: () => posted};
    }

    it('defaults a new tab to off despite legacy shared follow settings', function() {
        const shared = new Map([['tripwire_options', JSON.stringify({userID: 1, grid: {}, buttons: {follow: true}})]]);
        assert.equal(load(new Map(), shared).options.buttons.follow, false);
    });

    it('keeps two tabs independent through saves and reloads for the same character', function() {
        const shared = new Map(), firstSession = new Map(), secondSession = new Map();
        const first = load(firstSession, shared);
        const second = load(secondSession, shared);
        first.options.buttons.follow = true;
        first.options.save();
        second.options.buttons.follow = false;
        second.options.save();
        assert.equal(first.options.buttons.follow, true);
        assert.equal(second.options.buttons.follow, false);
        assert.equal(load(firstSession, shared).options.buttons.follow, true);
        assert.equal(load(secondSession, shared).options.buttons.follow, false);
        assert.equal(first.posted().buttons.follow, undefined);
        assert.equal(JSON.parse(shared.get('tripwire_options')).buttons.follow, undefined);
    });

    it('does not restore another account’s tab preference', function() {
        const session = new Map([['tripwire_follow_1', 'true']]);
        assert.equal(load(session, new Map(), 2).options.buttons.follow, false);
    });

    it('preserves tab follow when shared preferences are loaded later', function() {
        const {context, options} = load(new Map([['tripwire_follow_1', 'true']]));
        vm.runInContext('options.load({buttons: {follow: false}})', context);
        assert.equal(options.buttons.follow, true);
    });
});
