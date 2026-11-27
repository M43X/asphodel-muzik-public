/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const delay = require('delay');
const ui = require('../../structures/ui');

module.exports = {
    config: {
        name: 'speed-up',
        description: 'Speed up/Nightcore filtresini açar/kapatır.',
        kategori: 'filtre',
        aliases: ['speedup', 'nc', 'nightcore']
    },
    run: async (client, message) => {
        const msg = await message.channel.send({ embeds: [ui.statusEmbed({ type: 'info', title: 'İşleniyor', description: 'Speed up filtresi güncelleniyor…' })] }).catch(() => null);
        const queue = client.player.nodes.get(message.guild.id);
        if (!queue || !queue.currentTrack) return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Çalan parça yok', description: 'Filtre uygulamak için önce bir parça çalmalı.' })] }).catch(() => {});
        const { channel } = message.member.voice || {};
        if (!channel || channel.id !== message.guild.members.me.voice.channelId) return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Aynı kanalda olmalısın', description: 'Bu komutu kullanmak için benimle aynı ses kanalında olmalısın.' })] }).catch(() => {});
        try {
            await queue.filters.ffmpeg.toggle(['nightcore']);
            const enabled = queue.filters.ffmpeg.getFiltersEnabled?.() || [];
            const on = enabled.includes('nightcore');
            await delay(700);
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'success', title: on ? 'Speed up açık' : 'Speed up kapalı', description: on ? '⚡ Nightcore/Speed up filtresi etkinleştirildi.' : '⚡ Nightcore/Speed up filtresi kapatıldı.' })] }).catch(() => {});
        } catch (e) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'error', title: 'Filtre uygulanamadı', description: `\`${ui.truncate(String(e?.message || e), 250)}\`` })] }).catch(() => {});
        }
    }
};
