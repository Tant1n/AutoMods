
require('dotenv').config();

const { REST, Routes } = require('discord.js');

const rest = new REST({ version: '10' })
    .setToken(process.env.DISCORD_TOKEN);

async function main() {
    try {
        const app = await rest.get(
            Routes.oauth2CurrentApplication()
        );

        console.log('Bot name:', app.name);
        console.log('Real Application ID:', app.id);
        console.log('Configured CLIENT_ID:', process.env.CLIENT_ID);

        if (app.id === process.env.CLIENT_ID) {
            console.log('[OK] CLIENT_ID matches');
        } else {
            console.log('[ERROR] CLIENT_ID mismatch');
            console.log('Correct CLIENT_ID:', app.id);
        }

    } catch (error) {
        console.error('[ERROR]', error.message);
    }
}

main();
