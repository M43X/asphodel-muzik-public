/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const { EventEmitter } = require('events');
const { resolve } = require('./extractor');
const { VoiceSession, FILTER_CHAINS } = require('./voice-session');
const { QueueRepeatMode } = require('./constants');

function formatDuration(ms) {
    const total = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

class TrackCollection extends Array {
    get size() {
        return this.length;
    }

    toArray() {
        return Array.from(this);
    }

    shuffle() {
        for (let i = this.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this[i], this[j]] = [this[j], this[i]];
        }
        return this;
    }
}

class Track {
    constructor(info, requestedBy) {
        this.id = info.id;
        this.title = info.title;
        this.cleanTitle = info.cleanTitle || info.title;
        this.author = info.author || 'Bilinmiyor';
        this.durationMs = info.durationMs || 0;
        this.duration = formatDuration(this.durationMs);
        this.url = info.url;
        this.streamUrl = info.streamUrl || null;
        this.streamHeaders = info.streamHeaders || null;
        this.thumbnail = info.thumbnail || null;
        this.playlist = info.playlist || null;
        this.requestedBy = requestedBy || null;
        this.source = 'youtube';
    }
}

class Queue {
    constructor(player, guild, options = {}) {
        this.player = player;
        this.client = player.client;
        this.guild = guild;
        this.metadata = options.metadata || {};
        this.options = Object.assign({
            leaveOnEmpty: true,
            leaveOnEmptyCooldown: 60000,
            leaveOnEnd: true,
            leaveOnEndCooldown: 60000,
            leaveOnStop: true,
            selfDeaf: true,
            volume: 50
        }, options);

        this.tracks = new TrackCollection();
        this.history = {
            tracks: new TrackCollection(),
            previous: () => this.previous()
        };
        this.currentTrack = null;
        this.repeatMode = QueueRepeatMode.OFF;
        this.playing = false;
        this.generation = 0;
        this.channel = null;

        this.voice = new VoiceSession(this.client, guild, {
            volume: this.options.volume,
            selfDeaf: this.options.selfDeaf
        });
        this.voice.setVolume(this.options.volume);
        this.node = new NodeController(this);
        this.filters = { ffmpeg: new FfmpegFilters(this) };

        this._emptyTimer = setInterval(() => this._checkEmpty(), 20000);
        if (this._emptyTimer.unref) this._emptyTimer.unref();
    }

    get durationFormatted() {
        return formatDuration(this._allDurations());
    }

    isPlaying() {
        return this.playing && !this.voice.paused;
    }

    _allDurations() {
        const durations = this.tracks.toArray().map(track => track.durationMs || 0);
        if (this.currentTrack) durations.unshift(this.currentTrack.durationMs || 0);
        return durations.reduce((sum, value) => sum + value, 0);
    }

    _emit(name, ...args) {
        this.player.events.emit(name, this, ...args);
    }

    async connect(channel) {
        await this.voice.connect(channel);
        this.channel = channel;
        return this;
    }

    setRepeatMode(mode) {
        this.repeatMode = mode;
        return this.repeatMode;
    }

    async _checkEmpty() {
        if (!this.playing || !this.channel || this.voice.paused) return;
        const members = this.channel.members;
        if (!members || typeof members.filter !== 'function' || members.size === 0) return;
        const humans = members.filter(member => !member.user?.bot);
        if (humans.size > 0) return;

        // Boş kanal: kullanıcıya haber ver ve varsayılan ayarda ayrıl.
        this._emit('emptyChannel');
        if (!this.options.leaveOnEmpty) return;
        this.generation++;
        this.voice.stop('empty');
        this.playing = false;
        this.currentTrack = null;
        this.tracks.splice(0);
        await this.voice.disconnect();
    }

    async _startCurrent(seek = 0) {
        const track = this.currentTrack;
        if (!track || !this.voice.connected) return;
        const generation = ++this.generation;
        this.playing = true;

        // voice.play() ilk ses çerçevesini bekler, ardından parça bitene kadar
        // çözülmeyen bir promise döner. Dışarıdan await edersek playerStart
        // yalnızca parça sonunda tetiklenir ve panel hiç görünmez. Bu yüzden
        // başlangıcı onStart ile, bitişi ise dönen promise ile takip ediyoruz.
        const started = this.voice.play(track, {
            seek,
            volume: this.voice.volume,
            filters: this.filters.ffmpeg.getFiltersEnabled(),
            ffmpegPath: this.client.ffmpegPath,
            ytdlpPath: this.client.ytdlpPath,
            onStart: () => {
                if (generation === this.generation) this._emit('playerStart', track);
            }
        });

        started.then(reason => {
            if (generation !== this.generation) return;
            this._onTrackEnd(reason, track);
        }).catch(error => {
            if (generation !== this.generation) return;
            this.playing = false;
            this._emit('playerError', error, track);
            this._advance('error');
        });
    }

