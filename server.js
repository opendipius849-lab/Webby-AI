
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = process.env.PORT || 3000;
const GROQ_MODEL = 'openai/gpt-oss-20b';
const IMAGE_MODEL = '@cf/black-forest-labs/flux-1-schnell';

app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    app: 'Webby AI',
    provider: 'Groq + Cloudflare Workers AI',
    model: GROQ_MODEL,
    imageModel: IMAGE_MODEL
  });
});

// AI CHAT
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
        content: `You are Webby AI, a helpful creative assistant.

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
      console.error('Groq API error:', data?.error);

      return res.status(groqResponse.status).json({
        error: data?.error?.message || 'Groq API request failed.'
      });
    }

    const reply = data?.choices?.[0]?.message?.content;

    if (typeof reply !== 'string' || !reply.trim()) {
      return res.status(502).json({
        error: 'The AI returned an empty response.'
      });
    }

    return res.json({ reply });

  } catch (error) {
    console.error('Chat error:', error.message);

    return res.status(500).json({
      error: 'AI request failed. Please try again.'
    });
  }
});

// AI IMAGE GENERATOR
app.post('/api/generate-image', async (req, res) => {
  try {
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
    const apiToken = process.env.CLOUDFLARE_API_TOKEN;

    if (!accountId || !apiToken) {
      return res.status(500).json({
        error: 'Cloudflare credentials are missing from Render Environment.'
      });
    }

    const { prompt } = req.body || {};

    if (typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({
        error: 'Please describe the image you want to generate.'
      });
    }

    if (prompt.trim().length > 1000) {
      return res.status(400).json({
        error: 'Your image description must be 1000 characters or fewer.'
      });
    }

    const imageResponse = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${IMAGE_MODEL}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          prompt: prompt.trim()
        })
      }
    );

    if (!imageResponse.ok) {
      const errorText = await imageResponse.text();
      console.error('Cloudflare image error:', errorText);

      let errorMessage = 'Image generation failed. Please try again.';

      try {
        const errorData = JSON.parse(errorText);
        errorMessage =
          errorData?.errors?.[0]?.message || errorMessage;
      } catch {
        // Keep the default error message.
      }

      return res.status(imageResponse.status).json({
        error: errorMessage
      });
    }

    const contentType =
      imageResponse.headers.get('content-type') || '';

    if (!contentType.includes('image/')) {
      const result = await imageResponse.json();

      console.error('Unexpected image response:', result);

      return res.status(502).json({
        error: 'The image provider returned an unexpected response.'
      });
    }

    const imageBuffer = Buffer.from(
      await imageResponse.arrayBuffer()
    );

    const imageBase64 = imageBuffer.toString('base64');

    return res.json({
      success: true,
      image: `data:${contentType};base64,${imageBase64}`,
      prompt: prompt.trim()
    });

  } catch (error) {
    console.error('Image generation error:', error.message);

    return res.status(500).json({
      error: 'Image generation failed. Please try again.'
    });
  }
});

// WEBSITE FILES
const distPath = path.join(__dirname, 'dist');

app.use(express.static(distPath));

app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

// START SERVER
app.listen(PORT, () => {
  console.log('================================');
  console.log('WEBBY AI SERVER STARTED');
  console.log(`Port: ${PORT}`);
  console.log('Chat: Groq');
  console.log(`Image generation: ${IMAGE_MODEL}`);
  console.log('================================');
});
