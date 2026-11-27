/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const delay = require('delay');
const ui = require('../../structures/ui');

module.exports = {
    config: {
        name: 'surround',
        description: 'Surround filtresini açar/kapatır.',
        kategori: 'filtre',
        aliases: ['sr', 'surrounding']
    },
    run: async (client, message) => {
        const msg = await message.channel.send({ embeds: [ui.statusEmbed({ type: 'info', title: 'İşleniyor', description: 'Surround filtresi güncelleniyor…' })] }).catch(() => null);
        const queue = client.player.nodes.get(message.guild.id);
        if (!queue || !queue.currentTrack) return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Çalan parça yok', description: 'Filtre uygulamak için önce bir parça çalmalı.' })] }).catch(() => {});
        const { channel } = message.member.voice || {};
        if (!channel || channel.id !== message.guild.members.me.voice.channelId) return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Aynı kanalda olmalısın', description: 'Bu komutu kullanmak için benimle aynı ses kanalında olmalısın.' })] }).catch(() => {});
        try {
            await queue.filters.ffmpeg.toggle(['surrounding']);
            const enabled = queue.filters.ffmpeg.getFiltersEnabled?.() || [];
            const on = enabled.includes('surrounding');
            await delay(700);
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'success', title: on ? 'Surround açık' : 'Surround kapalı', description: on ? '🎧 Surround filtresi etkinleştirildi.' : '🎧 Surround filtresi kapatıldı.' })] }).catch(() => {});
        } catch (e) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'error', title: 'Filtre uygulanamadı', description: `\`${ui.truncate(String(e?.message || e), 250)}\`` })] }).catch(() => {});
        }
    }
};
