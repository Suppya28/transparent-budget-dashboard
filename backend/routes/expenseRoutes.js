const express = require('express');
const Expense = require('../models/Expense');
const Project = require('../models/Project');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// POST /api/expenses (Submit a new expense request)
// POST /api/expenses (Submit a new expense request)
router.post('/', protect, authorize('admin', 'manager', 'member'), async (req, res) => {
  try {
    const { project, title, amount, category } = req.body;

    if (!project || !title || !amount || amount <= 0) {
      return res.status(400).json({ message: 'Valid project, title, and positive amount are required' });
    }

    const projectExists = await Project.findById(project);
    if (!projectExists) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const expense = await Expense.create({
      project,
      submittedBy: req.user._id,
      title,
      amount,
      category: category || 'Miscellaneous',
      status: 'pending',
    });

    res.status(201).json(expense);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/expenses (List expenses)
router.get('/', protect, async (req, res) => {
  try {
    const filter = req.user.role === 'member' ? { submittedBy: req.user._id } : {};
    const expenses = await Expense.find(filter)
      .populate('project', 'name totalBudget')
      .populate('submittedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json(expenses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PATCH /api/expenses/:id/status (Approve or Reject - Admin & Manager only)
router.patch('/:id/status', protect, authorize('admin', 'manager'), async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: "Status must be 'approved' or 'rejected'" });
    }

    if (status === 'rejected' && !rejectionReason) {
      return res.status(400).json({ message: 'Rejection reason is required when rejecting an expense' });
    }

    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    if (expense.status !== 'pending') {
      return res.status(400).json({ message: `Expense is already ${expense.status}` });
    }

    // Check remaining budget before approving
    if (status === 'approved') {
      const project = await Project.findById(expense.project);
      const approvedList = await Expense.find({ project: expense.project, status: 'approved' });
      const totalApproved = approvedList.reduce((sum, e) => sum + e.amount, 0);

      if (totalApproved + expense.amount > project.totalBudget) {
        return res.status(400).json({
          message: 'Approving this expense would exceed the project total budget',
        });
      }
    }

    expense.status = status;
    expense.rejectionReason = status === 'rejected' ? rejectionReason : '';
    await expense.save();

    res.json(expense);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;