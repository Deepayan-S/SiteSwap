const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
const path = require('path');

async function test() {
    try {
        const envPath = path.resolve(__dirname, '.env.local');
        const envContent = fs.readFileSync(envPath, 'utf8');
        const match = envContent.match(/GEMINI_API_KEY=(.*)/);
        const apiKey = match ? match[1].trim() : null;

        if (!apiKey) {
            console.error('No API Key found in .env.local');
            return;
        }
        const genAI = new GoogleGenerativeAI(apiKey);
        // Test gemini-2.0-flash-exp which is the likely correct name for the preview flash model, or gemini-1.5-flash
        const modelName = "gemini-3-pro";
        console.log(`Testing ${modelName}...`);
        const model = genAI.getGenerativeModel({ model: modelName });

        const result = await model.generateContent('Hello');
        console.log('Response:', result.response.text());
    } catch (e) {
        console.error('Error:', e);
    }
}

test();
