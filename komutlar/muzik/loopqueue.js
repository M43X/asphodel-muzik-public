/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const { QueueRepeatMode } = require('../../micup/constants');
const ui = require('../../structures/ui');

module.exports = {
    config: {
        name: 'loopqueue',
        aliases: ['lq', 'loopall', 'kuyrukdongu'],
        description: 'Kuyruk döngüsünü açar/kapatır.',
        kategori: 'muzik'
    },
    run: async (client, message) => {
        const msg = await message.channel.send({ embeds: [ui.statusEmbed({ type: 'info', title: 'İşleniyor', description: 'Kuyruk döngüsü güncelleniyor…' })] }).catch(() => null);
        const queue = client.player.nodes.get(message.guild.id);
        if (!queue || !queue.currentTrack) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Çalan parça yok', description: 'Döngü ayarlamak için önce bir parça çalmalı.' })] }).catch(() => {});
        }
        const { channel } = message.member.voice || {};
        if (!channel || channel.id !== message.guild.members.me.voice.channelId) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Aynı kanalda olmalısın', description: 'Bu komutu kullanmak için benimle aynı ses kanalında olmalısın.' })] }).catch(() => {});
        }

        const isQueue = queue.repeatMode === QueueRepeatMode.QUEUE;
        const next = isQueue ? QueueRepeatMode.OFF : QueueRepeatMode.QUEUE;
        queue.setRepeatMode(next);
        const on = next === QueueRepeatMode.QUEUE;
        return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'success', title: on ? 'Kuyruk döngüsü açık' : 'Kuyruk döngüsü kapalı', description: on ? '🔁 Kuyruk başa sararak tekrar edecek.' : '➡️ Kuyruk döngüsü kapatıldı.' })] }).catch(() => {});
    }
};
