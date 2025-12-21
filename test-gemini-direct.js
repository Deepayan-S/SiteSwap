const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config({ path: '.env.local' });

async function test() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        console.error('No API Key found');
        return;
    }
    console.log('API Key starts with:', apiKey.substring(0, 5));

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "models/gemini-1.5-flash-001" });

    try {
        console.log('Testing generateContent...');
        const result = await model.generateContent("Hello, world!");
        console.log('Result:', result.response.text());
    } catch (e) {
        console.error('Error with gemini-1.5-flash-001:', e.message);
        if (e.response) {
            console.error('Response:', JSON.stringify(e.response, null, 2));
        }
    }
}

test();
