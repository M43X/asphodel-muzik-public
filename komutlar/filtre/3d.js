/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const delay = require('delay');
const ui = require('../../structures/ui');

module.exports = {
    config: {
        name: '3d',
        description: '3D / 8D ses filtresini açar/kapatır.',
        kategori: 'filtre',
        aliases: ['8d']
    },
    run: async (client, message) => {
        const msg = await message.channel.send({ embeds: [ui.statusEmbed({ type: 'info', title: 'İşleniyor', description: '3D filtresi güncelleniyor…' })] }).catch(() => null);
        const queue = client.player.nodes.get(message.guild.id);
        if (!queue || !queue.currentTrack) return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Çalan parça yok', description: 'Filtre uygulamak için önce bir parça çalmalı.' })] }).catch(() => {});
        const { channel } = message.member.voice || {};
        if (!channel || channel.id !== message.guild.members.me.voice.channelId) return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Aynı kanalda olmalısın', description: 'Bu komutu kullanmak için benimle aynı ses kanalında olmalısın.' })] }).catch(() => {});
        try {
            await queue.filters.ffmpeg.toggle(['8D']);
            const enabled = queue.filters.ffmpeg.getFiltersEnabled?.() || [];
            const on = enabled.includes('8D');
            await delay(700);
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'success', title: on ? '3D/8D açık' : '3D/8D kapalı', description: on ? '🎧 3D/8D filtresi etkinleştirildi.' : '🎧 3D/8D filtresi kapatıldı.' })] }).catch(() => {});
        } catch (e) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'error', title: 'Filtre uygulanamadı', description: `\`${ui.truncate(String(e?.message || e), 250)}\`` })] }).catch(() => {});
        }
    }
};
