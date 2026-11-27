/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const { QueueRepeatMode } = require('../../micup/constants');
const ui = require('../../structures/ui');

module.exports = {
    config: {
        name: 'autoplay',
        aliases: ['ap', 'otomatikoynat', 'oto-oynat', 'otomatik-oynat'],
        description: 'Otomatik oynatma modunu açar/kapatır.',
        kategori: 'muzik'
    },
    run: async (client, message) => {
        const msg = await message.channel.send({ embeds: [ui.statusEmbed({ type: 'info', title: 'İşleniyor', description: 'Otomatik oynatma modu güncelleniyor…' })] }).catch(() => null);
        const queue = client.player.nodes.get(message.guild.id);
        if (!queue || !queue.currentTrack) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Çalan parça yok', description: 'Bu modu ayarlamak için önce bir parça çalmalı.' })] }).catch(() => {});
        }
        const { channel } = message.member.voice || {};
        if (!channel || channel.id !== message.guild.members.me.voice.channelId) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Aynı kanalda olmalısın', description: 'Bu komutu kullanmak için benimle aynı ses kanalında olmalısın.' })] }).catch(() => {});
        }

        const isAuto = queue.repeatMode === QueueRepeatMode.AUTOPLAY;
        const next = isAuto ? QueueRepeatMode.OFF : QueueRepeatMode.AUTOPLAY;
        queue.setRepeatMode(next);
        const on = next === QueueRepeatMode.AUTOPLAY;
        return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'success', title: on ? 'Otomatik oynatma açık' : 'Otomatik oynatma kapalı', description: on ? '♾️ Kuyruk bitince benzer parçalar otomatik eklenecek.' : '➡️ Otomatik oynatma kapatıldı.' })] }).catch(() => {});
    }
};
