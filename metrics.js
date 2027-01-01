const client = require('prom-client');

client.collectDefaultMetrics();

const labelNames = ['method', 'route', 'status'];
const httpRequests = new client.Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests.',
    labelNames
});
const httpDuration = new client.Histogram({
    name: 'http_request_duration_seconds',
    help: 'HTTP request latency in seconds.',
    labelNames,
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10]
});

function metricsMiddleware(req, res, next) {
    const stop = httpDuration.startTimer();
    res.on('finish', () => {
        // The route template (/things/:id), so ids never become label values.
        const route = req.route ? req.route.path : 'unmatched';
        if (route === '/health' || route === '/metrics') return;

        const labels = { method: req.method, route, status: res.statusCode };
        httpRequests.inc(labels);
        stop(labels);
    });
    next();
}

async function metricsHandler(req, res) {
    res.set('Content-Type', client.register.contentType);
    res.end(await client.register.metrics());
}

module.exports = { metricsMiddleware, metricsHandler };
