import express from 'express';
import { GoogleGenAI } from '@google/genai';
import path from 'path';
import { createServer as createViteServer } from 'vite';

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  app.post('/api/generate', async (req, res) => {
    try {
      const { apiKey, intent, keyFacts, senderName, recipientName, senderEmail, recipientEmail, tone, length, strategy, targetModel } = req.body;
      
      const effectiveApiKey = apiKey || process.env.GEMINI_API_KEY;
      
      if (!effectiveApiKey) {
        return res.status(401).json({ error: 'API key is required. Please provide it in the UI or set GEMINI_API_KEY environment variable.' });
      }

      const ai = new GoogleGenAI({ apiKey: effectiveApiKey });
      
      let systemInstruction = "You are a helpful assistant.";

      if (strategy === 'All three (recommended)' || strategy === 'Role-playing only') {
          systemInstruction = "You are Alexandra Chen, a senior communications strategist with 15 years of Fortune 500 experience. You write emails that are highly effective, deeply empathetic, and calibrated to achieve specific goals while maintaining the highest standard of professional communication.";
      }

      let prompt = `Write an email focusing on this intent: ${intent}\n`;
      if (keyFacts) {
          prompt += `Include these key facts:\n${keyFacts}\n`;
      }
      
      if (senderName || senderEmail) prompt += `Sender: ${senderName || ''} ${senderEmail ? `<${senderEmail}>` : ''}\n`;
      if (recipientName || recipientEmail) prompt += `Recipient: ${recipientName || ''} ${recipientEmail ? `<${recipientEmail}>` : ''}\n`;
      prompt += `Tone: ${tone || 'Professional'}\n`;
      prompt += `Length: ${length || 'Medium'}\n`;

      if (strategy === 'All three (recommended)' || strategy === 'Few-shot only') {
          prompt += `\nHere are some examples of high-quality emails for reference:

Example 1:
Intent: Follow up on initial product demo meeting.
Key Facts:
• Demoed the new platform features
• Answered questions about security
• Action item: Send pricing proposal by Friday
Tone: Formal
Output:
Subject: Follow Up: Our Product Demo & Next Steps

Dear [Recipient],

Thank you for taking the time to meet with us yesterday. I appreciate the opportunity to demonstrate our new platform features to your team.

As discussed, I have noted your specific questions regarding our security infrastructure, and our engineering team will provide a comprehensive brief by tomorrow. Furthermore, I will send the requested pricing proposal by Friday.

Please let me know if you have any immediate questions in the meantime.

Sincerely,
[Sender]

Example 2:
Intent: Apologize to a customer for a shipment delay due to supply chain issues.
Key Facts:
• Order #12345 delayed by 5 days
• Cause: unexpected customs delay
• Offered a 20% discount on the next order
Tone: Empathetic
Output:
Subject: Update regarding your recent order #12345

Hi [Recipient],

I am writing to sincerely apologize for a delay regarding your order (#12345). 

Unfortunately, due to an unexpected customs delay, your shipment is now running about 5 days behind schedule. I know how frustrating it is to wait for something you're expecting, and I am very sorry for this inconvenience.

To help make up for this, we have applied a 20% discount to your account for your next order. We are monitoring your current shipment closely and will provide tracking updates as soon as it clears.

Warmly,
[Sender]
\n`;
      }

      if (strategy === 'All three (recommended)' || strategy === 'Chain-of-thought only') {
          prompt += `\nBefore writing the email, please reason step-by-step through the following five steps. Output your reasoning enclosed in <thinking>...</thinking> tags:
1. Reader analysis
2. Goal clarity
3. Structure plan
4. Tone calibration
5. Draft
After reasoning through these steps, output the final drafted email.\n`;
      }

      const response = await ai.models.generateContent({
        model: targetModel || 'gemini-3.1-flash-lite',
        contents: prompt,
        config: {
            systemInstruction,
        }
      });

      let replyText = response.text || '';
      replyText = replyText.replace(/<thinking>[\s\S]*?<\/thinking>\n*/gi, '').trim();

      res.json({ text: replyText });
    } catch (error: any) {
      console.error('Error generating email:', error);
      res.status(500).json({ error: error.message || 'An error occurred during generation.' });
    }
  });

  app.post('/api/generate-facts', async (req, res) => {
    try {
      const { intent } = req.body;
      const effectiveApiKey = process.env.GEMINI_API_KEY;
      
      if (!effectiveApiKey) {
        return res.status(401).json({ error: 'API key is required in GEMINI_API_KEY environment variable.' });
      }

      if (!intent) {
         return res.json({ text: '' });
      }

      const ai = new GoogleGenAI({ apiKey: effectiveApiKey });
      const prompt = `Based on the following email intent, provide 3 to 4 plausible key facts that might be included in such an email. Provide them as a simple bulleted list with using a bullet character (•). Do not include any other conversational text or pleasantries, just the bullets. Intent: "${intent}"`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: prompt
      });

      res.json({ text: response.text });
    } catch (error: any) {
      console.error('Error generating facts:', error);
      res.status(500).json({ error: error.message || 'An error occurred during generation.' });
    }
  });

  app.post('/api/evaluate', async (req, res) => {
    try {
      const { emailText, intent, keyFacts, tone, referenceEmail } = req.body;
      const effectiveApiKey = process.env.GEMINI_API_KEY;
      
      if (!effectiveApiKey) {
        return res.status(401).json({ error: 'API key is required in GEMINI_API_KEY environment variable.' });
      }

      if (!emailText) {
         return res.json({ error: 'Email text is required for evaluation.' });
      }

      const ai = new GoogleGenAI({ apiKey: effectiveApiKey });
      const prompt = `Evaluate the following generated email based on the original request.
      
Original request:
Intent: ${intent || 'Not specified'}
Key Facts: ${keyFacts || 'Not specified'}
Tone: ${tone || 'Not specified'}
${referenceEmail ? `\nHuman Reference Email (Ideal Output):\n${referenceEmail}\n` : ''}

Generated Email:
${emailText}

Provide an evaluation strictly in JSON format matching this schema:
{
  "factRecall": {
    "score": <number 1-10>,
    "explanation": "<string explaining if every key fact was woven in naturally, not skipped or listed mechanically. Use the Human Reference Email to assess naturalness if provided.>"
  },
  "toneAccuracy": {
    "score": <number 1-10>,
    "explanation": "<string explaining if the email's word choice, sentence rhythm, and register authentically match the requested tone. Compare against the Human Reference Email if provided.>"
  },
  "clarityFluency": {
    "score": <number 1-10>,
    "explanation": "<string explaining if it is grammatically clean, logically sequenced, appropriately concise, and immediately sendable. The Human Reference Email serves as a baseline for formatting and structure.>"
  }
}
`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: prompt,
        config: {
            responseMimeType: 'application/json',
            temperature: 0.2
        }
      });

      res.json(JSON.parse(response.text || '{}'));
    } catch (error: any) {
      console.error('Error evaluating email:', error);
      res.status(500).json({ error: error.message || 'An error occurred during evaluation.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
