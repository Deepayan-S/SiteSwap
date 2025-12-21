const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config({ path: '.env.local' });

async function test() {
    const apiKey = process.env.GEMINI_API_KEY;
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    try {
        console.log('Testing generateContentStream with models/gemini-1.5-flash...');
        const result = await model.generateContentStream("Hello!");

        let text = '';
        for await (const chunk of result.stream) {
            text += chunk.text();
        }
        console.log('Streamed Result:', text);
    } catch (e) {
        console.error('Error:', e.message);
        if (e.response) console.error('Response:', JSON.stringify(e.response, null, 2));
    }
}

test();
