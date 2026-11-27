/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const fs = require('fs');
const path = require('path');

const WIN_TOOLS = 'C:\\Program Files\\MicupTools';

function firstExisting(candidates, fallback) {
    for (const candidate of candidates) {
        if (!candidate) continue;
        if (candidate === fallback && candidate === 'ffmpeg') return candidate;
        try {
            if (fs.existsSync(candidate)) return candidate;
        } catch {}
    }
    return fallback;
}

function resolveFfmpegPath() {
    let fromPackage = null;
    try {
        fromPackage = require('ffmpeg-static');
    } catch {}
    return firstExisting([
        path.join(__dirname, '..', 'bin', 'ffmpeg.exe'),
        path.join(__dirname, '..', 'bin', 'ffmpeg'),
        path.join(WIN_TOOLS, 'ffmpeg.exe'),
        fromPackage,
        '/usr/bin/ffmpeg'
    ], 'ffmpeg');
}

function resolveYtdlpPath() {
    return firstExisting([
        path.join(__dirname, '..', 'bin', 'yt-dlp.exe'),
        path.join(__dirname, '..', 'bin', 'yt-dlp'),
        path.join(WIN_TOOLS, 'yt-dlp.exe'),
        '/usr/bin/yt-dlp'
    ], 'yt-dlp');
}

module.exports = { resolveFfmpegPath, resolveYtdlpPath };
