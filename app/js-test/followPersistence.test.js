const assert = require('assert');
const vm = require('vm');
const {readSource} = require('./helpers/source');

describe('Follow preference restoration', function() {
    function load(serverFollow, localFollow, userID = 1) {
        const element = new Proxy(function() {}, {get: () => element, apply: () => element});
        const $ = () => element;
        $.map = values => values;
        $.inArray = () => -1;
        $.extend = Object.assign;
        const context = vm.createContext({
            $, init: {userID: 1, corporationID: 2},
            localStorage: {getItem: () => JSON.stringify({userID, grid: {}, buttons: {follow: localFollow}})},
            bookmarkSettings: require('../../public/js/bookmark-settings'),
            setTimeout: () => 1, window: {}, tripwire: null, guidance: null,
            chain: {redraw() {}}, viewingSystemID: 1
        });
        vm.runInContext('init.options = ' + JSON.stringify({buttons: {follow: serverFollow}}), context);
        vm.runInContext(readSource('options'), context);
        return context;
    }

    it('restores enabled follow when the server still has the previous disabled value', function() {
        assert.equal(load(false, true).options.buttons.follow, true);
    });

    it('restores disabled follow when the server still has the previous enabled value', function() {
        assert.equal(load(true, false).options.buttons.follow, false);
    });

    it('does not restore another account’s follow preference', function() {
        assert.equal(load(false, true, 2).options.buttons.follow, false);
    });

    it('does not reuse the startup cache when preferences are explicitly loaded later', function() {
        const context = load(false, true);
        vm.runInContext('options.load({buttons: {follow: false}})', context);
        assert.equal(context.options.buttons.follow, false);
    });
});
