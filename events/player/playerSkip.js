/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const ui = require('../../structures/ui');

module.exports = async (client, queue, track, reason, description) => {
    console.log('[playerSkip]', {
        track: track?.title || track?.url,
        reason,
        description
    });
    try {
        // Reduce noise: don't report normal track end transitions.
        if (!reason) return;
        const r = String(reason).toLowerCase();
        if (r === 'finished' || r === 'end') return;

        const channel = queue.metadata?.channel || queue.metadata;
        if (!channel || typeof channel.send !== 'function') return;

        const detail = description ? ui.truncate(String(description), 200) : ui.truncate(String(reason), 120);
        const embed = ui.statusEmbed({
            type: 'warning',
            title: 'Parça atlandı',
            description: `**${ui.trackTitle(track)}** atlandı.`
        }).addFields({ name: 'Neden', value: `\`${detail}\``, inline: false });

        await channel.send({ embeds: [embed] }).catch(() => {});
    } catch {}
};
