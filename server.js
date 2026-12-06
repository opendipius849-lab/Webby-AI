
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = process.env.PORT || 3000;
const GROQ_MODEL = 'openai/gpt-oss-20b';

app.use(express.json({ limit: '1mb' }));

// Health check: shows the model actually configured on this server
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    app: 'Animate AI',
    provider: 'Groq',
    model: GROQ_MODEL
  });
});

// AI chat
app.post('/api/chat', async (req, res) => {
  try {
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: 'GROQ_API_KEY is missing from Render Environment.'
      });
    }

    const { message, history = [] } = req.body || {};

    if (typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        error: 'Please enter a message.'
      });
    }

    const safeHistory = Array.isArray(history)
      ? history
          .filter(item =>
            item &&
            ['user', 'assistant'].includes(item.role) &&
            typeof item.content === 'string'
          )
          .slice(-20)
          .map(item => ({
            role: item.role,
            content: item.content
          }))
      : [];

    const messages = [
      {
        role: 'system',
        content: `You are Animate AI, a helpful creative assistant.

You specialize in animation, image motion, story ideas, scripts, character design and creative projects.

Give clear, detailed and friendly answers.
Create descriptive, ready-to-use prompts when users request animation or image prompts.`
      },
      ...safeHistory,
      {
        role: 'user',
        content: message.trim()
      }
    ];

    console.log(`Sending request to Groq using model: ${GROQ_MODEL}`);

    const groqResponse = await fetch(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: GROQ_MODEL,
          messages,
          temperature: 0.7,
          max_tokens: 2048
        })
      }
    );

    const data = await groqResponse.json();

    if (!groqResponse.ok) {
      console.error('Groq API error:', {
        status: groqResponse.status,
        error: data?.error
      });

      return res.status(groqResponse.status).json({
        error: data?.error?.message || 'Groq API request failed.'
      });
    }

    const reply = data?.choices?.[0]?.message?.content;

    if (typeof reply !== 'string' || !reply.trim()) {
      console.error('Groq returned no text.');
      return res.status(502).json({
        error: 'The AI returned an empty response.'
      });
    }

    return res.json({ reply });

  } catch (error) {
    console.error('Server error:', error.message);

    return res.status(500).json({
      error: 'AI request failed. Please try again.'
    });
  }
});

// Website files
const distPath = path.join(__dirname, 'dist');

app.use(express.static(distPath));

app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log('================================');
  console.log('ANIMATE AI SERVER STARTED');
  console.log(`Port: ${PORT}`);
  console.log(`Provider: Groq`);
  console.log(`Model: ${GROQ_MODEL}`);
  console.log('================================');
});
        
