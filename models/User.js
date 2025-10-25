const { pool } = require('../config/database');
const bcrypt = require('bcryptjs');

// User model for PostgreSQL
const User = {
  // Create new user
  create: async (userData) => {
    const { name, email, password, role, studentId } = userData;
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role, student_id) 
       VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, role, student_id, created_at`,
      [name, email, hashedPassword, role, studentId]
    );
    
    return result.rows[0];
  },

  // Find user by email
  findByEmail: async (email) => {
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0];
  },

  // Find user by ID
  findById: async (id) => {
    const result = await pool.query(
      'SELECT id, name, email, role, student_id, created_at FROM users WHERE id = $1',
      [id]
    );
    return result.rows[0];
  },

  // Compare password
  comparePassword: async (candidatePassword, hashedPassword) => {
    return await bcrypt.compare(candidatePassword, hashedPassword);
  },

  // Get all users
  findAll: async () => {
    const result = await pool.query(
      'SELECT id, name, email, role, student_id, created_at FROM users ORDER BY created_at DESC'
    );
    return result.rows;
  },

  // Get users by role
  findByRole: async (role) => {
    const result = await pool.query(
      'SELECT id, name, email, role, student_id, created_at FROM users WHERE role = $1 ORDER BY name',
      [role]
    );
    return result.rows;
  },

  // Check if email exists
  emailExists: async (email) => {
    const result = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );
    return result.rows.length > 0;
  },

  // Update user profile
  update: async (userId, updateData) => {
    const { name, studentId } = updateData;
    const result = await pool.query(
      'UPDATE users SET name = $1, student_id = $2 WHERE id = $3 RETURNING id, name, email, role, student_id',
      [name, studentId, userId]
    );
    return result.rows[0];
  }
};

module.exports = User;