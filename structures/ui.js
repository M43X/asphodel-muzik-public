/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { QueueRepeatMode } = require('../micup/constants');

const BRAND = {
    name: 'ASPHODEL Müzik',
    color: 0x5865F2, // blurple / modern accent
    colors: {
        primary: 0x5865F2,
        success: 0x57F287,
        warning: 0xFEE75C,
        danger: 0xED4245,
        neutral: 0x2B2D31,
        info: 0x3498DB
    },
    icon: '🎵'
};

function safe(fn, fallback = null) {
    try { return fn(); } catch { return fallback; }
}

function truncate(str, max = 70) {
    if (!str) return 'Bilinmeyen';
    str = String(str);
    return str.length > max ? str.slice(0, max - 1) + '…' : str;
}

function trackTitle(track) {
    return truncate(track?.title || track?.cleanTitle || track?.name || 'Bilinmeyen parça', 80);
}

function trackAuthor(track) {
    return truncate(track?.author || track?.channel || track?.uploader || 'Bilinmiyor', 40);
}

function trackDuration(track, queue) {
    if (track?.duration && track.duration !== '0:00') return track.duration;
    const ts = safe(() => queue?.node?.getTimestamp?.());
    return ts?.total?.label || 'Canlı / Bilinmiyor';
}

function requesterOf(track, queue) {
    const req = track?.requestedBy || queue?.metadata?.requestedBy;
    if (!req) return 'Bilinmiyor';
    if (typeof req === 'string') return req;
    if (req.tag) return `${req}`;
    if (req.username) return `${req.username}`;
    return String(req);
}

function loopModeLabel(mode) {
    switch (mode) {
        case QueueRepeatMode.TRACK:
        case 1: return '🔂 Parça';
        case QueueRepeatMode.QUEUE:
        case 2: return '🔁 Kuyruk';
        case QueueRepeatMode.AUTOPLAY:
        case 3: return '♾️ Otomatik';
        case QueueRepeatMode.OFF:
        case 0:
        default: return 'Kapalı';
    }
}

function progressOf(queue) {
    if (!queue) return '`Bilinmiyor`';
    const bar = safe(() => queue.node?.createProgressBar?.({
        length: 14,
        timecodes: true,
        queue: false,
        indicator: '🔘',
        leftChar: '▬',
        rightChar: '▬'
    }));
    if (bar) return bar;

    const ts = safe(() => queue.node?.getTimestamp?.());
    if (ts) {
        const cur = ts.current?.label || '0:00';
        const tot = ts.total?.label || '?:??';
        const percent = Math.max(0, Math.min(1, (ts.current?.value || 0) / ((ts.total?.value || 1) || 1)));
        const len = 14;
        const pos = Math.round(percent * len);
        const line = '▬'.repeat(pos) + '🔘' + '▬'.repeat(Math.max(0, len - pos));
        return `\`${cur}\` ${line} \`${tot}\``;
    }
    return '`Bilinmiyor`';
}

function filtersOf(queue) {
    const enabled = safe(() => queue?.filters?.ffmpeg?.getFiltersEnabled?.(), []) || [];
    if (!Array.isArray(enabled) || enabled.length === 0) return 'Kapalı';
    return truncate(enabled.join(', '), 60);
}

function queueSize(queue) {
    return safe(() => queue?.tracks?.size, 0) || 0;
}

function baseEmbed(color = BRAND.color) {
    return new EmbedBuilder().setColor(color).setTimestamp();
}

function footer(embed, text) {
    return embed.setFooter({ text: `${BRAND.icon} ${BRAND.name}${text ? ` • ${text}` : ''}` });
}

function statusEmbed({ type = 'info', title, description, fields = [] } = {}) {
    const colorMap = {
        success: BRAND.colors.success,
        error: BRAND.colors.danger,
        warn: BRAND.colors.warning,
        warning: BRAND.colors.warning,
        info: BRAND.colors.primary,
        music: BRAND.color
    };
    const iconMap = {
        success: '✅',
        error: '❌',
        warn: '⚠️',
        warning: '⚠️',
        info: 'ℹ️',
        music: '🎵'
    };
    const e = baseEmbed(colorMap[type] || BRAND.color);
    if (title) e.setTitle(`${iconMap[type] || '•'} ${title}`);
    if (description) e.setDescription(description);
    if (fields.length) e.addFields(fields.slice(0, 25));
    return footer(e);
}

