/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

// Token/Micup bağlantısı gerektirmeyen yerel doğrulama.
// 1) ffmpeg -> PCM -> LiveKit captureFrame hattını sahte LiveKit ile test eder.
// 2) Kuyruk/komut arayüzünü (player.play, node.*, olay akışı) sahte extractor ile test eder.
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');

const root = path.resolve(__dirname, '..');
const tmp = path.join(os.tmpdir(), 'asphodel-micup-selftest');
fs.mkdirSync(tmp, { recursive: true });

const isWindows = process.platform === 'win32';
const stubExt = isWindows ? '.cmd' : '';
const fakeYtdlp = path.join(tmp, 'yt-dlp-fake' + stubExt);
const fakeFfmpeg = path.join(tmp, 'ffmpeg-fake' + stubExt);
const fakeYtdlpJs = path.join(tmp, 'yt-dlp-fake.js');
const fakeFfmpegJs = path.join(tmp, 'ffmpeg-fake.js');
// 1 saniyelik 48 kHz mono s16 sessizlik; fake ffmpeg stdin'i oldugu gibi gecirir.
fs.writeFileSync(fakeYtdlpJs, 'process.stdout.write(Buffer.alloc(96000));\n');
fs.writeFileSync(fakeFfmpegJs, 'process.stdin.pipe(process.stdout);\n');
if (isWindows) {
    const wrapper = (js) => '@echo off\r\n"' + process.execPath + '" "' + js + '" %*\r\n';
    fs.writeFileSync(fakeYtdlp, wrapper(fakeYtdlpJs));
    fs.writeFileSync(fakeFfmpeg, wrapper(fakeFfmpegJs));
} else {
    fs.writeFileSync(fakeYtdlp, '#!/bin/sh\nexec node "' + fakeYtdlpJs + '" "$@"\n');
    fs.writeFileSync(fakeFfmpeg, '#!/bin/sh\nexec node "' + fakeFfmpegJs + '" "$@"\n');
    fs.chmodSync(fakeYtdlp, 0o755);
    fs.chmodSync(fakeFfmpeg, 0o755);
}

let capturedFrames = 0;
class FakeRoom {
    async connect() {}
    async disconnect() {}
}
class FakeAudioSource {
    async captureFrame(frame) {
        assert.strictEqual(frame.data.length, 4800);
        assert.strictEqual(frame.sampleRate, 48000);
        assert.strictEqual(frame.channels, 1);
        capturedFrames++;
    }
    async close() {}
}
class FakeTrack {
    async close() {}
}
class FakePublishOptions {
    constructor(data = {}) { this.source = data.source; }
}

const livekitId = require.resolve('@livekit/rtc-node', { paths: [root] });
require.cache[livekitId] = {
    id: livekitId,
    filename: livekitId,
    loaded: true,
    children: [],
    paths: [],
    exports: {
        Room: FakeRoom,
        AudioSource: FakeAudioSource,
        AudioFrame: class {
            constructor(data, sampleRate, channels, samplesPerChannel) {
                this.data = data;
                this.sampleRate = sampleRate;
                this.channels = channels;
                this.samplesPerChannel = samplesPerChannel;
            }
        },
        LocalAudioTrack: { createAudioTrack: () => new FakeTrack() },
        TrackPublishOptions: FakePublishOptions,
        TrackSource: { SOURCE_MICROPHONE: 2 }
    }
};

async function testVoice() {
    // Windows .cmd stub'larinda cmd.exe '<' / '>' arglarini yonlendirme sanmasin.
    const extractorStubId = require.resolve(path.join(root, 'micup', 'extractor.js'));
    require.cache[extractorStubId] = {
        id: extractorStubId, filename: extractorStubId, loaded: true,
        children: [], paths: [], exports: { streamArgs: () => [] }
    };
    const { VoiceSession } = require(path.join(root, 'micup', 'voice-session'));
    const sent = [];
    const client = { on() {}, off() {} };
    const guild = { id: '123', shard: { send: packet => sent.push(packet) } };
    const channel = { id: '456', guild };
    const session = new VoiceSession(client, guild, { volume: 50 });
    session.room = new FakeRoom();
    session.source = new FakeAudioSource();
    session.channel = channel;

    const reason = await session.play({ url: 'fake://track' }, {
        ffmpegPath: fakeFfmpeg,
        ytdlpPath: fakeYtdlp,
        filters: ['bassboost', 'echo']
    });
    assert.strictEqual(reason, 'finished');
    assert.ok(capturedFrames >= 9 && capturedFrames <= 11, `frames=${capturedFrames}`);
    assert.strictEqual(session.positionMs, 1000);

    session.setVolume(120);
    assert.strictEqual(session.volume, 120);
    session.setPaused(true);
    assert.strictEqual(session.paused, true);
    session.setPaused(false);
    await session.disconnect();
    assert.strictEqual(sent.length, 1);
    assert.strictEqual(sent[0].op, 4);
    assert.strictEqual(sent[0].d.channel_id, null);
    console.log(`[OK] Ses hattı: ${capturedFrames} frame, op 4 ayrılma`);
}

