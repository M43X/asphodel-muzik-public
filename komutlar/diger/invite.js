/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const ui = require('../../structures/ui');

module.exports = {
    config: {
        name: 'invite',
        aliases: ['davet'],
        kategori: 'diger',
        description: 'Bot davet bağlantısını gönderir.'
    },
    run: async (client, message) => {
        // discord.js'in ürettiği davet bağlantısı discord.com'u gösterir; Micup'ta elle kuruyoruz.
        // 3169280 = Connect + Speak + EmbedLinks + SendMessages + ViewChannel + ReadMessageHistory
        const url = `https://micup.gg/oauth2/authorize?client_id=${client.user.id}&scope=bot&permissions=3169280`;
        const privacyUrl = 'https://github.com/M43X/asphodel-muzik-public/blob/main/PRIVACY.md';
        const embed = ui.baseEmbed(ui.BRAND.color)
            .setAuthor({ name: `${ui.BRAND.name} • Davet`, iconURL: client.user.displayAvatarURL({ dynamic: true }) })
            .setDescription('Beni sunucuna ekleyerek müzik keyfini başlatabilirsin.\n\nAşağıdaki butona tıklayarak davet edebilirsin.')
            .setThumbnail(client.user.displayAvatarURL({ dynamic: true, size: 512 }));
        ui.footer(embed);

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setLabel('Sunucuna Ekle').setEmoji('➕').setStyle(ButtonStyle.Link).setURL(url),
            new ButtonBuilder().setLabel('Gizlilik Politikası').setEmoji('🔒').setStyle(ButtonStyle.Link).setURL(privacyUrl)
        );

        return message.channel.send({ embeds: [embed], components: [row] }).catch(() => {});
    }
};
