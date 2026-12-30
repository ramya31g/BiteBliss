require('dotenv').config();
const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');

const { initSchema } = require('./db');
const authRoutes = require('./routes/auth');
const catalogRoutes = require('./routes/catalog');
const customerRoutes = require('./routes/customer');
const orderRoutes = require('./routes/orders');
const adminRoutes = require('./routes/admin');
const { uploadsDir } = require('./middleware/upload');

initSchema();

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser(process.env.COOKIE_SECRET || 'bitebliss-cookie'));

// Serve uploaded images (custom cake references, admin uploads)
app.use('/uploads', express.static(uploadsDir));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', brand: 'BiteBliss', time: new Date().toISOString() });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api', catalogRoutes);
app.use('/api', customerRoutes);
app.use('/api', orderRoutes);
app.use('/api/admin', adminRoutes);

// Multer / generic error handler
app.use((err, _req, res, _next) => {
  console.error('Server error:', err.message);
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'Image must be smaller than 5 MB.' });
  }
  res.status(err.status || 500).json({ error: err.message || 'Internal server error.' });
});

// Serve built React app in production
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ error: 'API route not found.' });
    }
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`\n🧁 BiteBliss API Server running at http://localhost:${PORT}`);
  console.log(`   SMS Provider: ${process.env.SMS_PROVIDER || 'console (dev only)'}`);
  console.log(`   Razorpay: ${process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET ? 'Configured' : 'Not configured (COD active)'}\n`);
});
