/* jshint -W097 */
/* jshint strict: false */
/* jslint node: true */
'use strict';

const assert = require('node:assert/strict');

function connectAndCapture(url, options) {
    let wsUrl;
    class FakeWebSocket {
        constructor(capturedUrl) {
            wsUrl = capturedUrl;
        }
        close() {}
    }

    delete require.cache[require.resolve('../build/cjs/socket.io.js')];
    require('../build/cjs/socket.io.js');
    globalThis.WebSocket = FakeWebSocket;
    globalThis.io.connect(url, options);
    return wsUrl;
}

function parseWsUrl(wsUrl) {
    const parsed = new URL(wsUrl.replace(/^wss/i, 'https'));
    return {
        origin: parsed.origin,
        pathname: parsed.pathname,
        sid: parsed.searchParams.get('sid'),
        name: parsed.searchParams.get('name'),
    };
}

describe('@iobroker/ws path option', () => {
    it('connects to origin when path option is omitted', () => {
        const wsUrl = parseWsUrl(connectAndCapture('https://iot.home.arpa'));

        assert.equal(wsUrl.origin, 'https://iot.home.arpa');
        assert.equal(wsUrl.pathname, '/');
        assert.ok(wsUrl.sid);
        assert.equal(wsUrl.name, null);
    });

    it('uses options.path on the websocket url', () => {
        const wsUrl = parseWsUrl(connectAndCapture('https://iot.home.arpa', { path: '/web/socket.io' }));

        assert.equal(wsUrl.origin, 'https://iot.home.arpa');
        assert.equal(wsUrl.pathname, '/web');
        assert.ok(wsUrl.sid);
    });

    it('supports LegacyConnection-style url with path in connect url and path option', () => {
        const wsUrl = parseWsUrl(
            connectAndCapture('https://iot.home.arpa/web/', {
                path: '/web/socket.io',
                name: 'vis-2',
            }),
        );

        assert.equal(wsUrl.origin, 'https://iot.home.arpa');
        assert.equal(wsUrl.pathname, '/web');
        assert.ok(wsUrl.sid);
        assert.equal(wsUrl.name, 'vis-2');
    });

    it('keeps pathname from connect url when path option is omitted', () => {
        const wsUrl = parseWsUrl(connectAndCapture('https://iot.home.arpa/web/'));

        assert.equal(wsUrl.origin, 'https://iot.home.arpa');
        assert.equal(wsUrl.pathname, '/web/');
        assert.ok(wsUrl.sid);
    });

    it('ignores admin adapter tab path and connects to origin', () => {
        const wsUrl = parseWsUrl(
            connectAndCapture('https://iot.home.arpa', {
                path: '/adapter/echarts/socket.io',
                name: 'echarts',
            }),
        );

        assert.equal(wsUrl.origin, 'https://iot.home.arpa');
        assert.equal(wsUrl.pathname, '/');
        assert.ok(wsUrl.sid);
        assert.equal(wsUrl.name, 'echarts');
    });
});
