const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const ROOT = path.resolve(__dirname);

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.wasm': 'application/wasm',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.data': 'application/octet-stream',
    '.bin': 'application/octet-stream',
};

const server = http.createServer((req, res) => {
    // CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', '*');

    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    let reqPath;
    try {
        reqPath = decodeURIComponent(req.url.split('?')[0]);
        if (reqPath.includes('\0')) throw new Error();
    } catch {
        res.writeHead(400).end();
        return;
    }
    if (/^\/games\/gta-vice-city(?:\/index\.html|\/)?$/.test(reqPath)) {
        res.writeHead(301, {Location:'/games/quenq-gta-vice-city/'}).end();
        return;
    }
    if (reqPath.endsWith('/')) reqPath += 'index.html';

    const filePath = path.join(ROOT, reqPath.replace(/^\/+/, ''));
    if (!filePath.startsWith(ROOT + path.sep) || reqPath.split(/[\\/]/).some(part => part.startsWith('.'))) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
    }

    fs.stat(filePath, (err, stats) => {
        if (stats?.isDirectory()) {
            res.writeHead(301, {Location: '/' + req.url.split('?')[0].replace(/^\/+/, '') + '/'}).end();
            return;
        }
        if (err || !stats.isFile()) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('Not Found: ' + reqPath);
            return;
        }

        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';

        // Check for range request
        const range = req.headers.range;
        if (range) {
            const parts = /^bytes=(\d*)-(\d*)$/.exec(range);
            const start = parts?.[1] ? Number(parts[1]) : Math.max(0, stats.size - Number(parts?.[2]));
            const end = parts?.[1] && parts[2] ? Math.min(stats.size - 1, Number(parts[2])) : stats.size - 1;
            if (!parts || start > end) {
                res.writeHead(416, {'Content-Range': 'bytes */' + stats.size}).end();
                return;
            }
            const chunksize = (end - start) + 1;
            const file = fs.createReadStream(filePath, { start, end });

            res.writeHead(206, {
                'Content-Range': `bytes ${start}-${end}/${stats.size}`,
                'Accept-Ranges': 'bytes',
                'Content-Length': chunksize,
                'Content-Type': contentType,
            });
            file.pipe(res);
        } else {
            res.writeHead(200, {
                'Content-Length': stats.size,
                'Content-Type': contentType,
                'Accept-Ranges': 'bytes',
            });
            fs.createReadStream(filePath).pipe(res);
        }
    });
});

server.listen(PORT, '127.0.0.1', () => {
    console.log(`Server listening on http://127.0.0.1:${PORT}`);
});
