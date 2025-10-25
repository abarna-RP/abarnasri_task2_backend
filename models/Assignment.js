const { pool } = require('../config/database');

// Assignment model for PostgreSQL
const Assignment = {
  // Create new assignment
  create: async (assignmentData) => {
    const { title, description, dueDate, oneDriveLink, createdBy, assignedTo } = assignmentData;
    
    const result = await pool.query(
      `INSERT INTO assignments (title, description, due_date, one_drive_link, created_by, assigned_to) 
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [title, description, dueDate, oneDriveLink, createdBy, assignedTo]
    );
    
    return result.rows[0];
  },

  // Get all assignments with creator info
  findAll: async () => {
    const result = await pool.query(`
      SELECT a.*, u.name as created_by_name, u.email as created_by_email 
      FROM assignments a 
      LEFT JOIN users u ON a.created_by = u.id 
      ORDER BY a.created_at DESC
    `);
    return result.rows;
  },

  // Find assignment by ID
  findById: async (id) => {
    const result = await pool.query(`
      SELECT a.*, u.name as created_by_name 
      FROM assignments a 
      LEFT JOIN users u ON a.created_by = u.id 
      WHERE a.id = $1
    `, [id]);
    return result.rows[0];
  },

  // Get assignments for specific groups
  findByGroup: async (groupId) => {
    const result = await pool.query(`
      SELECT DISTINCT a.*, u.name as created_by_name 
      FROM assignments a
      LEFT JOIN users u ON a.created_by = u.id
      LEFT JOIN assignment_groups ag ON a.id = ag.assignment_id
      WHERE a.assigned_to = 'all' OR (a.assigned_to = 'specific' AND ag.group_id = $1)
      ORDER BY a.created_at DESC
    `, [groupId]);
    return result.rows;
  },

  // Add groups to assignment
  addGroups: async (assignmentId, groupIds) => {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Remove existing groups
      await client.query('DELETE FROM assignment_groups WHERE assignment_id = $1', [assignmentId]);
      
      // Add new groups
      for (const groupId of groupIds) {
        await client.query(
          'INSERT INTO assignment_groups (assignment_id, group_id) VALUES ($1, $2)',
          [assignmentId, groupId]
        );
      }
      
      await client.query('COMMIT');
      
      // Get updated assignment with groups
      const result = await client.query(`
        SELECT a.*, 
               ARRAY_AGG(ag.group_id) as assigned_group_ids,
               ARRAY_AGG(g.name) as assigned_group_names
        FROM assignments a
        LEFT JOIN assignment_groups ag ON a.id = ag.assignment_id
        LEFT JOIN groups g ON ag.group_id = g.id
        WHERE a.id = $1
        GROUP BY a.id
      `, [assignmentId]);
      
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  // Get assignment with groups
  findWithGroups: async (assignmentId) => {
    const result = await pool.query(`
      SELECT a.*, 
             ARRAY_AGG(g.id) as assigned_group_ids,
             ARRAY_AGG(g.name) as assigned_group_names
      FROM assignments a
      LEFT JOIN assignment_groups ag ON a.id = ag.assignment_id
      LEFT JOIN groups g ON ag.group_id = g.id
      WHERE a.id = $1
      GROUP BY a.id
    `, [assignmentId]);
    return result.rows[0];
  }
};

module.exports = Assignment;