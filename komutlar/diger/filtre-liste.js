/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const ui = require('../../structures/ui');

module.exports = {
    config: {
        name: 'filtre-liste',
        aliases: ['fl', 'filters', 'filtreler'],
        usage: '',
        kategori: 'diger',
        description: 'Kullanılabilir ses filtrelerini listeler.'
    },
    run: async (client, message) => {
        const p = client.prefix || '!';
        const embed = ui.baseEmbed(ui.BRAND.color)
            .setAuthor({ name: '🎛️ Filtre Listesi', iconURL: client.user.displayAvatarURL({ dynamic: true }) })
            .setDescription('Müzik çalarken aşağıdaki filtreleri kullanabilirsin.')
            .addFields(
                { name: 'Kısayol komutlar', value: `\`${p}3d\` • \`${p}bassboost\` • \`${p}echo\` • \`${p}speed-up\` • \`${p}slowed\` • \`${p}reverse\` • \`${p}surround\``, inline: false },
                { name: 'Genel komut', value: `\`${p}filtre <isim>\` (örn: \`${p}filtre bassboost\`, \`${p}filtre nightcore\`, \`${p}filtre 8d\`, \`${p}filtre karaoke\`, \`${p}filtre lofi\`, \`${p}filtre earrape\`)`, inline: false },
                { name: 'Sıfırlama', value: `\`${p}reset\` veya \`${p}filtre off\` ile tüm filtreleri kapatabilirsin.`, inline: false }
            );
        ui.footer(embed, 'Filtreleri aynı komutu tekrar yazarak kapatabilirsin');
        return message.channel.send({ embeds: [embed] }).catch(() => {});
    }
};
