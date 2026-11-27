/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const { PermissionsBitField } = require('discord.js');
const ui = require('../../structures/ui');

module.exports = {
    config: {
        name: 'join',
        aliases: ['katıl'],
        description: 'Botu bulunduğun ses kanalına bağlar.',
        kategori: 'muzik'
    },
    run: async (client, message) => {
        const msg = await message.channel.send({ embeds: [ui.statusEmbed({ type: 'info', title: 'Bağlanılıyor', description: 'Ses kanalına bağlanmaya çalışıyorum…' })] }).catch(() => null);
        const memberVoice = message.member.voice?.channel;

        if (!memberVoice) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Ses kanalı gerekli', description: 'Önce bir ses kanalına katılmalısın.' })] }).catch(() => {});
        }

        const perms = message.guild.members.me.permissionsIn(memberVoice);
        if (!perms.has(PermissionsBitField.Flags.Connect)) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'error', title: 'İzin eksik', description: `\`${memberVoice.name}\` kanalına bağlanma iznim yok.` })] }).catch(() => {});
        }
        if (!perms.has(PermissionsBitField.Flags.Speak)) {
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'error', title: 'İzin eksik', description: `\`${memberVoice.name}\` kanalında konuşma iznim yok.` })] }).catch(() => {});
        }

        const clientVoice = message.guild.members.me.voice.channel;
        if (clientVoice) {
            if (clientVoice.id !== memberVoice.id) {
                return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'warning', title: 'Farklı kanaldayım', description: `Şu anda \`${clientVoice.name}\` kanalındayım. Aynı kanala geçmek için beni oraya taşıyabilir veya önce çıkartabilirsin.` })] }).catch(() => {});
            }
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'info', title: 'Zaten bağlıyım', description: `Zaten \`${clientVoice.name}\` kanalındayım.` })] }).catch(() => {});
        }

        try {
            let queue = client.player.nodes.get(message.guild.id);
            if (!queue) {
                queue = client.player.nodes.create(message.guild, {
                    metadata: { channel: message.channel, requestedBy: message.author },
                    leaveOnEmpty: true,
                    leaveOnEmptyCooldown: 60000,
                    leaveOnEnd: true,
                    leaveOnEndCooldown: 60000,
                    leaveOnStop: true,
                    selfDeaf: true,
                    volume: 50
                });
            }
            await queue.connect(memberVoice);
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'success', title: 'Bağlandım', description: `🔊 **${memberVoice.name}** kanalına başarıyla katıldım.` })] }).catch(() => {});
        } catch (e) {
            console.error('[JOIN]', e);
            return msg?.edit({ content: ' ', embeds: [ui.statusEmbed({ type: 'error', title: 'Bağlanamadım', description: `Kanala katılırken bir sorun oluştu.\n\`${ui.truncate(String(e?.message || e), 250)}\`` })] }).catch(() => {});
        }
    }
};
