/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const { spawn } = require('child_process');
const { resolveFfmpegPath, resolveYtdlpPath } = require('./binaries');
const { streamArgs } = require('./extractor');

let livekit = null;
let livekitError = null;
try {
    livekit = require('@livekit/rtc-node');
} catch (error) {
    livekitError = error;
}

const SAMPLE_RATE = 48000;
const CHANNELS = 1;
const FRAME_SAMPLES = 4800; // 100 ms
const FRAME_BYTES = FRAME_SAMPLES * 2;

// discord-player'ın ffmpeg filtre isimlerinin ffmpeg karşılıkları.
const FILTER_CHAINS = {
    '8D': 'apulsator=hz=0.125',
    'bassboost': 'bass=g=10',
    'haas': 'aecho=0.8:0.88:60:0.4',
    'nightcore': 'asetrate=48000*1.25,aresample=48000,atempo=0.8',
    'vaporwave': 'asetrate=48000*0.8,aresample=48000,atempo=1.25',
    'surrounding': 'aecho=0.8:0.9:1000:0.3',
    'karaoke': 'equalizer=f=1000:t=q:w=1:g=-10',
    'tremolo': 'tremolo=f=5:d=0.5',
    'vibrato': 'vibrato=f=5:d=0.5',
    'flanger': 'flanger',
    'gate': 'agate=threshold=0.01',
    'earrape': 'volume=6',
    'lofi': 'lowpass=f=2000,volume=0.8'
};

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Kuyruk nesnesi olmadan da (ör. !leave fallback) gateway op 4 göndermek için.
function sendVoicePlacement(client, guild, channelId, options = {}) {
    const payload = {
        guild_id: String(guild.id),
        channel_id: channelId ? String(channelId) : null,
        self_mute: false,
        self_deaf: options.selfDeaf !== false
    };
    if (options.connectionId) payload.connection_id = options.connectionId;
    const shard = guild.shard || client.ws.shards.get(guild.shardId);
    if (!shard) throw new Error('Bu sunucu için gateway shard bulunamadı.');
    shard.send({ op: 4, d: payload });
    return payload;
}

function filterChain(names) {
    const chain = (names || [])
        .map(name => FILTER_CHAINS[name])
        .filter(Boolean)
        .join(',');
    return chain || null;
}

class VoiceSession {
    constructor(client, guild, options = {}) {
        this.client = client;
        this.guild = guild;
        this.channel = null;
        this.options = options;
        this.room = null;
        this.source = null;
        this.track = null;
        this.publication = null;
        this.connectionId = null;
        this.volume = options.volume ?? 50;
        this.paused = false;
        this.pausedAt = null;
        this.pauseWaiters = [];
        this.playedSamples = 0;
        this.startOffsetMs = 0;
        this.processes = [];
        this.playToken = Symbol('idle');
        this.ended = Promise.resolve('idle');
        this._onGrant = null;
    }

    get connected() {
        return !!this.room;
    }

    get positionMs() {
        return this.startOffsetMs + Math.round((this.playedSamples * 1000) / SAMPLE_RATE);
    }

    async connect(channel) {
        if (this.connected && this.channel?.id === channel.id) return;
        if (this.connected) await this.disconnect();
        if (!livekit) {
            throw new Error(`@livekit/rtc-node yüklenemedi: ${livekitError?.message || 'bilinmeyen hata'}`);
        }

        const grant = await this._requestGrant(channel);
        const room = new livekit.Room();
        await room.connect(grant.endpoint, grant.token, {
            autoSubscribe: false,
            dynacast: true
        });

        const source = new livekit.AudioSource(SAMPLE_RATE, CHANNELS);
        const track = livekit.LocalAudioTrack.createAudioTrack('asphodel-music', source);
        const publishOptions = new livekit.TrackPublishOptions();
        publishOptions.source = livekit.TrackSource.SOURCE_MICROPHONE;
        await room.localParticipant.publishTrack(track, publishOptions);

        this.room = room;
        this.source = source;
        this.track = track;
        this.channel = channel;
        this.connectionId = grant.connection_id || null;
    }

