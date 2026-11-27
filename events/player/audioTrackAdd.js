/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const ui = require('../../structures/ui');

module.exports = async (client, queue, track) => {
    try {
        const channel = queue.metadata?.channel || queue.metadata;
        if (!channel || typeof channel.send !== 'function') return;

        const position = ui.queueSize(queue);
        const embed = ui.statusEmbed({
            type: 'music',
            title: 'Kuyruğa eklendi',
            description: `**[${ui.trackTitle(track)}](${track?.url || '#'})**`
        }).addFields(
            { name: '⏱️ Süre', value: `\`${track?.duration || '?:??'}\``, inline: true },
            { name: '👤 İsteyen', value: `${ui.requesterOf(track, queue)}`, inline: true },
            { name: '📍 Sıra', value: `\`${Math.max(1, position)}\``, inline: true }
        );

        if (track?.thumbnail) embed.setThumbnail(track.thumbnail);
        await channel.send({ embeds: [embed] }).catch(() => {});
    } catch (e) {
        console.error('[audioTrackAdd]', e);
    }
};
