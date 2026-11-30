const assert = require('assert');
const vm = require('vm');
const {readSource} = require('./helpers/source');

describe('Map startup drawing', function() {
    let context, ready, retry, received;
    const map = {42: {id: 42, initialID: 10, secondaryID: 11}};
    const rendered = new Error('Reached node generation');

    beforeEach(function() {
        ready = false;
        received = null;
        function Renderer() {
            this.ready = () => ready;
            this.switchTo = () => {};
        }
        context = {
            ChainMapRendererOrgchart: Renderer,
            ChainMapRendererOrgchartTop: Renderer,
            ChainMapRendererOrgchartSide: Renderer,
            ChainMapRendererRadial: Renderer,
            options: {chain: {renderer: 'orgChart'}},
            tripwire: {client: {signatures: {}}},
            $: {extend: (deep, target, source) => Object.assign(target, JSON.parse(JSON.stringify(source || {})))},
            setTimeout: callback => { retry = callback; return 1; },
            clearTimeout: () => { retry = null; }
        };
        vm.runInNewContext('Object.sort = function() {};\n' + readSource('chain-map'), context);
        context.chain.nodes = data => { received = data; throw rendered; };
    });

    function finishDrawing() {
        ready = true;
        assert.throws(() => retry(), error => error === rendered);
        assert.deepEqual(received, map);
    }

    it('retains the initial map when a redraw arrives before the renderer is ready', function() {
        context.chain.draw({map});
        context.chain.redraw();
        finishDrawing();
    });

    it('retains the initial map across an occupancy-only update', function() {
        context.chain.draw({map});
        context.chain.draw({map: null, occupied: []});
        finishDrawing();
    });

    it('waits for signatures without losing the initial map to a redraw', function() {
        ready = true;
        context.tripwire.client.signatures = null;
        context.chain.draw({map});
        context.chain.redraw();
        context.tripwire.client.signatures = {};
        finishDrawing();
    });
});
