const express = require('express');
const Project = require('../models/Project');
const Expense = require('../models/Expense');
const User = require('../models/User');
const { verifyToken, isManager } = require('../middleware/auth');

const router = express.Router();

// GET projects for the logged-in user only
router.get('/', verifyToken, async (req, res) => {
  try {
    const query =
      req.user.role === 'manager' || req.user.role === 'admin'
        ? { manager: req.user.id }
        : { members: req.user.id };

    const projects = await Project.find(query)
      .populate('members', 'name email')
      .sort({ createdAt: -1 });

    // Attach approvedExpenses, remainingBudget, and budgetUtilization
    const enriched = await Promise.all(
      projects.map(async (proj) => {
        const approvedList = await Expense.find({
          project: proj._id,
          status: 'approved',
        });
        const approvedExpenses = approvedList.reduce((sum, e) => sum + e.amount, 0);
        const remainingBudget = proj.totalBudget - approvedExpenses;
        const budgetUtilization =
          proj.totalBudget > 0
            ? Math.round((approvedExpenses / proj.totalBudget) * 100)
            : 0;

        return {
          ...proj.toObject(),
          approvedExpenses,
          remainingBudget,
          budgetUtilization,
        };
      })
    );

    res.json(enriched);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load projects', error: err.message });
  }
});

// CREATE project (Manager only)
router.post('/', verifyToken, isManager, async (req, res) => {
  try {
    const { name, description, totalBudget } = req.body;
    const project = await Project.create({
      name,
      description,
      totalBudget: Number(totalBudget),
      status: 'approved',
      manager: req.user.id,
      members: [],
    });
    res.status(201).json(project);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ADD team member to project by email (Manager only)
router.post('/:id/members', verifyToken, isManager, async (req, res) => {
  try {
    const { email } = req.body;
    const member = await User.findOne({ email: email.trim().toLowerCase() });
    if (!member) {
      return res.status(404).json({ message: 'No registered user found with that email.' });
    }

    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, manager: req.user.id },
      { $addToSet: { members: member._id } },
      { new: true }
    ).populate('members', 'name email');

    if (!project) {
      return res.status(404).json({ message: 'Project not found or unauthorized.' });
    }

    res.json(project);
  } catch (err) {
    res.status(500).json({ message: 'Failed to add member', error: err.message });
  }
});

// UPDATE project (Manager only)
router.put('/:id', verifyToken, isManager, async (req, res) => {
  try {
    const updated = await Project.findOneAndUpdate(
      { _id: req.params.id, manager: req.user.id },
      {
        name: req.body.name,
        description: req.body.description,
        totalBudget: Number(req.body.totalBudget),
      },
      { new: true }
    );
    if (!updated) return res.status(404).json({ message: 'Project not found.' });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// UPDATE project status (Manager only)
router.patch('/:id/status', verifyToken, isManager, async (req, res) => {
  try {
    const updated = await Project.findOneAndUpdate(
      { _id: req.params.id, manager: req.user.id },
      { status: req.body.status },
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE project and its expenses (Manager only)
router.delete('/:id', verifyToken, isManager, async (req, res) => {
  try {
    const deleted = await Project.findOneAndDelete({
      _id: req.params.id,
      manager: req.user.id,
    });
    if (!deleted) return res.status(404).json({ message: 'Project not found.' });

    await Expense.deleteMany({ project: req.params.id });
    res.json({ message: 'Project and its expenses deleted.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete project', error: err.message });
  }
});

module.exports = router;