async function testPlayer() {
    const extractorId = require.resolve(path.join(root, 'micup', 'extractor.js'));
    require.cache[extractorId] = {
        id: extractorId,
        filename: extractorId,
        loaded: true,
        children: [],
        paths: [],
        exports: {
            resolve: async () => [{
                id: '1',
                title: 'Test Parça',
                cleanTitle: 'Test Parça',
                author: 'Test',
                durationMs: 1000,
                url: 'fake://track',
                thumbnail: null
            }]
        }
    };

    const voicePath = path.join(root, 'micup', 'voice-session.js');
    const voice = require(voicePath);
    voice.VoiceSession.prototype.connect = async function (ch) {
        this.room = {};
        this.source = {};
        this.channel = ch;
    };
    voice.VoiceSession.prototype.play = async function (track, options = {}) {
        this.playedSamples = 100;
        // İlk ses çerçevesi gelmiş gibi davran. Parçanın bitiş promise'i
        // asla çözülmez; buna rağmen playerStart tetiklenmeli.
        setTimeout(() => {
            if (typeof options.onStart === 'function') options.onStart();
        }, 10);
        return new Promise(() => {});
    };
    voice.VoiceSession.prototype.disconnect = async function () {};

    const { MicupPlayer } = require(path.join(root, 'micup', 'player'));
    const player = new MicupPlayer({ ffmpegPath: fakeFfmpeg, ytdlpPath: fakeYtdlp });
    const events = [];
    ['audioTrackAdd', 'playerStart', 'emptyQueue', 'playerError']
        .forEach(name => player.events.on(name, () => events.push(name)));

    const guild = { id: 'g1', shard: { send() {} } };
    const voiceChannel = { id: 'v1', guild };
    const textChannel = { send: async () => ({ edit: async () => {}, delete: async () => {} }) };

    player.play(voiceChannel, 'test', {
        nodeOptions: { metadata: { channel: textChannel } }
    }).catch(() => {});

    await new Promise(resolve => setTimeout(resolve, 100));
    const queue = player.nodes.get('g1');
    assert.ok(queue, 'kuyruk oluşmadı');
    assert.ok(events.includes('audioTrackAdd'), 'audioTrackAdd gelmedi');
    assert.ok(events.includes('playerStart'), 'playerStart gelmedi');
    assert.strictEqual(queue.isPlaying(), true);
    assert.strictEqual(queue.node.isPaused(), false);
    assert.strictEqual(queue.node.volume, 50);
    queue.node.setPaused(true);
    assert.strictEqual(queue.node.isPaused(), true);
    queue.node.setVolume(75);
    assert.strictEqual(queue.node.volume, 75);

    // Regresyon: ikinci play farklı kanaldan gelirse tüm paneller yeni kanala gitmeli.
    const otherChannel = { send: async () => ({ edit: async () => {}, delete: async () => {} }) };
    await player.play(voiceChannel, 'test2', {
        nodeOptions: { metadata: { channel: otherChannel, requestedBy: { id: 'u2' } } }
    });
    assert.strictEqual(queue.metadata.channel, otherChannel, 'ikinci play komut kanalını güncellemedi');
    assert.strictEqual(queue.metadata.panelMessage, null, 'eski kanalın panel mesajı temizlenmedi');
    console.log('[OK] Play kanalı: ikinci komut yeni kanalı kullanıyor, eski panel bırakıldı');
    console.log('[OK] Kuyruk/komut arayüzü: play -> playerStart, node.* kontrolleri');
}

(async () => {
    await testVoice();
    await testPlayer();
    console.log('Self-test tamamlandı (Micup bağlantısı kullanılmadı).');
})().catch(error => {
    console.error('[SELFTEST FAIL]', error);
    process.exit(1);
});
