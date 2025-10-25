const { pool } = require('../config/database');

// Submission model for PostgreSQL
const Submission = {
  // Create new submission
  create: async (submissionData) => {
    const { assignmentId, groupId, submittedBy, submissionLink } = submissionData;
    
    const result = await pool.query(
      `INSERT INTO submissions (assignment_id, group_id, submitted_by, submission_link, status, confirmation_step, submitted_at) 
       VALUES ($1, $2, $3, $4, 'submitted', 1, CURRENT_TIMESTAMP) RETURNING *`,
      [assignmentId, groupId, submittedBy, submissionLink]
    );
    
    return result.rows[0];
  },

  // Find submission by ID with details
  findById: async (id) => {
    const result = await pool.query(`
      SELECT 
        s.*,
        a.title as assignment_title,
        a.description as assignment_description,
        g.name as group_name,
        u.name as submitted_by_name
      FROM submissions s
      LEFT JOIN assignments a ON s.assignment_id = a.id
      LEFT JOIN groups g ON s.group_id = g.id
      LEFT JOIN users u ON s.submitted_by = u.id
      WHERE s.id = $1
    `, [id]);
    return result.rows[0];
  },

  // Get submissions by group ID
  findByGroupId: async (groupId) => {
    const result = await pool.query(`
      SELECT 
        s.*,
        a.title as assignment_title,
        a.description as assignment_description,
        a.due_date as assignment_due_date,
        u.name as submitted_by_name,
        g.name as group_name
      FROM submissions s
      LEFT JOIN assignments a ON s.assignment_id = a.id
      LEFT JOIN groups g ON s.group_id = g.id
      LEFT JOIN users u ON s.submitted_by = u.id
      WHERE s.group_id = $1
      ORDER BY s.submitted_at DESC
    `, [groupId]);
    return result.rows;
  },

  // Get all submissions (for professor)
  findAll: async () => {
    const result = await pool.query(`
      SELECT 
        s.*,
        a.title as assignment_title,
        g.name as group_name,
        u.name as submitted_by_name
      FROM submissions s
      LEFT JOIN assignments a ON s.assignment_id = a.id
      LEFT JOIN groups g ON s.group_id = g.id
      LEFT JOIN users u ON s.submitted_by = u.id
      ORDER BY s.submitted_at DESC
    `);
    return result.rows;
  },

  // Confirm submission (step 2)
  confirm: async (submissionId) => {
    const result = await pool.query(
      `UPDATE submissions 
       SET status = 'confirmed', confirmation_step = 2, confirmed_at = CURRENT_TIMESTAMP 
       WHERE id = $1 RETURNING *`,
      [submissionId]
    );
    return result.rows[0];
  },

  // Check if submission already exists for assignment and group
  exists: async (assignmentId, groupId) => {
    const result = await pool.query(
      'SELECT id FROM submissions WHERE assignment_id = $1 AND group_id = $2',
      [assignmentId, groupId]
    );
    return result.rows.length > 0;
  },

  // Get submission stats
  getStats: async () => {
    const result = await pool.query(`
      SELECT 
        COUNT(*) as total_submissions,
        COUNT(CASE WHEN status = 'confirmed' THEN 1 END) as confirmed_submissions,
        COUNT(CASE WHEN status = 'submitted' THEN 1 END) as pending_confirmation
      FROM submissions
    `);
    return result.rows[0];
  }
};

module.exports = Submission;