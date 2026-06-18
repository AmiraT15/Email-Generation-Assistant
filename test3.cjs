const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({apiKey: process.env.GEMINI_API_KEY});
async function run() {
    try {
        for(let i=0; i<6; i++) {
        const response = await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: 'Hello'
        });
        console.log("Success", i);
        }
    } catch (e) { console.error(e) }
}
run();
