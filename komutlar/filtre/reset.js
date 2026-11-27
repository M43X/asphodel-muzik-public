/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const delay = require('delay');
const ui = require('../../structures/ui');

module.exports = {
    config: {
        name: 'reset',
        description: 'Tüm ses filtrelerini sıfırlar ve sesi varsayılana çeker.',
        kategori: 'filtre',
        aliases: ['filtrereset', 'sifirla']
    },
    run: async (client, message) => {
        const msg = await message.channel.send({ embeds: [ui.statusEmbed({ type: 'info', title: 'İşleniyor', description: 'Filtreler sıfırlanıyor…' })] }).catch(() => null);
        const queue = client.player.nodes.get(message.guild.id);
        if (!queue || !queue.currentTrack) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Çalan parça yok', description: 'Sıfırlamak için önce bir parça çalmalı.' })] }).catch(() => {});
        }
        const { channel } = message.member.voice || {};
        if (!channel || channel.id !== message.guild.members.me.voice.channelId) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Aynı kanalda olmalısın', description: 'Bu komutu kullanmak için benimle aynı ses kanalında olmalısın.' })] }).catch(() => {});
        }

        try {
            await queue.filters.ffmpeg.setFilters(false);
            queue.node.setVolume(50);
            await delay(600);
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'success', title: 'Sıfırlandı', description: '✅ Tüm filtreler kapatıldı ve ses seviyesi **%50** olarak ayarlandı.' })] }).catch(() => {});
        } catch (e) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'error', title: 'Sıfırlanamadı', description: `\`${ui.truncate(String(e?.message || e), 250)}\`` })] }).catch(() => {});
        }
    }
};
