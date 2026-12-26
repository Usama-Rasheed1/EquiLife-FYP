const express = require('express');
const helmet = require('helmet');
const { allowedOrigins } = require('./config/env');
const { apiLimiter } = require('./middleware/rateLimiters');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
app.disable('x-powered-by');

// Behind a proxy (most hosting), set TRUST_PROXY to the number of proxies, usually 1.
// Without it, rate limits would treat every visitor as one person.
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// Only the websites listed in CLIENT_ORIGIN may call the API from a browser.
app.use((req, res, next) => {
  const { origin } = req.headers;
  res.vary('Origin');
  if (origin && allowedOrigins().includes(origin)) {
    res.set({
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'Access-Control-Max-Age': '600',
    });
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  return next();
});

app.get('/health', (req, res) => res.json({ ok: true }));

app.use(apiLimiter);
app.use(express.json({ limit: '1mb' }));

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/messages', require('./routes/messageRoutes'));
app.use('/api/foods', require('./routes/foodRoutes'));
app.use('/api/meals', require('./routes/mealRoutes'));
app.use('/api/nutrition', require('./routes/nutritionRoutes')); // older daily diet record
app.use('/api/fitness', require('./routes/fitnessRoutes'));
app.use('/api/goals', require('./routes/goalRoutes'));
app.use('/api/assessments', require('./routes/assessmentRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/gamification', require('./routes/gamificationRoutes'));
app.use('/admin', require('./routes/adminRoutes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