    async _onTrackEnd(reason, track) {
        this.playing = false;

        if (reason === 'finished') this._emit('playerFinish', track);
        else if (reason === 'skip') this._emit('playerSkip', track, 'skip', 'Parça atlandı.');
        else if (reason === 'error') this._emit('playerError', new Error('Parça oynatılırken hata oluştu.'), track);

        await this._advance(reason);
    }

    async _advance(reason) {
        if (reason === 'finished' && this.repeatMode === QueueRepeatMode.TRACK) {
            return this._startCurrent(0);
        }
        if (this.repeatMode === QueueRepeatMode.QUEUE && this.currentTrack && reason !== 'empty') {
            this.tracks.push(this.currentTrack);
        }
        // AUTOPLAY, Micup'ta önerilen parça bulma uç noktası olmadığı için
        // kuyruk döngüsü gibi davranır.
        if (this.repeatMode === QueueRepeatMode.AUTOPLAY && this.currentTrack && reason !== 'empty') {
            this.tracks.push(this.currentTrack);
        }

        const next = this.tracks.shift();
        if (next) {
            this.currentTrack = next;
            this.history.tracks.push(next);
            return this._startCurrent(0);
        }

        this.currentTrack = null;
        this._emit('emptyQueue');
        if (this.options.leaveOnEnd && reason !== 'empty') await this.voice.disconnect();
    }

    async _restart(seekSeconds = 0) {
        if (!this.currentTrack || !this.voice.connected) return false;
        await this._startCurrent(Math.max(0, Number(seekSeconds) || 0));
        return true;
    }

    async previous() {
        const previousTrack = this.history.tracks.pop();
        if (!previousTrack) return false;
        if (this.currentTrack) this.tracks.unshift(this.currentTrack);
        this.currentTrack = previousTrack;
        await this._startCurrent(0);
        return true;
    }

    async delete() {
        clearInterval(this._emptyTimer);
        this.generation++;
        this.playing = false;
        this.currentTrack = null;
        this.tracks.splice(0);
        await this.voice.disconnect();
        this.player.nodes.delete(this.guild.id);
    }
}

class NodeController {
    constructor(queue) {
        this.queue = queue;
    }

    get volume() {
        return this.queue.voice.volume;
    }

    setVolume(volume) {
        return this.queue.voice.setVolume(volume);
    }

    isPaused() {
        return this.queue.voice.paused;
    }

    setPaused(paused) {
        this.queue.voice.setPaused(!!paused);
        return true;
    }

    isPlaying() {
        return this.queue.playing && !this.queue.voice.paused;
    }

    skip() {
        if (!this.queue.currentTrack) return false;
        this.queue.voice.stop('skip');
        return true;
    }

    async seek(seconds) {
        return this.queue._restart(seconds);
    }

    getTimestamp() {
        const duration = this.queue.currentTrack?.durationMs || 0;
        const current = this.queue.voice.positionMs;
        return {
            current: { value: current, label: formatDuration(current) },
            total: { value: duration, label: formatDuration(duration) }
        };
    }

    createProgressBar(options = {}) {
        const timestamp = this.getTimestamp();
        const length = options.length || 14;
        const percent = timestamp.total.value > 0
            ? Math.max(0, Math.min(1, timestamp.current.value / timestamp.total.value))
            : 0;
        const position = Math.round(percent * length);
        const left = options.leftChar || '▬';
        const right = options.rightChar || '▬';
        const indicator = options.indicator || '🔘';
        const bar = left.repeat(position) + indicator + right.repeat(Math.max(0, length - position));
        return `\`${timestamp.current.label}\` ${bar} \`${timestamp.total.label}\``;
    }

    get totalDuration() {
        return formatDuration(this.queue._allDurations());
    }
}

class FfmpegFilters {
    constructor(queue) {
        this.queue = queue;
        this.active = new Set();
    }

    getFiltersEnabled() {
        return Array.from(this.active);
    }

    async toggle(names) {
        const list = Array.isArray(names) ? names : [names];
        for (const name of list) {
            if (!FILTER_CHAINS[name]) continue;
            if (this.active.has(name)) this.active.delete(name);
            else this.active.add(name);
        }
        await this.queue._restart(this.queue.voice.positionMs / 1000);
        return this.getFiltersEnabled();
    }

    async setFilters(value) {
        this.active.clear();
        if (Array.isArray(value)) {
            for (const name of value) {
                if (FILTER_CHAINS[name]) this.active.add(name);
            }
        }
        await this.queue._restart(this.queue.voice.positionMs / 1000);
        return this.getFiltersEnabled();
    }
}

