/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const delay = require('delay');
const ui = require('../../structures/ui');

const MAP = {
    '3d': '8D',
    'bassboost': 'bassboost',
    'echo': 'haas',
    'speedup': 'nightcore',
    'nightcore': 'nightcore',
    'slowed': 'vaporwave',
    'vaporwave': 'vaporwave',
    'reverse': 'reverse',
    'surround': 'surrounding',
    'surrounding': 'surrounding',
    '8d': '8D',
    'karaoke': 'karaoke',
    'tremolo': 'tremolo',
    'vibrato': 'vibrato',
    'flanger': 'flanger',
    'gate': 'gate',
    'haas': 'haas',
    'earrape': 'earrape',
    'lofi': 'lofi'
};

module.exports = {
    config: {
        name: 'filtre',
        description: 'Bir ses filtresini açar/kapatır veya mevcut filtreleri gösterir.',
        kategori: 'filtre',
        aliases: ['filter', 'fx']
    },
    run: async (client, message, args) => {
        const msg = await message.channel.send({ embeds: [ui.statusEmbed({ type: 'info', title: 'İşleniyor', description: 'Filtre ayarı güncelleniyor…' })] }).catch(() => null);
        const queue = client.player.nodes.get(message.guild.id);
        if (!queue || !queue.currentTrack) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Çalan parça yok', description: 'Filtre uygulamak için önce bir parça çalmalı.' })] }).catch(() => {});
        }
        const { channel } = message.member.voice || {};
        if (!channel || channel.id !== message.guild.members.me.voice.channelId) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Aynı kanalda olmalısın', description: 'Bu komutu kullanmak için benimle aynı ses kanalında olmalısın.' })] }).catch(() => {});
        }

        const input = (args[0] || '').toLowerCase();
        try {
            if (!input) {
                const enabled = queue.filters.ffmpeg.getFiltersEnabled() || [];
                return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({
                    type: 'music',
                    title: 'Aktif filtreler',
                    description: enabled.length ? `\`${enabled.join(', ')}\`` : 'Şu anda aktif filtre yok.'
                }).addFields({ name: 'Kullanım', value: `\`${client.prefix}filtre <isim>\` ile aç/kapat\n\`${client.prefix}filtre off\` ile tümünü kapat`, inline: false })] }).catch(() => {});
            }

            if (['off', 'reset', 'clear', 'kapat'].includes(input)) {
                await queue.filters.ffmpeg.setFilters(false);
            } else {
                const mapped = MAP[input];
                if (!mapped) {
                    return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Filtre bulunamadı', description: `\`${input}\` geçerli bir filtre değil.\n\nÖrnekler: \`bassboost\`, \`nightcore\`, \`vaporwave\`, \`8d\`, \`karaoke\`, \`lofi\`, \`earrape\`, \`reverse\`` })] }).catch(() => {});
                }
                await queue.filters.ffmpeg.toggle([mapped]);
            }

            const enabled = queue.filters.ffmpeg.getFiltersEnabled() || [];
            await delay(800);
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'success', title: 'Filtreler güncellendi', description: enabled.length ? `🎛️ Aktif filtreler: \`${enabled.join(', ')}\`` : '🎛️ Tüm filtreler kapatıldı.' })] }).catch(() => {});
        } catch (e) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'error', title: 'Filtre uygulanamadı', description: `\`${ui.truncate(String(e?.message || e), 250)}\`` })] }).catch(() => {});
        }
    }
};
