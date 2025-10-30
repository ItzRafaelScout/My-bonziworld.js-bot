const { BonziClient } = require('bonziworld.js');
const https = require('https');

// Create bot instance
const bot = new BonziClient('CitySearchBot');

// Fetch city data from GeoDB Cities API (no API key needed)
function searchCity(cityName) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'wft-geo-db.p.rapidapi.com',
            path: `/v1/geo/cities?namePrefix=${encodeURIComponent(cityName)}&limit=5`,
            method: 'GET',
            headers: {
                'X-RapidAPI-Host': 'wft-geo-db.p.rapidapi.com'
            }
        };

        // Alternative: Use a truly free API without any key
        const freeOptions = {
            hostname: 'api.api-ninjas.com',
            path: `/v1/city?name=${encodeURIComponent(cityName)}&limit=5`,
            method: 'GET'
        };

        // Using OpenStreetMap Nominatim (completely free, no key)
        const nominatimOptions = {
            hostname: 'nominatim.openstreetmap.org',
            path: `/search?city=${encodeURIComponent(cityName)}&format=json&limit=5`,
            method: 'GET',
            headers: {
                'User-Agent': 'BonziWorldBot/1.0'
            }
        };

        const req = https.request(nominatimOptions, (res) => {
            let data = '';

            res.on('data', (chunk) => {
                data += chunk;
            });

            res.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    resolve(parsed);
                } catch (e) {
                    reject(new Error('Failed to parse response'));
                }
            });
        });

        req.on('error', (e) => {
            reject(e);
        });

        req.end();
    });
}

// Format city information
function formatCityInfo(cityData) {
    if (!cityData || cityData.length === 0) {
        return 'No cities found with that name.';
    }

    const city = cityData[0];
    const displayName = city.display_name || city.name || 'Unknown';
    const lat = city.lat ? parseFloat(city.lat).toFixed(4) : 'N/A';
    const lon = city.lon ? parseFloat(city.lon).toFixed(4) : 'N/A';
    const type = city.type || city.class || 'city';

    let response = `Found: ${displayName}`;
    if (lat !== 'N/A' && lon !== 'N/A') {
        response += ` | Coordinates: ${lat}, ${lon}`;
    }
    response += ` | Type: ${type}`;

    // Add additional results if available
    if (cityData.length > 1) {
        response += ` | (+${cityData.length - 1} more results)`;
    }

    return response;
}

// Handle incoming messages
bot.on('speaking', async (user, text, msgid) => {
    // Ignore own messages
    if (user.name === bot.username) return;

    // Check for !citysearch command
    if (text.startsWith('!citysearch ')) {
        const cityName = text.substring(12).trim();

        if (!cityName) {
            bot.say('Usage: !citysearch [city name]');
            return;
        }

        bot.sendTyping();

        try {
            const cityData = await searchCity(cityName);
            const response = formatCityInfo(cityData);
            
            // Wait a moment to simulate typing
            setTimeout(() => {
                bot.say(response);
            }, 1000);
        } catch (error) {
            bot.say(`Error searching for city: ${error.message}`);
            console.error('City search error:', error);
        }
    }

    // Help command
    if (text === '!help' || text === '!commands') {
        bot.say('Commands: !citysearch [city] - Search for city information | !help - Show this message');
    }
});

// Log when bot connects
bot.on('connected', (connectionTime) => {
    console.log(`Bot connected in ${connectionTime}ms`);
    bot.say('City Search Bot is online! Use !citysearch [city] to search for cities.');
});

// Log when users join
bot.on('joined', (guid, user) => {
    console.log(`User joined: ${user.name} (${guid})`);
});

// Log when users leave
bot.on('left', (guid) => {
    console.log(`User left: ${guid}`);
});

// Handle process termination
process.on('SIGINT', () => {
    console.log('\nShutting down bot...');
    bot.say('Goodbye!');
    setTimeout(() => {
        bot.leave();
    }, 1000);
});

console.log('BonziWorld City Search Bot starting...');
