/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const ui = require('../../structures/ui');

module.exports = {
    config: {
        name: 'nowplaying',
        aliases: ['np', 'now'],
        description: 'Şu an çalan parçayı ve ilerlemeyi gösterir.',
        kategori: 'muzik'
    },
    run: async (client, message) => {
        const msg = await message.channel.send({ embeds: [ui.statusEmbed({ type: 'info', title: 'Yükleniyor', description: 'Oynatıcı durumu getiriliyor…' })] }).catch(() => null);
        const queue = client.player.nodes.get(message.guild.id);

        if (!queue || !queue.currentTrack) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Çalan parça yok', description: 'Şu anda çalan bir parça yok. `!play <şarkı>` ile müzik başlatabilirsin.' })] }).catch(() => {});
        }

        const { channel } = message.member.voice || {};
        if (!channel || channel.id !== message.guild.members.me.voice.channelId) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Aynı kanalda olmalısın', description: 'Bu komutu kullanmak için benimle aynı ses kanalında olmalısın.' })] }).catch(() => {});
        }

        const embed = ui.nowPlayingEmbed(queue, queue.currentTrack, { started: true });
        return msg?.edit({ content: ' ', embeds: [embed] }).catch(() => {});
    }
};
