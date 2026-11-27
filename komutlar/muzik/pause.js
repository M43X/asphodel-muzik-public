/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const ui = require('../../structures/ui');

module.exports = {
    config: {
        name: 'pause',
        aliases: ['pa', 'duraklat'],
        description: 'Çalan parçayı duraklatır.',
        kategori: 'muzik'
    },
    run: async (client, message) => {
        const msg = await message.channel.send({ embeds: [ui.statusEmbed({ type: 'info', title: 'İşleniyor', description: 'Parça duraklatılıyor…' })] }).catch(() => null);
        const queue = client.player.nodes.get(message.guild.id);
        if (!queue || !queue.currentTrack) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Çalan parça yok', description: 'Şu anda duraklatılacak bir parça yok.' })] }).catch(() => {});
        }
        const { channel } = message.member.voice || {};
        if (!channel || channel.id !== message.guild.members.me.voice.channelId) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Aynı kanalda olmalısın', description: 'Bu komutu kullanmak için benimle aynı ses kanalında olmalısın.' })] }).catch(() => {});
        }

        if (queue.node.isPaused()) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'info', title: 'Zaten duraklatılmış', description: `**${ui.trackTitle(queue.currentTrack)}** zaten duraklatılmış durumda.` })] }).catch(() => {});
        }

        queue.node.setPaused(true);
        return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'success', title: 'Duraklatıldı', description: `⏸️ **${ui.trackTitle(queue.currentTrack)}** duraklatıldı.` })] }).catch(() => {});
    }
};
