const express = require('express');
const Group = require('../models/Group');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Create a new group
router.post('/', auth, async (req, res) => {
  try {
    const { name, description } = req.body;

    const group = await Group.create({
      name,
      description,
      createdBy: req.user.id
    });

    res.status(201).json(group);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get all groups for the current user
router.get('/', auth, async (req, res) => {
  try {
    const groups = await Group.findByUserId(req.user.id);
    res.json(groups);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Add member to group
router.post('/:groupId/members', auth, async (req, res) => {
  try {
    const { email } = req.body;

    // Check if user is group creator
    const isCreator = await Group.isGroupCreator(req.params.groupId, req.user.id);
    if (!isCreator) {
      return res.status(403).json({ message: 'Only group creator can add members' });
    }

    // Find user by email
    const userToAdd = await User.findByEmail(email);
    if (!userToAdd) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if user is already a member
    const isMember = await Group.isGroupMember(req.params.groupId, userToAdd.id);
    if (isMember) {
      return res.status(400).json({ message: 'User is already a member of this group' });
    }

    // Add user to group
    await Group.addMember(req.params.groupId, userToAdd.id);

    // Get updated group
    const group = await Group.findById(req.params.groupId);
    res.json(group);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;