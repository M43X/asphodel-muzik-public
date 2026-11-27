/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const fs = require('fs');
const { Client, Collection, GatewayIntentBits } = require('discord.js');
const { MicupPlayer } = require('./micup/player');
const { resolveFfmpegPath, resolveYtdlpPath } = require('./micup/binaries');

class MainClient extends Client {
    constructor() {
        super({
            // discord.js gateway adresini Micup'ın GET /gateway/bot yanıtından alır.
            // ShardingManager kullanıyor olsaydık totalShards'ı elle vermemiz gerekirdi;
            // doğrudan Client'da "auto" güvenli.
            shards: 'auto',
            intents: [
                GatewayIntentBits.Guilds,
                GatewayIntentBits.GuildMessages,
                GatewayIntentBits.GuildVoiceStates,
                GatewayIntentBits.MessageContent
            ],
            rest: {
                api: 'https://micup.gg/api',
                cdn: 'https://media.micup.gg',
                mediaProxy: 'https://media.micup.gg'
            },
            allowedMentions: {
                parse: ['roles', 'users', 'everyone'],
                repliedUser: false
            }
        });

        process.on('unhandledRejection', error => console.error('[UNHANDLED]', error));
        process.on('uncaughtException', error => {
            console.error('[UNCAUGHT]', error);
            // Bozuk durumda çöküp PM2 tarafından yeniden başlatılması daha güvenli.
            process.exit(1);
        });

        this.config = require('./settings/ayarlar.js');
        this.prefix = this.config.PREFIX;
        this.sahip = this.config.SAHİP;
        this.token = this.config.TOKEN;

        // Ses hattı artık discord-voip değil: ffmpeg -> PCM -> LiveKit.
        this.ffmpegPath = resolveFfmpegPath();
        this.ytdlpPath = resolveYtdlpPath();
        for (const [label, bin] of [['ffmpeg', this.ffmpegPath], ['yt-dlp', this.ytdlpPath]]) {
            if (bin !== label && !fs.existsSync(bin)) {
                console.error(`[ARAC UYARI] ${label} bulunamadi: ${bin}`);
            }
        }
        if (this.ffmpegPath && this.ffmpegPath !== 'ffmpeg') {
            process.env.FFMPEG_PATH = this.ffmpegPath;
        }

        this.player = new MicupPlayer(this);

        // Micup, ses bağlantısını connection_id ile tanır. discord.js VoiceState
        // bu alanı taşımadığı için botun kendi bağlantı kimliğini burada saklıyoruz.
        this.micupVoiceConnections = new Map();
        this.on('raw', packet => {
            if (packet?.t !== 'VOICE_STATE_UPDATE') return;
            const data = packet.d || {};
            if (!data.guild_id || !data.user_id || data.user_id !== this.user?.id) return;
            if (data.channel_id) this.micupVoiceConnections.set(data.guild_id, data.connection_id || null);
            else this.micupVoiceConnections.delete(data.guild_id);
        });

        ['aliases', 'commands'].forEach(key => this[key] = new Collection());
        ['loadCommands', 'loadEvents', 'loadPlayer'].forEach(name => require(`./handlers/${name}`)(this));
    }

    async connect() {
        if (!this.token) {
            throw new Error('Micup bot tokenı bulunamadı. .env içine TOKEN=... (veya MICUP_TOKEN=...) ekle.');
        }
        return super.login(this.token);
    }
}

module.exports = MainClient;