class NodeManager {
    constructor(player) {
        this.player = player;
        this.nodes = new Map();
    }

    get(guildId) {
        return this.nodes.get(String(guildId)) || null;
    }

    create(guild, options = {}) {
        const id = String(guild.id || guild);
        let queue = this.nodes.get(id);
        if (!queue) {
            queue = new Queue(this.player, guild, options);
            this.nodes.set(id, queue);
        }
        return queue;
    }

    delete(guildId) {
        return this.nodes.delete(String(guildId));
    }
}

class MicupPlayer {
    constructor(client) {
        this.client = client;
        this.events = new EventEmitter();
        this.events.setMaxListeners(50);
        this.nodes = new NodeManager(this);
    }

    async play(channel, query, options = {}) {
        const guild = channel.guild;
        const nodeOptions = options.nodeOptions || {};
        const queue = this.nodes.get(guild.id) || this.nodes.create(guild, nodeOptions);
        const requestedBy = options.requestedBy || nodeOptions.metadata?.requestedBy || null;

        // Panel ve kuyruk mesajları her zaman son !play komutunun verildiği kanala gitsin.
        // Eski davranışta kanal yalnızca ilk kez atanıyordu; kuyruk önceki oturumdan
        // kalan "chat" kanalını saklıyor ve yeni şarkı oraya düşüyordu.
        const commandChannel = nodeOptions.metadata?.channel;
        if (commandChannel) queue.metadata.channel = commandChannel;
        else if (!queue.metadata.channel) queue.metadata.channel = channel;
        if (requestedBy && !queue.metadata.requestedBy) queue.metadata.requestedBy = requestedBy;

        const newPanel = nodeOptions.metadata?.panelMessage;
        const oldPanel = queue.metadata.panelMessage;
        if (oldPanel && oldPanel !== newPanel) {
            // Eski kanalda kalmış paneli kaldır; silinemezse en azından butonlarını al.
            const stripButtons = () => (typeof oldPanel.edit === 'function'
                ? oldPanel.edit({ components: [] }) : Promise.resolve()).catch(() => {});
            if (typeof oldPanel.delete === 'function') oldPanel.delete().catch(stripButtons);
            else stripButtons();
        }
        if (newPanel) {
            // Yeni !play komutunun mesajı tek panel yuvası olsun: önceki
            // oturumdan kalan bayrakları sıfırla, aksi halde playerStart
            // komut mesajını atlayıp kanalda yeni bir panel açıyor.
            queue.metadata.panelMessage = newPanel;
            queue.metadata.panelActive = true;
            queue.metadata.panelStarted = false;
        } else if (commandChannel) {
            // Kuyruk doluyken gelen yeni play: eski kanalı işaret etmesin.
            // Sıradaki parça başladığında panel yeni komut kanalında açılacak.
            queue.metadata.panelMessage = null;
            queue.metadata.panelActive = false;
            queue.metadata.panelStarted = false;
            const oldCollector = queue.metadata.panelCollector;
            if (oldCollector && typeof oldCollector.stop === 'function') oldCollector.stop('replaced');
            queue.metadata.panelCollector = null;
        }
        if (nodeOptions.volume != null) queue.voice.setVolume(nodeOptions.volume);

        // yt-dlp araması ile Micup ses izni + LiveKit bağlantısını paralel
        // yapıyoruz. Böylece süreler toplanmaz; en uzun olanı kadar sürer.
        const startedAt = Date.now();
        const wasConnected = queue.connected;
        let infos;
        try {
            [infos] = await Promise.all([
                resolve(query, { ytdlpPath: this.client.ytdlpPath }),
                wasConnected ? Promise.resolve(queue) : queue.connect(channel)
            ]);
        } catch (error) {
            if (!wasConnected) await queue.voice.disconnect().catch(() => {});
            throw error;
        }
        console.log(`[TIMING] arama+bağlantı=${Date.now() - startedAt}ms`);
        if (!infos.length) throw new Error('No results');

        const tracks = infos.map(info => new Track(info, requestedBy));
        const playlist = tracks.length > 1 && tracks[0].playlist;
        queue.tracks.push(...tracks);

        if (playlist) queue._emit('audioTracksAdd', tracks);
        else tracks.forEach(track => queue._emit('audioTrackAdd', track));

        queue.channel = channel;

        if (!queue.currentTrack) {
            queue.currentTrack = queue.tracks.shift();
            queue.history.tracks.push(queue.currentTrack);
            await queue._startCurrent(0);
        }
        return queue;
    }
}

module.exports = { MicupPlayer, Queue, Track, TrackCollection, formatDuration, QueueRepeatMode };
