/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const { PermissionsBitField } = require('discord.js');
const { promisify } = require('util');
const { execFile } = require('child_process');
const ui = require('../../structures/ui');
const { resolveYtdlpPath } = require('../../micup/binaries');

const execFileAsync = promisify(execFile);

function looksLikeUrl(str) {
    return /^https?:\/\//i.test(str) || /^(spotify|soundcloud):/i.test(str);
}

async function resolveWithYtDlp(client, query) {
    const bin = client?.ytdlpPath || resolveYtdlpPath();
    const searchQuery = looksLikeUrl(query) ? query : `ytsearch1:${query}`;
    const { stdout } = await execFileAsync(bin, [
        '--print', 'webpage_url',
        '--skip-download',
        '--flat-playlist',
        '--no-warnings',
        searchQuery
    ], { timeout: 20000, maxBuffer: 1024 * 1024 });
    const url = String(stdout || '').trim().split('\n').find(line => /^https?:\/\//i.test(line.trim()));
    return url ? url.trim() : null;
}

module.exports = {
    config: {
        name: 'play',
        aliases: ['pplay', 'p', 'çal', 'oynat'],
        description: 'Bir şarkıyı veya oynatma listesini çalar/kuyruğa ekler.',
        kategori: 'muzik'
    },
    run: async (client, message, args) => {
        const { channel } = message.member.voice || {};
        if (!channel) {
            return message.channel.send({ embeds: [ui.statusEmbed({ type: 'warning', title: 'Ses kanalı gerekli', description: 'Müzik çalmak için önce bir ses kanalına katılmalısın.' })] }).catch(() => {});
        }

        const perms = message.guild.members.me.permissionsIn(channel);
        if (!perms.has(PermissionsBitField.Flags.Connect)) {
            return message.channel.send({ embeds: [ui.statusEmbed({ type: 'error', title: 'Bağlanma izni yok', description: `\`${channel.name}\` kanalına bağlanma iznim yok.` })] }).catch(() => {});
        }
        if (!perms.has(PermissionsBitField.Flags.Speak)) {
            return message.channel.send({ embeds: [ui.statusEmbed({ type: 'error', title: 'Konuşma izni yok', description: `\`${channel.name}\` kanalında konuşma iznim yok.` })] }).catch(() => {});
        }

        const query = args.join(' ').trim();
        if (!query) {
            return message.channel.send({ embeds: [ui.statusEmbed({ type: 'info', title: 'Kullanım', description: `Bir şarkı adı veya bağlantı gir.\n\nÖrnek: \`${client.prefix}play Believer\`` })] }).catch(() => {});
        }

        const feedback = await message.channel.send({ embeds: [ui.statusEmbed({ type: 'music', title: 'Aranıyor', description: `🔎 **${ui.truncate(query, 120)}** aranıyor…` })] }).catch(() => null);

        // Yeni parça hemen başlayacaksa "Aranıyor" mesajını player paneline
        // dönüştürüyoruz; böylece kullanıcı ilk ses karesini beklemeden
        // kontrol butonlarını görüyor.
        const willStartNow = !client.player.nodes.get(message.guild.id)?.currentTrack;
        const nodeOptions = {
            metadata: {
                channel: message.channel,
                requestedBy: message.author,
                ...(willStartNow && feedback ? { panelMessage: feedback } : {})
            },
            leaveOnEmpty: true,
            leaveOnEmptyCooldown: 60000,
            leaveOnEnd: true,
            leaveOnEndCooldown: 60000,
            leaveOnStop: true,
            selfDeaf: true,
            volume: 50
        };

        const tryPlay = async (q) => client.player.play(channel, q, { requestedBy: message.author, nodeOptions });

        const showPreparing = async () => {
            const q = client.player.nodes.get(message.guild.id);
            if (!willStartNow || !feedback || q?.metadata?.panelMessage !== feedback) {
                await feedback?.delete().catch(() => {});
                return;
            }
            // playerStart arada tetiklendiyse paneli bozan "Hazırlanıyor"
            // görünümüyle üzerine yazmayalım.
            if (q?.metadata?.panelStarted) return;
            await feedback.edit({
                embeds: [ui.statusEmbed({
                    type: 'music',
                    title: 'Hazırlanıyor',
                    description: `🎵 **[${ui.trackTitle(q.currentTrack)}](${q.currentTrack?.url || '#'})** ses hattına alınıyor…`
                })],
                components: ui.playerButtons(q)
            }).catch(() => {});
        };

        try {
            await message.channel.sendTyping().catch(() => {});
            await tryPlay(query);
            await showPreparing();
            return;
        } catch (error) {
            const firstMsg = String(error?.message || error);
            const canFallback = !looksLikeUrl(query) && /No results|Extractor|Could not extract|not found|ERR_NO_RESULT/i.test(firstMsg);

            if (canFallback) {
                try {
                    const resolved = await resolveWithYtDlp(client, query);
                    if (resolved) {
                        await feedback?.edit({ embeds: [ui.statusEmbed({ type: 'music', title: 'Kaynak bulundu', description: `🔎 Sonuç bulundu, oynatma hazırlanıyor…\n${resolved}` })] }).catch(() => {});
                        await tryPlay(resolved);
                        await showPreparing();
                        return;
                    }
                } catch (fallbackErr) {
                    console.error('[PLAY YTDLP FALLBACK ERROR]', fallbackErr);
                }
            }

            console.error('[PLAY COMMAND ERROR]', error);
            const msg = ui.truncate(firstMsg, 500);
            let hint = 'Doğrudan bir YouTube/Spotify/SoundCloud bağlantısı ile tekrar dene.';
            if (/No results|Extractors|Could not extract|not found|ERR_NO_RESULT/i.test(msg)) {
                hint = 'Sonuç bulunamadı veya kaynak çözümlenemedi. Farklı bir arama terimi ya da doğrudan bağlantı dene.';
            } else if (/Sign in|age|copyright|private|unavailable/i.test(msg)) {
                hint = 'Bu içerik kısıtlı veya kullanılamıyor olabilir. Farklı bir kaynak/bağlantı dene.';
            }
            const embed = ui.statusEmbed({
                type: 'error',
                title: 'Parça çalınamadı',
                description: 'İstediğin parçayı başlatırken bir sorun oluştu.'
            }).addFields(
                { name: 'Ayrıntı', value: `\`${msg}\``, inline: false },
                { name: 'İpucu', value: hint, inline: false }
            );
            if (feedback) return feedback.edit({ embeds: [embed] }).catch(() => {});
            return message.channel.send({ embeds: [embed] }).catch(() => {});
        }
    }
};
