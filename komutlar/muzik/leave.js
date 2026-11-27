/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const ui = require('../../structures/ui');
const { sendVoicePlacement } = require('../../micup/voice-session');

module.exports = {
    config: {
        name: 'leave',
        aliases: ['lev', 'stop', 'dc', 'ayrıl'],
        description: 'Oynatmayı durdurur ve ses kanalından ayrılır.',
        kategori: 'muzik'
    },
    run: async (client, message) => {
        const msg = await message.channel.send({ embeds: [ui.statusEmbed({ type: 'info', title: 'İşleniyor', description: 'Ses kanalından ayrılıyorum…' })] }).catch(() => null);
        const queue = client.player.nodes.get(message.guild.id);
        const clientVoice = message.guild.members.me.voice.channel;
        const memberVoice = message.member.voice.channel;

        if (!clientVoice) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'info', title: 'Zaten bağlı değilim', description: 'Şu anda herhangi bir ses kanalında değilim.' })] }).catch(() => {});
        }
        if (!memberVoice || clientVoice.id !== memberVoice.id) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Aynı kanalda olmalısın', description: 'Bu komutu kullanmak için benimle aynı ses kanalında olmalısın.' })] }).catch(() => {});
        }

        try {
            const name = clientVoice.name;
            if (queue) {
                await queue.delete();
            } else {
                // discord.js'in voice.disconnect()ü Micup'ta çalışmaz; doğrudan op 4 gönder.
                sendVoicePlacement(client, message.guild, null, {
                    connectionId: client.micupVoiceConnections.get(message.guild.id)
                });
            }
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'success', title: 'Ayrıldım', description: `👋 **${name}** kanalından ayrıldım ve oynatma temizlendi.` })] }).catch(() => {});
        } catch (e) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'error', title: 'Ayrılamadım', description: `\`${ui.truncate(String(e?.message || e), 250)}\`` })] }).catch(() => {});
        }
    }
};