function nowPlayingEmbed(queue, track, { started = true } = {}) {
    const paused = safe(() => queue?.node?.isPaused?.(), false);
    const vol = safe(() => queue?.node?.volume, 100);
    const size = queueSize(queue);
    const next = safe(() => queue?.tracks?.toArray?.()?.[0]);
    const stateLine = paused ? '⏸️ Duraklatıldı' : (started ? '▶️ Şimdi Çalıyor' : '🎵 Hazırlanıyor');
    const loop = loopModeLabel(safe(() => queue?.repeatMode, 0));

    const desc = [
        `### [${trackTitle(track)}](${track?.url || 'https://micup.gg'})`,
        `**Sanatçı:** ${trackAuthor(track)}`,
        '',
        progressOf(queue)
    ].join('\n');

    const e = baseEmbed(BRAND.color)
        .setAuthor({ name: stateLine, iconURL: track?.thumbnail || undefined })
        .setDescription(desc)
        .addFields(
            { name: '⏱️ Süre', value: `\`${trackDuration(track, queue)}\``, inline: true },
            { name: '🔊 Ses', value: `\`${vol}%\``, inline: true },
            { name: '🔁 Döngü', value: `\`${loop}\``, inline: true },
            { name: '👤 İsteyen', value: `${requesterOf(track, queue)}`, inline: true },
            { name: '🎛️ Filtre', value: `\`${filtersOf(queue)}\``, inline: true },
            { name: '📜 Kuyruk', value: size > 0 ? `\`${size}\` parça bekliyor` : '`Boş`', inline: true }
        );

    if (next) {
        e.addFields({ name: '⏭️ Sıradaki', value: `[${trackTitle(next)}](${next?.url || '#'}) • \`${next?.duration || '?:??'}\``, inline: false });
    }

    if (track?.thumbnail) e.setThumbnail(track.thumbnail);
    return footer(e, paused ? 'Duraklatıldı' : 'Oynatılıyor');
}

function playerButtons(queue) {
    const paused = safe(() => queue?.node?.isPaused?.(), false);
    const repeat = safe(() => queue?.repeatMode, 0);
    const loopStyle = repeat === 0 ? ButtonStyle.Secondary : ButtonStyle.Success;
    const loopLabel = repeat === 2 ? 'Kuyruk' : repeat === 3 ? 'Oto' : 'Döngü';

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('np_prev')
            .setEmoji('⏮️')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('np_pause')
            .setEmoji(paused ? '▶️' : '⏸️')
            .setStyle(paused ? ButtonStyle.Success : ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId('np_stop')
            .setEmoji('⏹️')
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
            .setCustomId('np_skip')
            .setEmoji('⏭️')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('np_loop')
            .setEmoji('🔁')
            .setLabel(loopLabel)
            .setStyle(loopStyle)
    );

    const row2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('np_shuffle').setEmoji('🔀').setLabel('Karıştır').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('np_voldown').setEmoji('🔉').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('np_volup').setEmoji('🔊').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('np_queue').setEmoji('📜').setLabel('Kuyruk').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('np_refresh').setEmoji('🔄').setLabel('Yenile').setStyle(ButtonStyle.Secondary)
    );

    return [row, row2];
}

function queueSummary(queue, max = 10) {
    const tracks = safe(() => queue?.tracks?.toArray?.(), []) || [];
    if (!tracks.length) return 'Kuyrukta başka parça yok.';
    const lines = tracks.slice(0, max).map((t, i) => `**${i + 1}.** [${trackTitle(t)}](${t?.url || '#'}) • \`${t?.duration || '?:??'}\` • ${requesterOf(t, queue)}`);
    if (tracks.length > max) lines.push(`… ve **${tracks.length - max}** parça daha`);
    return lines.join('\n');
}

module.exports = {
    BRAND,
    COLORS: BRAND.colors,
    safe,
    truncate,
    trackTitle,
    trackAuthor,
    trackDuration,
    requesterOf,
    loopModeLabel,
    progressOf,
    filtersOf,
    queueSize,
    baseEmbed,
    footer,
    statusEmbed,
    nowPlayingEmbed,
    playerButtons,
    queueSummary
};
