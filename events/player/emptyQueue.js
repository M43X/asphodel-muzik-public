/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const ui = require('../../structures/ui');

module.exports = async (client, queue) => {
    console.log('[emptyQueue]', queue?.guild?.id || queue?.id);
    try {
        const channel = queue.metadata?.channel || queue.metadata;
        if (!channel || typeof channel.send !== 'function') return;

        const embed = ui.statusEmbed({
            type: 'info',
            title: 'Kuyruk tamamlandı',
            description: 'Tüm parçalar çalındı. Yeni bir şarkı eklemek için `!play <şarkı adı veya URL>` kullanabilirsin.'
        });
        await channel.send({ embeds: [embed] }).catch(() => {});
    } catch (e) {
        console.error('[emptyQueue]', e);
    }
};
