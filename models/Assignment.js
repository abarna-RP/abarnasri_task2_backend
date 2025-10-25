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

  // Get all assignments with creator info (NESTED STRUCTURE)
  findAll: async () => {
    const result = await pool.query(`
      SELECT 
        a.*, 
        u.id as created_by_id,
        u.name as created_by_name, 
        u.email as created_by_email,
        ARRAY_AGG(
          JSON_BUILD_OBJECT(
            '_id', g.id,
            'id', g.id,
            'name', g.name
          )
        ) as assigned_groups
      FROM assignments a 
      LEFT JOIN users u ON a.created_by = u.id 
      LEFT JOIN assignment_groups ag ON a.id = ag.assignment_id
      LEFT JOIN groups g ON ag.group_id = g.id
      GROUP BY a.id, u.id, u.name, u.email
      ORDER BY a.created_at DESC
    `);
    
    // Transform to nested structure that frontend expects
    return result.rows.map(row => ({
      _id: row.id,
      id: row.id,
      title: row.title,
      description: row.description,
      dueDate: row.due_date,
      oneDriveLink: row.one_drive_link,
      assignedTo: row.assigned_to,
      createdBy: {
        _id: row.created_by_id,
        id: row.created_by_id,
        name: row.created_by_name,
        email: row.created_by_email
      },
      assignedGroups: row.assigned_groups?.filter(g => g._id !== null) || [],
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
  },

  // Find assignment by ID (NESTED STRUCTURE)
  findById: async (id) => {
    const result = await pool.query(`
      SELECT 
        a.*, 
        u.id as created_by_id,
        u.name as created_by_name,
        u.email as created_by_email,
        ARRAY_AGG(
          JSON_BUILD_OBJECT(
            '_id', g.id,
            'id', g.id,
            'name', g.name
          )
        ) as assigned_groups
      FROM assignments a 
      LEFT JOIN users u ON a.created_by = u.id 
      LEFT JOIN assignment_groups ag ON a.id = ag.assignment_id
      LEFT JOIN groups g ON ag.group_id = g.id
      WHERE a.id = $1
      GROUP BY a.id, u.id, u.name, u.email
    `, [id]);
    
    if (result.rows.length === 0) return null;
    
    const row = result.rows[0];
    
    return {
      _id: row.id,
      id: row.id,
      title: row.title,
      description: row.description,
      dueDate: row.due_date,
      oneDriveLink: row.one_drive_link,
      assignedTo: row.assigned_to,
      createdBy: {
        _id: row.created_by_id,
        id: row.created_by_id,
        name: row.created_by_name,
        email: row.created_by_email
      },
      assignedGroups: row.assigned_groups?.filter(g => g._id !== null) || [],
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  },

  // Get assignments for specific groups (NESTED STRUCTURE)
  findByGroup: async (groupId) => {
    const result = await pool.query(`
      SELECT DISTINCT 
        a.*, 
        u.id as created_by_id,
        u.name as created_by_name,
        u.email as created_by_email
      FROM assignments a
      LEFT JOIN users u ON a.created_by = u.id
      LEFT JOIN assignment_groups ag ON a.id = ag.assignment_id
      WHERE a.assigned_to = 'all' OR (a.assigned_to = 'specific' AND ag.group_id = $1)
      ORDER BY a.created_at DESC
    `, [groupId]);
    
    return result.rows.map(row => ({
      _id: row.id,
      id: row.id,
      title: row.title,
      description: row.description,
      dueDate: row.due_date,
      oneDriveLink: row.one_drive_link,
      assignedTo: row.assigned_to,
      createdBy: {
        _id: row.created_by_id,
        id: row.created_by_id,
        name: row.created_by_name,
        email: row.created_by_email
      },
      createdAt: row.created_at
    }));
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
      return await Assignment.findById(assignmentId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  // Get assignment with groups
  findWithGroups: async (assignmentId) => {
    return await Assignment.findById(assignmentId);
  }
};

module.exports = Assignment;