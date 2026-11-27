/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const ui = require('../../structures/ui');

module.exports = async (client, queue) => {
    try {
        const channel = queue.metadata?.channel || queue.metadata;
        if (!channel || typeof channel.send !== 'function') return;

        const embed = ui.statusEmbed({
            type: 'warning',
            title: 'Ses kanalı boş',
            description: 'Ses kanalında kimse kalmadığı için oynatma sonlandırılıyor.'
        });
        await channel.send({ embeds: [embed] }).catch(() => {});
    } catch (e) {
        console.error('[emptyChannel]', e);
    }
};
