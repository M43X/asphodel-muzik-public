/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const { QueueRepeatMode } = require('../../micup/constants');
const ui = require('../../structures/ui');

module.exports = {
    config: {
        name: 'skip',
        aliases: ['s', 'geç'],
        description: 'Çalan parçayı atlar.',
        kategori: 'muzik'
    },
    run: async (client, message) => {
        const msg = await message.channel.send({ embeds: [ui.statusEmbed({ type: 'info', title: 'İşleniyor', description: 'Parça atlanıyor…' })] }).catch(() => null);
        const queue = client.player.nodes.get(message.guild.id);
        if (!queue || !queue.currentTrack) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Çalan parça yok', description: 'Şu anda atlanacak bir parça yok.' })] }).catch(() => {});
        }
        const { channel } = message.member.voice || {};
        if (!channel || channel.id !== message.guild.members.me.voice.channelId) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Aynı kanalda olmalısın', description: 'Bu komutu kullanmak için benimle aynı ses kanalında olmalısın.' })] }).catch(() => {});
        }

        const canSkip = queue.tracks.size > 0 || (queue.repeatMode ?? QueueRepeatMode.OFF) !== QueueRepeatMode.OFF;
        if (!canSkip) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Atlanamıyor', description: 'Kuyrukta başka parça yok ve döngü kapalı.' })] }).catch(() => {});
        }

        try {
            const title = ui.trackTitle(queue.currentTrack);
            queue.node.skip();
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'success', title: 'Parça atlandı', description: `⏭️ **${title}** atlandı.` })] }).catch(() => {});
        } catch (e) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'error', title: 'Atlanamadı', description: `\`${ui.truncate(String(e?.message || e), 250)}\`` })] }).catch(() => {});
        }
    }
};
