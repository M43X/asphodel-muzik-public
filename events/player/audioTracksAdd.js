/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const ui = require('../../structures/ui');

module.exports = async (client, queue, tracks) => {
    try {
        const channel = queue.metadata?.channel || queue.metadata;
        if (!channel || typeof channel.send !== 'function') return;

        const playlist = tracks?.[0]?.playlist;
        const name = ui.truncate(playlist?.title || playlist?.name || 'Oynatma Listesi', 80);
        const url = playlist?.url || tracks?.[0]?.url || null;
        const requester = ui.requesterOf(tracks?.[0], queue);
        const sample = (tracks || []).slice(0, 3).map((t, i) => `**${i + 1}.** ${ui.trackTitle(t)}`).join('\n');

        const embed = ui.statusEmbed({
            type: 'success',
            title: 'Çalma listesi eklendi',
            description: url ? `**[${name}](${url})** kuyruğa eklendi.` : `**${name}** kuyruğa eklendi.`
        }).addFields(
            { name: '📦 Parça sayısı', value: `\`${tracks?.length || 0}\``, inline: true },
            { name: '👤 İsteyen', value: `${requester}`, inline: true }
        );

        if (sample) embed.addFields({ name: '🎵 Örnek parçalar', value: sample, inline: false });
        if (tracks?.[0]?.thumbnail) embed.setThumbnail(tracks[0].thumbnail);

        await channel.send({ embeds: [embed] }).catch(() => {});
    } catch (e) {
        console.error('[audioTracksAdd]', e);
    }
};
