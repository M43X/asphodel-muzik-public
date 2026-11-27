/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const ui = require('../../structures/ui');

module.exports = {
    config: {
        name: 'shuffle',
        aliases: ['mix', 'karıştır'],
        description: 'Bekleyen kuyruğu karıştırır.',
        kategori: 'muzik'
    },
    run: async (client, message) => {
        const msg = await message.channel.send({ embeds: [ui.statusEmbed({ type: 'info', title: 'İşleniyor', description: 'Kuyruk karıştırılıyor…' })] }).catch(() => null);
        const queue = client.player.nodes.get(message.guild.id);
        if (!queue || !queue.currentTrack) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Çalan parça yok', description: 'Karıştırılacak bir kuyruk yok.' })] }).catch(() => {});
        }
        const { channel } = message.member.voice || {};
        if (!channel || channel.id !== message.guild.members.me.voice.channelId) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Aynı kanalda olmalısın', description: 'Bu komutu kullanmak için benimle aynı ses kanalında olmalısın.' })] }).catch(() => {});
        }

        if ((queue.tracks?.size || 0) < 2) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Yetersiz parça', description: 'Karıştırmak için kuyrukta en az 2 parça olmalı.' })] }).catch(() => {});
        }

        try {
            if (typeof queue.tracks.shuffle === 'function') queue.tracks.shuffle();
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'success', title: 'Kuyruk karıştırıldı', description: `🔀 **${queue.tracks.size}** parça rastgele sıralandı.` })] }).catch(() => {});
        } catch (e) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'error', title: 'Karıştırılamadı', description: `\`${ui.truncate(String(e?.message || e), 250)}\`` })] }).catch(() => {});
        }
    }
};
