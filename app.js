const NodeMediaServer = require('node-media-server');

var express = require('express');
var path = require('path');
var logger = require('morgan');

const config = {
    rtmp: {
        port: 9052,
        chunk_size: 4096, // Smaller chunks for lower latency
        gop_cache: false, // Disable GOP cache for real-time
        ping: 10,         // More frequent pings
        ping_timeout: 30
    },
    http: {
        port: 9050,
        mediaroot: './media',
        allow_origin: '*',
        api: true
    },
    hls: {
        port: 9051,
        mediaroot: './media',
        allow_origin: '*'
    },
};

// Create and start the Node Media Server
const nms = new NodeMediaServer(config);

// Event handlers
nms.on('preConnect', (id, args) => {
    console.log('[NodeEvent on preConnect]', `id=${id} args=${JSON.stringify(args)}`);
});

nms.on('postConnect', (id, args) => {
    console.log('[NodeEvent on postConnect]', `id=${id} args=${JSON.stringify(args)}`);
});

nms.on('doneConnect', (id, args) => {
    console.log('[NodeEvent on doneConnect]', `id=${id} args=${JSON.stringify(args)}`);
});

nms.on('prePublish', (id, StreamPath, args) => {
    const session = nms.getSession(id);
    const streamKey = StreamPath.split('/').pop();
    const allowedKeys = ['cam1', 'cam2']; // allowed streams
    if (!allowedKeys.includes(streamKey)) {
        session.reject();
    }
});

nms.on('postPublish', (id, StreamPath, args) => {
    console.log('[NodeEvent on postPublish]', `id=${id} StreamPath=${StreamPath} args=${JSON.stringify(args)}`);
});

nms.on('donePublish', (id, StreamPath, args) => {
    console.log('[NodeEvent on donePublish]', `id=${id} StreamPath=${StreamPath} args=${JSON.stringify(args)}`);
});

// Start the server
nms.run();

var app = express();

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/streams', (req, res) => {
    const streams = nms.getSession();
    res.json(streams);
});

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
//
app.listen(9053, () => {
    console.log('API Server running on port 9053');
    console.log('RTMP Server running on port 9052');
    console.log('HTTP-FLV Server running on port 9050');
    console.log('HLS Server running on port 9051');
});

module.exports = app;
