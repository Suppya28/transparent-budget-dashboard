const express = require('express');
const Expense = require('../models/Expense');
const Project = require('../models/Project');
const { verifyToken, isManager } = require('../middleware/auth');

const router = express.Router();

// GET expenses ONLY for projects this user belongs to
router.get('/', verifyToken, async (req, res) => {
  try {
    const projectQuery =
      req.user.role === 'manager' || req.user.role === 'admin'
        ? { manager: req.user.id }
        : { members: req.user.id };

    const userProjects = await Project.find(projectQuery).select('_id');
    const projectIds = userProjects.map((p) => p._id);

    const expenses = await Expense.find({ project: { $in: projectIds } })
      .populate('project', 'name')
      .sort({ createdAt: -1 });

    res.json(expenses);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load expenses', error: err.message });
  }
});

// ADD expense (Manager & assigned Team Member)
router.post('/', verifyToken, async (req, res) => {
  try {
    const { project, title, amount, category } = req.body;

    const expense = await Expense.create({
      project,
      title,
      amount: Number(amount),
      category,
      submittedBy: req.user.name,
      status:
        req.user.role === 'manager' || req.user.role === 'admin'
          ? 'approved'
          : 'pending',
    });

    res.status(201).json(expense);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// APPROVE / REJECT expense (Manager only)
router.patch('/:id/status', verifyToken, isManager, async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;
    const updated = await Expense.findByIdAndUpdate(
      req.params.id,
      { status, rejectionReason: rejectionReason || '' },
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// UPDATE expense (Manager only)
router.put('/:id', verifyToken, isManager, async (req, res) => {
  try {
    const updated = await Expense.findByIdAndUpdate(
      req.params.id,
      {
        project: req.body.project,
        title: req.body.title,
        amount: Number(req.body.amount),
        category: req.body.category,
      },
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE expense (Manager only)
router.delete('/:id', verifyToken, isManager, async (req, res) => {
  try {
    await Expense.findByIdAndDelete(req.params.id);
    res.json({ message: 'Expense deleted.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete expense', error: err.message });
  }
});

module.exports = router;