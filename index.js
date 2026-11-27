/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const MainClient = require("./bott");
const client = new MainClient();

client.connect().then(() => {
    require('./maintenance').start(client);
}).catch((err) => {
    console.error('Bot başlatılamadı:', err);
    process.exit(1);
});

module.exports = client;
