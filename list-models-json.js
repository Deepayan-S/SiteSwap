const https = require('https');
const fs = require('fs');
require('dotenv').config({ path: '.env.local' });

const apiKey = process.env.GEMINI_API_KEY;
const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

https.get(url, (res) => {
    let data = '';
    res.on('data', (chunk) => data += chunk);
    res.on('end', () => {
        try {
            const json = JSON.parse(data);
            if (json.models) {
                const supported = json.models
                    .filter(m => m.supportedGenerationMethods.includes('generateContent'))
                    .map(m => m.name);

                fs.writeFileSync('available_models.json', JSON.stringify(supported, null, 2));
                console.log('Wrote models to available_models.json');
            } else {
                console.log('No models found or error:', data);
            }
        } catch (e) {
            console.error('Error parsing JSON:', e.message);
        }
    });
});
