const express = require('express');
const Assignment = require('../models/Assignment');
const Group = require('../models/Group');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Create assignment (professor only)
router.post('/', auth, requireRole('professor'), async (req, res) => {
  try {
    const { title, description, dueDate, oneDriveLink, assignedTo, assignedGroups } = req.body;

    const assignment = await Assignment.create({
      title,
      description,
      dueDate,
      oneDriveLink,
      createdBy: req.user.id,
      assignedTo
    });

    // Add groups if assigned to specific groups
    if (assignedTo === 'specific' && assignedGroups && assignedGroups.length > 0) {
      await Assignment.addGroups(assignment.id, assignedGroups);
    }

    res.status(201).json(assignment);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get all assignments
router.get('/', auth, async (req, res) => {
  try {
    let assignments;

    if (req.user.role === 'professor') {
      // Professors see all assignments they created
      assignments = await Assignment.findAll();
      assignments = assignments.filter(assignment => assignment.created_by === req.user.id);
    } else {
      // Students see all assignments
      assignments = await Assignment.findAll();
    }

    res.json(assignments);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get assignment by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);

    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    res.json(assignment);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;