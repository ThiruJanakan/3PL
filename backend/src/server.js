const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const db = require('./db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: '*', // For development, allow any origin. In production, restrict this.
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Routes
const authRouter = require('./routes/auth');
const providersRouter = require('./routes/providers');
const movementsRouter = require('./routes/movements');
const settingsRouter = require('./routes/settings');

app.use('/api/auth', authRouter);
app.use('/api/providers', providersRouter);
app.use('/api/movements', movementsRouter);
app.use('/api/settings', settingsRouter);

// Basic health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

// Auto-seed admin user and default settings on startup
async function initializeApp() {
  try {
    // 1. Verify database connection to Supabase
    console.log('Verifying database connection to Supabase...');
    await db.pool.query('SELECT 1');
    console.log('Database connected successfully.');

    // 2. Automatically load and execute the schema DDL script
    console.log('Initializing database schema on Supabase...');
    const schemaPath = path.join(__dirname, '../../supabase_schema.sql');
    if (fs.existsSync(schemaPath)) {
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      await db.pool.query(schemaSql);
      console.log('Database schema verified/initialized successfully.');
    } else {
      console.warn('Warning: supabase_schema.sql not found. Skipping schema auto-initialization.');
    }

    // Run active schema migrations
    await db.query('ALTER TABLE providers ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE');
    await db.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS email VARCHAR(255) DEFAULT 'thirujanakan@gmail.com'");
    await db.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token VARCHAR(6) DEFAULT NULL");
    await db.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token_expires TIMESTAMP WITH TIME ZONE DEFAULT NULL");

    // 3. Check if any users exist, seed admin if empty (parse to INT since Postgres returns count as string)
    const users = await db.query('SELECT COUNT(*) AS count FROM users');
    const userCount = parseInt(users[0]?.count || '0');

    if (userCount === 0) {
      console.log('No users found in database. Seeding default admin user...');
      const defaultPassword = 'admin123';
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(defaultPassword, salt);

      await db.query(
        'INSERT INTO users (username, password_hash, email) VALUES ($1, $2, $3)',
        ['admin', hashedPassword, 'thirujanakan@gmail.com']
      );
      console.log('--------------------------------------------------');
      console.log('SUCCESS: Default admin user created!');
      console.log('Username: admin');
      console.log('Password: admin123');
      console.log('Please change this password after your first login.');
      console.log('--------------------------------------------------');
    }

    // 4. Start the server
    app.listen(PORT, () => {
      console.log(`Backend server is running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to initialize application database:', error);
    console.log('Attempting to start server anyway (will fail queries)...');
    app.listen(PORT, () => {
      console.log(`Backend server running with errors on http://localhost:${PORT}`);
    });
  }
}

initializeApp();
