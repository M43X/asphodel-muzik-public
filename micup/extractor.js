/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const { execFile } = require('child_process');
const { promisify } = require('util');
const { resolveYtdlpPath } = require('./binaries');

const execFileAsync = promisify(execFile);

// Aynı format ASPHODEL MÜZİK'in Discord sürümünde kullanılıyordu.
const AUDIO_FORMAT = 'bestaudio[acodec=opus][abr<=160]/bestaudio[ext=webm][abr<=160]/bestaudio[abr<=160]/bestaudio/best';

function isUrl(value) {
    return /^https?:\/\//i.test(value) || /^(spotify|soundcloud):/i.test(value);
}

// yt-dlp'nin --dump-single-json çıktısından, ikinci bir yt-dlp çağrısına
// gerek kalmadan ffmpeg'in doğrudan kullanabileceği ses URL'sini seçer.
function pickAudioFormat(raw) {
    const formats = Array.isArray(raw?.formats) ? raw.formats : [];
    const requested = Array.isArray(raw?.requested_formats) ? raw.requested_formats : [];
    const usable = (formats.length ? formats : requested).filter(format =>
        format && format.url && String(format.vcodec || '') === 'none' && String(format.acodec || '') !== 'none'
    );
    if (!usable.length) return null;

    const abr = format => Number(format.abr) || 0;
    const first = list => (list.length ? list[0] : null);
    const chosen =
        first(usable.filter(format => format.acodec === 'opus' && abr(format) <= 160)) ||
        first(usable.filter(format => format.ext === 'webm' && abr(format) <= 160)) ||
        first(usable.filter(format => abr(format) <= 160)) ||
        usable[0];
    if (!chosen) return null;

    const headers = chosen.http_headers
        ? Object.entries(chosen.http_headers).map(([key, value]) => `${key}: ${value}`).join('\r\n') + '\r\n'
        : null;
    return { url: chosen.url, headers };
}

function normalize(raw, playlist, audioFormat) {
    if (!raw) return null;
    const thumbnails = raw.thumbnails || [];
    const thumbnail = raw.thumbnail
        || (thumbnails.length ? thumbnails[thumbnails.length - 1].url : null)
        || null;
    const durationSeconds = Number(raw.duration) || 0;
    return {
        id: String(raw.id || raw.webpage_url || ''),
        title: raw.title || raw.webpage_url || 'Bilinmeyen parça',
        cleanTitle: raw.clean_title || raw.title || 'Bilinmeyen parça',
        author: raw.channel || raw.uploader || raw.artist || 'Bilinmiyor',
        durationMs: durationSeconds > 0 ? Math.round(durationSeconds * 1000) : 0,
        url: raw.webpage_url || raw.url || '',
        streamUrl: audioFormat?.url || null,
        streamHeaders: audioFormat?.headers || null,
        thumbnail,
        playlist: playlist || null
    };
}

async function run(bin, args) {
    const { stdout } = await execFileAsync(bin, args, {
        timeout: 30000,
        maxBuffer: 16 * 1024 * 1024
    });
    return stdout || '';
}

async function resolve(query, options = {}) {
    const bin = options.ytdlpPath || resolveYtdlpPath();
    const target = isUrl(query) ? query : `ytsearch1:${query}`;
    const baseArgs = [
        '--no-warnings',
        '--quiet',
        '--no-part',
        '--dump-single-json',
        '--skip-download'
    ];

    let data;
    if (isUrl(query)) {
        // Önce hızlı bir tarama: çalma listesi mi, tek parça mı?
        try {
            const flat = await run(bin, [...baseArgs, '--flat-playlist', query]);
            const parsed = JSON.parse(flat);
            const entries = Array.isArray(parsed.entries) ? parsed.entries.filter(Boolean) : [];
            if (entries.length > 1) {
                const playlist = {
                    title: parsed.title || parsed.id || 'Oynatma Listesi',
                    url: parsed.webpage_url || query
                };
                return entries.map(entry => normalize(entry, playlist, pickAudioFormat(entry))).filter(Boolean);
            }
        } catch {
            // Flat tarama başarısızsa tam taramaya düş.
        }
    }

    const output = await run(bin, [...baseArgs, target]);
    try {
        data = JSON.parse(output);
    } catch {
        throw new Error('yt-dlp sonucu okunamadı.');
    }

    const entries = Array.isArray(data.entries) ? data.entries.filter(Boolean) : [data];
    const playlist = entries.length > 1 ? {
        title: data.title || 'Oynatma Listesi',
        url: data.webpage_url || query
    } : null;
    const tracks = entries.map(entry => normalize(entry, playlist, pickAudioFormat(entry))).filter(Boolean);
    if (!tracks.length) throw new Error('No results');
    return tracks;
}

function streamArgs(url) {
    return ['--no-warnings', '--quiet', '--no-part', '--no-playlist', '-f', AUDIO_FORMAT, '-o', '-', url];
}

module.exports = { resolve, streamArgs, isUrl, AUDIO_FORMAT, pickAudioFormat };
