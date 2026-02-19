const express = require('express');
const admin = require('firebase-admin');
const app = express();

app.use(express.json());

// Initialize Firebase Admin
// OPTION 1: Use Environment Variables (Best for Render)
// You must set GOOGLE_APPLICATION_CREDENTIALS_JSON in Render Environment Variables
// with the content of your service-account.json
if (process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON) {
    const serviceAccount = JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON);
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
} else {
    // Fallback for local testing (requires file)
    try {
        const serviceAccount = require('./service-account.json');
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
    } catch (e) {
        console.error("Failed to initialize Firebase Admin. Missing credentials.");
    }
}

app.post('/send-notification', async (req, res) => {
    try {
        const { token, topic, title, body, data } = req.body;

        if ((!token && !topic) || !title || !body) {
            return res.status(400).send('Missing required fields: token (or topic), title, body');
        }

        const message = {
            notification: {
                title: title,
                body: body,
            },
            data: data || {},
        };

        if (token) {
            message.token = token;
        } else if (topic) {
            message.topic = topic;
        }

        const response = await admin.messaging().send(message);
        console.log('Successfully sent message:', response);
        res.status(200).send({ success: true, messageId: response });
    } catch (error) {
        console.log('Error sending message:', error);
        res.status(500).send({ success: false, error: error.message });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

/*
  ### HOW TO DEPLOY TO RENDER.COM
  
  1. Push this folder (or repo) to GitHub.
  2. Create a new "Web Service" on Render.
  3. Connect your GitHub repo.
  4. Build Command: `npm install`
  5. Start Command: `node index.js`
  6. **CRITICAL**: Go to "Environment" -> "Environment Variables".
     - Key: `GOOGLE_APPLICATION_CREDENTIALS_JSON`
     - Value: [Paste the content of your firebase-adminsdk-xxx.json file here]
  7. Deploy!
  
  This service will give you a URL like: https://your-app.onrender.com
  Use this URL in your Flutter app.
*/