    _requestGrant(channel) {
        const guildId = channel.guild.id;
        const channelId = channel.id;
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                this.client.off('raw', onRaw);
                reject(new Error('Ses kanalı için LiveKit izni 10 saniye içinde gelmedi.'));
            }, 10000);

            const onRaw = (packet) => {
                if (!packet || packet.t !== 'VOICE_SERVER_UPDATE') return;
                const data = packet.d || {};
                if (String(data.guild_id || '') !== String(guildId)) return;
                if (String(data.channel_id || '') !== String(channelId)) return;
                clearTimeout(timer);
                this.client.off('raw', onRaw);
                resolve(data);
            };

            this.client.on('raw', onRaw);
            channel.guild.shard.send({
                op: 4,
                d: {
                    guild_id: guildId,
                    channel_id: channelId,
                    self_mute: false,
                    self_deaf: this.options.selfDeaf !== false
                }
            });
        });
    }

    async disconnect() {
        this.stop('disconnect');
        if (this.track) {
            try { await this.track.close(); } catch {}
        }
        if (this.room) {
            try { await this.room.disconnect(); } catch {}
        }
        this.room = null;
        this.source = null;
        this.track = null;
        this.publication = null;
        if (this.channel) {
            const guildId = this.channel.guild.id;
            const payload = { guild_id: guildId, channel_id: null };
            if (this.connectionId) payload.connection_id = this.connectionId;
            try {
                this.channel.guild.shard.send({ op: 4, d: payload });
            } catch {}
        }
        this.channel = null;
        this.connectionId = null;
    }

    /**
     * Parçayı oynatmayı başlatır. Dönen promise parça bittiğinde/gönderildiğinde
     * bir sebep dizesiyle çözülür ('finished', 'skip', 'seek', 'stop', 'disconnect').
     */
    async play(track, options = {}) {
        if (!this.room || !this.source) throw new Error('Ses kanalına bağlı değilim.');
        this.stop('previous');

        const token = Symbol('play');
        this.playToken = token;
        this.playedSamples = 0;
        this.startOffsetMs = Math.max(0, Number(options.seek) || 0) * 1000;
        this.paused = false;
        this.pausedAt = null;
        this.pauseWaiters.splice(0).forEach(resolve => resolve());

        let endedResolve;
        this.ended = new Promise(resolve => { endedResolve = resolve; });

        const ffmpegBin = options.ffmpegPath || resolveFfmpegPath();
        const ytdlpBin = options.ytdlpPath || resolveYtdlpPath();
        const seek = Number(options.seek) || 0;
        const filter = filterChain(options.filters);
        const spawnedAt = Date.now();

        // resolve() sırasında doğrudan ses URL'si alındıysa ikinci bir
        // yt-dlp çağrısına gerek yok; ffmpeg URL'den doğrudan okur.
        let yt = null;
        const ffmpegArgs = ['-nostdin'];
        if (seek > 0) ffmpegArgs.push('-ss', String(seek));
        if (track.streamUrl) {
            if (track.streamHeaders) ffmpegArgs.push('-headers', track.streamHeaders);
            ffmpegArgs.push('-i', track.streamUrl);
        } else {
            yt = spawn(ytdlpBin, streamArgs(track.url || track.title, 0), {
                stdio: ['ignore', 'pipe', 'pipe'],
                shell: /\.(cmd|bat)$/i.test(ytdlpBin) // Windows test stub'lari icin
            });
            ffmpegArgs.push('-i', 'pipe:0');
        }
        ffmpegArgs.push('-f', 's16le', '-acodec', 'pcm_s16le', '-ac', String(CHANNELS), '-ar', String(SAMPLE_RATE));
        if (filter) ffmpegArgs.push('-af', filter);
        ffmpegArgs.push('pipe:1');

        const ff = spawn(ffmpegBin, ffmpegArgs, {
            stdio: [yt ? 'pipe' : 'ignore', 'pipe', 'pipe'],
            shell: /\.(cmd|bat)$/i.test(ffmpegBin)
        });
        if (yt) yt.stdout.pipe(ff.stdin);
        this.processes = yt ? [yt, ff] : [ff];

        // Eksik/bozuk binary spawn aninda 'error' firlatir; timeout'u beklemeden yakala.
        let spawnError = null;
        const failSpawn = (label, error) => {
            spawnError = error;
            console.error(`[SPAWN ${label}]`, error?.message || error);
            try { if (yt) yt.kill(); } catch {}
            try { ff.kill(); } catch {}
            endedResolve('error');
        };
        if (yt) yt.once('error', error => failSpawn('yt-dlp', error));
        ff.once('error', error => failSpawn('ffmpeg', error));

        let stderr = '';
        ff.stderr.on('data', chunk => {
            stderr = (stderr + chunk.toString()).slice(-2000);
        });
        if (yt) yt.stderr.on('data', () => {});

        const pump = this._pump(token, ff.stdout, endedResolve, stderr, ff, yt).catch(error => {
            console.error('[VOICE PUMP]', error);
            endedResolve('error');
        });

        // İlk ses çerçevesi gelene kadar bekle; böylece playerStart olayı
        // "gerçekten ses gidiyor" anında tetiklenir.
        const deadline = Date.now() + 15000;
        while (this.playToken === token && this.playedSamples === 0 && !spawnError && Date.now() < deadline) {
            await sleep(50);
        }
        if (spawnError) {
            this.stop('error');
            throw new Error(`Ses araclari baslatilamadi: ${spawnError.message || spawnError}`);
        }
        if (this.playedSamples === 0) {
            this.stop('error');
            throw new Error(`Ses akışı başlatılamadı.${stderr ? ` (${stderr.slice(-200)})` : ''}`);
        }
        console.log(`[TIMING] ilk-ses=${Date.now() - spawnedAt}ms ${track.streamUrl ? '(direkt URL)' : '(yt-dlp)'}`);
        // player paneli parça bitiminde değil, ilk ses çerçevesi LiveKit'e
        // gittiği anda gösterilsin.
        if (typeof options.onStart === 'function') {
            try { options.onStart(); } catch (error) { console.error('[VOICE ONSTART]', error); }
        }
        return this.ended;
    }

    async _pump(token, stream, endedResolve, stderr, ffmpegProcess, ytdlpProcess) {
        let carry = Buffer.alloc(0);
        const startedAt = Date.now();
        let pausedAccum = 0;

        for await (const chunk of stream) {
            if (this.playToken !== token) break;
            carry = Buffer.concat([carry, chunk]);

            while (carry.length >= FRAME_BYTES && this.playToken === token) {
                const bytes = carry.subarray(0, FRAME_BYTES);
                carry = carry.subarray(FRAME_BYTES);

                if (this.paused) {
                    await new Promise(resolve => this.pauseWaiters.push(resolve));
                    if (this.pausedAt) {
                        pausedAccum += Date.now() - this.pausedAt;
                        this.pausedAt = null;
                    }
                }
                if (this.playToken !== token) break;

                const target = startedAt + pausedAccum + Math.floor((this.playedSamples * 1000) / SAMPLE_RATE);
                const wait = target - Date.now();
                if (wait > 2) await sleep(wait);
                if (this.playToken !== token) break;

                const copy = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
                const samples = new Int16Array(copy);
                const gain = Math.max(0, Math.min(1.5, this.volume / 100));
                if (gain !== 1) {
                    for (let i = 0; i < samples.length; i++) {
                        const value = Math.round(samples[i] * gain);
                        samples[i] = Math.max(-32768, Math.min(32767, value));
                    }
                }

                const frame = new livekit.AudioFrame(samples, SAMPLE_RATE, CHANNELS, FRAME_SAMPLES);
                await this.source.captureFrame(frame);
                this.playedSamples += FRAME_SAMPLES;
            }
        }

        if (this.playToken === token) {
            const failed = (ffmpegProcess && ffmpegProcess.exitCode) || (ytdlpProcess && ytdlpProcess.exitCode);
            endedResolve(failed ? 'error' : 'finished');
        } else endedResolve(this.stopReason || 'stop');
    }

    stop(reason = 'stop') {
        this.stopReason = reason;
        this.playToken = Symbol('stopped');
        this.paused = false;
        this.pauseWaiters.splice(0).forEach(resolve => resolve());
        for (const child of this.processes) {
            if (!child.killed) {
                try { child.kill('SIGTERM'); } catch {}
            }
        }
        this.processes = [];
    }

    setPaused(paused) {
        if (this.paused === paused) return;
        this.paused = paused;
        if (paused) {
            this.pausedAt = Date.now();
        } else {
            this.pauseWaiters.splice(0).forEach(resolve => resolve());
        }
    }

    setVolume(volume) {
        this.volume = Math.max(0, Math.min(150, Number(volume) || 0));
        return true;
    }
}

module.exports = { VoiceSession, FILTER_CHAINS, sendVoicePlacement };
