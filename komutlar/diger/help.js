/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const { EmbedBuilder } = require('discord.js');
const { readdirSync } = require('fs');
const path = require('path');
const ui = require('../../structures/ui');

const CATEGORY_META = {
    muzik: { label: 'Müzik', emoji: '🎵' },
    filtre: { label: 'Filtreler', emoji: '🎛️' },
    diger: { label: 'Diğer', emoji: '🧩' }
};

function prettyCat(key) {
    return CATEGORY_META[key] || { label: key.charAt(0).toUpperCase() + key.slice(1), emoji: '📁' };
}

module.exports = {
    config: {
        name: 'help',
        aliases: ['h', 'yardım', 'commands'],
        usage: '(komut)',
        kategori: 'diger',
        description: 'Tüm komutları veya belirli bir komutun bilgisini gösterir.'
    },
    run: async (client, message, args) => {
        const prefix = client.prefix || '!';

        if (!args[0]) {
            const categories = readdirSync(path.join(__dirname, '..')).filter(Boolean);
            const embed = ui.baseEmbed(ui.BRAND.color)
                .setAuthor({ name: `${ui.BRAND.name} • Yardım Merkezi`, iconURL: client.user.displayAvatarURL({ dynamic: true }) })
                .setThumbnail(client.user.displayAvatarURL({ dynamic: true, size: 1024 }))
                .setDescription(
                    [
                        `Merhaba **${message.author.username}**! İşte kullanabileceğin komutlar.`,
                        '',
                        `**Prefix:** \`${prefix}\``,
                        `**Örnek:** \`${prefix}play Believer\`  •  \`${prefix}help queue\``,
                        '',
                        'İpucu: Oynatıcı panelindeki butonlarla parçayı hızlıca kontrol edebilirsin.'
                    ].join('\n')
                );

            for (const kategori of categories) {
                const cmds = client.commands.filter(c => c.config.kategori === kategori);
                if (!cmds.size) continue;
                const meta = prettyCat(kategori);
                const list = cmds.map(c => `\`${c.config.name}\``).sort().join(' • ');
                embed.addFields({ name: `${meta.emoji} ${meta.label} (${cmds.size})`, value: list.slice(0, 1024) || '—', inline: false });
            }

            ui.footer(embed, `Toplam ${client.commands.size} komut`);
            return message.channel.send({ embeds: [embed] }).catch(() => {});
        }

        const query = args[0].toLowerCase();
        let command = client.commands.get(client.aliases.get(query) || query);
        if (!command) {
            return message.channel.send({ embeds: [ui.statusEmbed({ type: 'warning', title: 'Komut bulunamadı', description: `\`${query}\` adlı bir komut yok. Tüm liste için \`${prefix}help\` yazabilirsin.` })] }).catch(() => {});
        }

        command = command.config;
        const usage = command.usage ? `\`${prefix}${command.name} ${command.usage}\`` : `\`${prefix}${command.name}\``;
        const aliases = Array.isArray(command.aliases) && command.aliases.length ? command.aliases.map(a => `\`${a}\``).join(', ') : 'Yok';
        const meta = prettyCat(command.kategori || 'diger');

        const embed = ui.baseEmbed(ui.BRAND.color)
            .setAuthor({ name: `Komut: ${command.name}`, iconURL: client.user.displayAvatarURL({ dynamic: true }) })
            .setDescription(command.description || 'Açıklama bulunmuyor.')
            .addFields(
                { name: 'Kullanım', value: usage, inline: false },
                { name: 'Kategori', value: `${meta.emoji} ${meta.label}`, inline: true },
                { name: 'Takma adlar', value: aliases, inline: true }
            );
        ui.footer(embed, `${ui.BRAND.name}`);
        return message.channel.send({ embeds: [embed] }).catch(() => {});
    }
};