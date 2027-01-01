const test = require('node:test');
const assert = require('node:assert');
const app = require('./server');

let server;
let base;

test.before(async () => {
    server = app.listen(0);
    await new Promise(resolve => server.once('listening', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => server.close());

async function scrape() {
    const res = await fetch(`${base}/metrics`);
    assert.strictEqual(res.status, 200);
    assert.match(res.headers.get('content-type'), /^text\/plain/);
    return res.text();
}

test('GET /metrics serves Node runtime metrics', async () => {
    assert.match(await scrape(), /^process_cpu_user_seconds_total /m);
});

test('requests are counted and timed by route template, not raw URL', async () => {
    // No database is connected, so the handler answers 500.
    const res = await fetch(`${base}/validate/user-42`);
    assert.strictEqual(res.status, 500);

    const body = await scrape();
    const labels = 'method="GET",route="/validate/:userId",status="500"';
    assert.ok(body.includes(`http_requests_total{${labels}} 1`), body);
    assert.ok(body.includes(`http_request_duration_seconds_count{${labels}} 1`), body);
    assert.ok(!body.includes('user-42'), 'raw URL leaked into labels');
});

test('unknown paths share one "unmatched" route label', async () => {
    await fetch(`${base}/no-such-path`);
    const body = await scrape();
    assert.ok(body.includes('http_requests_total{method="GET",route="unmatched",status="404"} 1'), body);
    assert.ok(!body.includes('no-such-path'));
});

test('health checks and scrapes are not counted', async () => {
    assert.strictEqual((await fetch(`${base}/health`)).status, 200);
    await scrape();
    const body = await scrape();
    assert.ok(!body.includes('route="/health"'));
    assert.ok(!body.includes('route="/metrics"'));
});
