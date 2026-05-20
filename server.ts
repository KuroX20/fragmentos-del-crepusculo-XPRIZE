import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { google } from 'googleapis';
import cookieParser from 'cookie-parser';

const app = express();
const PORT = 3000;

app.use(cookieParser());
app.use(express.json());

const getRedirectUri = (req: express.Request) => {
  const protocol = req.headers['x-forwarded-proto'] || req.protocol;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  return `${protocol}://${host}/auth/callback`;
};

const getOAuthClient = (redirectUri: string) => {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    redirectUri
  );
};

app.get('/api/auth/url', (req, res) => {
  const redirectUri = getRedirectUri(req);
  const oauth2Client = getOAuthClient(redirectUri);

  const scopes = [
    'https://www.googleapis.com/auth/fitness.activity.read'
  ];

  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: scopes,
  });

  res.json({ url });
});

app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
  const code = req.query.code as string;
  const redirectUri = getRedirectUri(req);
  
  if (!code) {
    res.send('No code provided');
    return;
  }

  try {
    const oauth2Client = getOAuthClient(redirectUri);
    const { tokens } = await oauth2Client.getToken(code);
    
    // Set cookies for the tokens
    res.cookie('google_access_token', tokens.access_token, {
      secure: true,
      sameSite: 'none',
      httpOnly: true,
    });
    
    if (tokens.refresh_token) {
      res.cookie('google_refresh_token', tokens.refresh_token, {
        secure: true,
        sameSite: 'none',
        httpOnly: true,
      });
    }

    res.send(`
      <html>
        <body>
          <script>
            if (window.opener) {
              window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS' }, '*');
              window.close();
            } else {
              window.location.href = '/';
            }
          </script>
          <p>Autenticación exitosa. Esta ventana se cerrará automáticamente.</p>
        </body>
      </html>
    `);
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).send('Error during authentication');
  }
});

app.get('/api/fitness/steps', async (req, res) => {
  const accessToken = req.cookies.google_access_token;
  const refreshToken = req.cookies.google_refresh_token;
  
  if (!accessToken && !refreshToken) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }

  try {
    const redirectUri = getRedirectUri(req);
    const oauth2Client = getOAuthClient(redirectUri);
    oauth2Client.setCredentials({ 
      access_token: accessToken,
      refresh_token: refreshToken 
    });

    oauth2Client.on('tokens', (tokens) => {
      if (tokens.access_token) {
        res.cookie('google_access_token', tokens.access_token, {
          secure: true,
          sameSite: 'none',
          httpOnly: true,
        });
      }
      if (tokens.refresh_token) {
        res.cookie('google_refresh_token', tokens.refresh_token, {
          secure: true,
          sameSite: 'none',
          httpOnly: true,
        });
      }
    });

    const fitness = google.fitness({ version: 'v1', auth: oauth2Client });
    
    // Get start and end of current day in user's presumed timezone (fallback to UTC)
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const endOfDay = now.getTime();

    const response = await fitness.users.dataset.aggregate({
      userId: 'me',
      requestBody: {
        aggregateBy: [{
          dataTypeName: 'com.google.step_count.delta',
          dataSourceId: 'derived:com.google.step_count.delta:com.google.android.gms:estimated_steps'
        }],
        bucketByTime: { durationMillis: 86400000 },
        startTimeMillis: startOfDay,
        endTimeMillis: endOfDay
      }
    });

    let steps = 0;
    const buckets = response.data.bucket;
    if (buckets && buckets.length > 0) {
      for (const bucket of buckets) {
        if (bucket.dataset && bucket.dataset[0].point && bucket.dataset[0].point.length > 0) {
          const point = bucket.dataset[0].point[0];
          if (point.value && point.value.length > 0) {
            steps += point.value[0].intVal || 0;
          }
        }
      }
    }

    res.json({ steps });
  } catch (error) {
    console.error('Fitness API error:', error);
    res.status(500).json({ error: 'Failed to fetch steps' });
  }
});

app.get('/api/auth/status', (req, res) => {
  res.json({ authenticated: !!req.cookies.google_access_token });
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
