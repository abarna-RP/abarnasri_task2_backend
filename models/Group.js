const { pool } = require('../config/database');

// Group model for PostgreSQL
const Group = {
  // Create new group
  create: async (groupData) => {
    const { name, description, createdBy } = groupData;
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Create group
      const groupResult = await client.query(
        `INSERT INTO groups (name, description, created_by) 
         VALUES ($1, $2, $3) RETURNING *`,
        [name, description, createdBy]
      );
      
      const group = groupResult.rows[0];
      
      // Add creator as first member
      await client.query(
        `INSERT INTO group_members (group_id, user_id) 
         VALUES ($1, $2)`,
        [group.id, createdBy]
      );
      
      await client.query('COMMIT');
      
      // Get group with members
      return await Group.findById(group.id);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  // Get all groups with members and creator info
  findAll: async () => {
    const result = await pool.query(`
      SELECT 
        g.*,
        u.name as created_by_name,
        u.email as created_by_email,
        COUNT(gm.user_id) as member_count,
        ARRAY_AGG(
          JSON_BUILD_OBJECT(
            'id', gm_user.id,
            'name', gm_user.name,
            'email', gm_user.email,
            'student_id', gm_user.student_id
          )
        ) as members
      FROM groups g
      LEFT JOIN users u ON g.created_by = u.id
      LEFT JOIN group_members gm ON g.id = gm.group_id
      LEFT JOIN users gm_user ON gm.user_id = gm_user.id
      GROUP BY g.id, u.id
      ORDER BY g.created_at DESC
    `);
    return result.rows;
  },

  // Find group by ID with members
  findById: async (id) => {
    const result = await pool.query(`
      SELECT 
        g.*,
        u.name as created_by_name,
        u.email as created_by_email,
        ARRAY_AGG(
          JSON_BUILD_OBJECT(
            'id', gm_user.id,
            'name', gm_user.name,
            'email', gm_user.email,
            'student_id', gm_user.student_id
          )
        ) as members
      FROM groups g
      LEFT JOIN users u ON g.created_by = u.id
      LEFT JOIN group_members gm ON g.id = gm.group_id
      LEFT JOIN users gm_user ON gm.user_id = gm_user.id
      WHERE g.id = $1
      GROUP BY g.id, u.id
    `, [id]);
    return result.rows[0];
  },

  // Find groups by user ID (groups where user is a member)
  findByUserId: async (userId) => {
    const result = await pool.query(`
      SELECT 
        g.*,
        u.name as created_by_name,
        COUNT(gm.user_id) as member_count
      FROM groups g
      LEFT JOIN users u ON g.created_by = u.id
      LEFT JOIN group_members gm ON g.id = gm.group_id
      WHERE g.id IN (SELECT group_id FROM group_members WHERE user_id = $1)
      GROUP BY g.id, u.id
      ORDER BY g.created_at DESC
    `, [userId]);
    return result.rows;
  },

  // Add member to group
  addMember: async (groupId, userId) => {
    try {
      const result = await pool.query(
        `INSERT INTO group_members (group_id, user_id) 
         VALUES ($1, $2) 
         ON CONFLICT (group_id, user_id) DO NOTHING
         RETURNING *`,
        [groupId, userId]
      );
      
      return result.rows[0];
    } catch (error) {
      throw error;
    }
  },

  // Find user by email for adding to group
  findUserByEmail: async (email) => {
    const result = await pool.query(
      'SELECT id, name, email, student_id FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0];
  },

  // Check if user is group creator
  isGroupCreator: async (groupId, userId) => {
    const result = await pool.query(
      'SELECT id FROM groups WHERE id = $1 AND created_by = $2',
      [groupId, userId]
    );
    return result.rows.length > 0;
  },

  // Check if user is group member
  isGroupMember: async (groupId, userId) => {
    const result = await pool.query(
      'SELECT id FROM group_members WHERE group_id = $1 AND user_id = $2',
      [groupId, userId]
    );
    return result.rows.length > 0;
  },

  // Get group members
  getMembers: async (groupId) => {
    const result = await pool.query(`
      SELECT u.id, u.name, u.email, u.student_id, u.role
      FROM group_members gm
      JOIN users u ON gm.user_id = u.id
      WHERE gm.group_id = $1
      ORDER BY u.name
    `, [groupId]);
    return result.rows;
  }
};

module.exports = Group;