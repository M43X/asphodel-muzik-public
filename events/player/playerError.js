/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const ui = require('../../structures/ui');

module.exports = async (client, queue, error, track) => {
    console.error('[playerError]', track?.title || track?.url, error);
    try {
        const channel = queue.metadata?.channel || queue.metadata;
        if (!channel || typeof channel.send !== 'function') return;

        const msg = ui.truncate(String(error?.message || error || 'Bilinmeyen hata'), 300);
        const embed = ui.statusEmbed({
            type: 'error',
            title: 'Çalma hatası',
            description: track
                ? `**${ui.trackTitle(track)}** oynatılırken bir sorun oluştu.`
                : 'Oynatma sırasında bir sorun oluştu.'
        }).addFields({ name: 'Ayrıntı', value: `\`${msg}\``, inline: false });

        await channel.send({ embeds: [embed] }).catch(() => {});
    } catch {}
};
