/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

module.exports = async (client, queue, track) => {
    console.log('[playerFinish]', track?.title || track?.url);
};
