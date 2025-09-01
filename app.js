// Import Express.js
const express = require('express');
const axios = require('axios'); // 用于转发请求

// Create an Express app
const app = express();

// Middleware to parse JSON bodies
app.use(express.json());

// Set port and verify_token
const port = process.env.PORT || 3000;
const verifyToken = process.env.VERIFY_TOKEN;

// 从环境变量读取 Cloudflare Tunnel 地址
const LOCAL_WEBHOOK_URL = process.env.LOCAL_WEBHOOK_URL;
if (!LOCAL_WEBHOOK_URL) {
  console.warn('⚠️ LOCAL_WEBHOOK_URL 未设置，POST 请求不会转发到本地 webhook');
}

// Route for GET requests (webhook verification)
app.get('/', (req, res) => {
  const { 'hub.mode': mode, 'hub.challenge': challenge, 'hub.verify_token': token } = req.query;

  if (mode === 'subscribe' && token === verifyToken) {
    console.log('WEBHOOK VERIFIED');
    res.status(200).send(challenge);
  } else {
    res.status(403).end();
  }
});

// Route for POST requests (receive webhook & forward)
app.post('/', async (req, res) => {
  const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
  console.log(`\n\nWebhook received ${timestamp}\n`);
  console.log(JSON.stringify(req.body, null, 2));

  // 如果设置了 LOCAL_WEBHOOK_URL，尝试转发
  if (LOCAL_WEBHOOK_URL) {
    try {
      await axios.post(LOCAL_WEBHOOK_URL, req.body, {
        headers: { 'Content-Type': 'application/json' },
      });
      console.log(`✅ Webhook forwarded to ${LOCAL_WEBHOOK_URL}`);
    } catch (err) {
      console.error(`❌ Failed to forward webhook: ${err.message}`);
    }
  }

  res.status(200).end();
});

// Start the server
app.listen(port, () => {
  console.log(`\nListening on port ${port}\n`);
  if (LOCAL_WEBHOOK_URL) {
    console.log(`Forwarding POST requests to: ${LOCAL_WEBHOOK_URL}`);
  }
});
