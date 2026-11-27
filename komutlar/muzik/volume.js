/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const ui = require('../../structures/ui');

module.exports = {
    config: {
        name: 'volume',
        aliases: ['vol', 'v', 'ses'],
        description: 'Oynatma ses seviyesini ayarlar (0-150).',
        kategori: 'muzik'
    },
    run: async (client, message, args) => {
        const msg = await message.channel.send({ embeds: [ui.statusEmbed({ type: 'info', title: 'İşleniyor', description: 'Ses seviyesi güncelleniyor…' })] }).catch(() => null);
        const queue = client.player.nodes.get(message.guild.id);
        if (!queue || !queue.currentTrack) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Çalan parça yok', description: 'Ses seviyesini ayarlamak için aktif bir oynatma olmalı.' })] }).catch(() => {});
        }
        const { channel } = message.member.voice || {};
        if (!channel || channel.id !== message.guild.members.me.voice.channelId) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Aynı kanalda olmalısın', description: 'Bu komutu kullanmak için benimle aynı ses kanalında olmalısın.' })] }).catch(() => {});
        }

        if (args[0] == null || args[0] === '') {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'info', title: 'Mevcut ses seviyesi', description: `🔊 Şu anki ses: **%${queue.node.volume}**\n\nKullanım: \`${client.prefix}volume <0-150>\`` })] }).catch(() => {});
        }

        const volume = parseInt(args[0], 10);
        if (isNaN(volume)) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Geçersiz değer', description: 'Lütfen 0 ile 150 arasında bir sayı gir.' })] }).catch(() => {});
        }
        if (volume < 0 || volume > 150) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Aralık dışı', description: 'Ses seviyesi **0-150** arasında olmalı.' })] }).catch(() => {});
        }

        const ok = queue.node.setVolume(volume);
        if (!ok) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'error', title: 'Ayarlanamadı', description: 'Ses seviyesi şu anda değiştirilemedi.' })] }).catch(() => {});
        }

        const icon = volume === 0 ? '🔇' : volume < 50 ? '🔈' : volume < 100 ? '🔉' : '🔊';
        return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'success', title: 'Ses seviyesi güncellendi', description: `${icon} Ses seviyesi **%${volume}** olarak ayarlandı.` })] }).catch(() => {});
    }
};
