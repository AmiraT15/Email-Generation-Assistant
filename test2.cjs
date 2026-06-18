const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({apiKey: process.env.GEMINI_API_KEY});
async function run() {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: 'Hello'
        });
        console.log("Success with 3.1-flash-lite!");
    } catch (e) { console.error(e) }
}
run();
