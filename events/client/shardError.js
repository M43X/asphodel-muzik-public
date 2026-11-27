/*
 * ASPHODEL - asphodel-muzik-micup
 * Official ASPHODEL project. All rights reserved.
 * Designed By STA
 */

const chalk = require("chalk");

module.exports = (client, error, id) => {
    console.log(chalk.red(`[${String(new Date).split(" ", 5).join(" ")}] || ==> || Shard #${id} Hata`))
}