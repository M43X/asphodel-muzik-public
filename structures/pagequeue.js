/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');
const ui = require('./ui');

module.exports = async (client, message, pages, timeout = 60000, queueLength = 0, queueDuration = '') => {
    if (!message?.channel) throw new Error('Kanala erişilemiyor.');
    if (!Array.isArray(pages) || pages.length === 0) throw new Error('Sayfalara erişilemiyor.');

    const makeRow = (disabled = false) => new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('q_prev').setEmoji('⬅️').setLabel('Önceki').setStyle(ButtonStyle.Secondary).setDisabled(disabled),
        new ButtonBuilder().setCustomId('q_next').setEmoji('➡️').setLabel('Sonraki').setStyle(ButtonStyle.Secondary).setDisabled(disabled),
        new ButtonBuilder().setCustomId('q_close').setEmoji('🗑️').setLabel('Kapat').setStyle(ButtonStyle.Danger).setDisabled(disabled)
    );

    const decorate = (embed, index) => {
        const e = EmbedBuilder.from(embed);
        const parts = [`Sayfa ${index + 1}/${pages.length}`, `${queueLength} parça`];
        if (queueDuration) parts.push(queueDuration);
        return ui.footer(e, parts.join(' • '));
    };

    let page = 0;
    const curPage = await message.channel.send({
        embeds: [decorate(pages[page], page)],
        components: pages.length > 1 ? [makeRow(false)] : [makeRow(true)],
        allowedMentions: { repliedUser: false }
    }).catch(() => null);
    if (!curPage) return null;

    if (pages.length <= 1) {
        // auto-disable after timeout for single page
        setTimeout(() => {
            curPage.edit({ components: [makeRow(true)] }).catch(() => {});
        }, Math.min(timeout, 15000));
        return curPage;
    }

    const collector = curPage.createMessageComponentCollector({
        filter: (interaction) => interaction.user.id === message.author.id,
        time: timeout
    });

    collector.on('collect', async (interaction) => {
        try {
            if (interaction.customId === 'q_close') {
                await interaction.deferUpdate().catch(() => {});
                collector.stop('closed');
                return;
            }
            if (interaction.customId === 'q_prev') {
                page = page > 0 ? page - 1 : pages.length - 1;
            } else if (interaction.customId === 'q_next') {
                page = page + 1 < pages.length ? page + 1 : 0;
            }
            await interaction.update({
                embeds: [decorate(pages[page], page)],
                components: [makeRow(false)]
            }).catch(() => {});
        } catch {}
    });

    collector.on('end', () => {
        curPage.edit({
            embeds: [decorate(pages[page], page)],
            components: [makeRow(true)]
        }).catch(() => {});
    });

    return curPage;
};