/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

// discord-player'ın QueueRepeatMode sabitlerinin yerel karşılığı.
// Komutlar ve UI aynı sayısal değerleri kullanmaya devam eder.
const QueueRepeatMode = Object.freeze({
    OFF: 0,
    TRACK: 1,
    QUEUE: 2,
    AUTOPLAY: 3
});

module.exports = { QueueRepeatMode };
