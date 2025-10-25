const express = require('express');
const cors = require('cors');
require('dotenv').config();

// PostgreSQL connection
const { connectDB } = require('./config/database');

const app = express();

// ✅ CORS update pannu - Specific URLs allow pannum
app.use(cors({
  origin: [
    'https://incredible-piroshki-d187ed.netlify.app', // Your Netlify URL
    'http://localhost:3000', // Local development
    'https://your-app.netlify.app' // Future custom domain
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-auth-token']
}));

// Middleware
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/groups', require('./routes/groups'));
app.use('/api/assignments', require('./routes/assignments'));
app.use('/api/submissions', require('./routes/submissions'));

// Basic route
app.get('/', (req, res) => {
  res.json({ message: 'Joineazy Backend API is running!' });
});

// Health check route
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    database: 'PostgreSQL',
    timestamp: new Date().toISOString()
  });
});

// Database connection
connectDB()
  .then(() => console.log('PostgreSQL connected successfully'))
  .catch(err => {
    console.error('PostgreSQL connection error:', err);
    process.exit(1);
  });

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});