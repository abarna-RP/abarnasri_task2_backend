const express = require('express');
const cors = require('cors');
require('dotenv').config();

// PostgreSQL connection
const { connectDB } = require('./config/database');

const app = express();

// Middleware
app.use(cors());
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