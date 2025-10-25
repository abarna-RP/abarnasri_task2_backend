const express = require('express');
const Submission = require('../models/Submission');
const Group = require('../models/Group');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Create or update submission
router.post('/', auth, async (req, res) => {
  try {
    const { assignmentId, groupId, submissionLink } = req.body;

    // Check if user is group member
    const isMember = await Group.isGroupMember(groupId, req.user.id);
    if (!isMember) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Check if submission already exists
    const exists = await Submission.exists(assignmentId, groupId);
    let submission;

    if (exists) {
      // Update existing submission - we'll need to implement update method
      // For now, we'll handle this in the frontend by preventing duplicate submissions
      return res.status(400).json({ message: 'Submission already exists for this assignment' });
    } else {
      // Create new submission
      submission = await Submission.create({
        assignmentId,
        groupId,
        submittedBy: req.user.id,
        submissionLink
      });
    }

    res.json(submission);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Final confirmation (step 2)
router.post('/:id/confirm', auth, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id);

    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    // Check if user is from the same group
    const isMember = await Group.isGroupMember(submission.group_id, req.user.id);
    if (!isMember) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const confirmedSubmission = await Submission.confirm(req.params.id);
    res.json(confirmedSubmission);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get submissions for a group
router.get('/group/:groupId', auth, async (req, res) => {
  try {
    const submissions = await Submission.findByGroupId(req.params.groupId);
    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get all submissions (for professor)
router.get('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'professor') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const submissions = await Submission.findAll();
    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;