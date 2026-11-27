/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const ui = require('../../structures/ui');

module.exports = async (client, queue, error) => {
    console.error('[player queue error]', error);
    try {
        const channel = queue.metadata?.channel || queue.metadata;
        if (!channel || typeof channel.send !== 'function') return;

        const msg = ui.truncate(String(error?.message || error || 'Bilinmeyen hata'), 300);
        const embed = ui.statusEmbed({
            type: 'error',
            title: 'Oynatıcı hatası',
            description: 'Oynatıcıda beklenmeyen bir hata oluştu.'
        }).addFields({ name: 'Ayrıntı', value: `\`${msg}\``, inline: false });

        await channel.send({ embeds: [embed] }).catch(() => {});
    } catch {}
};
