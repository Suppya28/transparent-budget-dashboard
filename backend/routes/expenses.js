const express = require('express');
const Expense = require('../models/Expense');
const { verifyToken, isManager } = require('../middleware/auth');

const router = express.Router();

// View all expenses (Manager & Member)
router.get('/', verifyToken, async (req, res) => {
  const expenses = await Expense.find().sort({ createdAt: -1 });
  res.json(expenses);
});

// Add new expense (Manager & Member)
router.post('/', verifyToken, async (req, res) => {
  const expense = await Expense.create({
    ...req.body,
    submittedBy: req.user.name,
    status: req.user.role === 'manager' ? 'approved' : 'pending'
  });
  res.status(201).json(expense);
});

// Approve or Reject expense (Manager ONLY)
router.patch('/:id/status', verifyToken, isManager, async (req, res) => {
  const { status } = req.body; // 'approved' or 'rejected'
  const updated = await Expense.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true }
  );
  res.json(updated);
});

// Update expense (Manager ONLY)
router.put('/:id', verifyToken, isManager, async (req, res) => {
  const updated = await Expense.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(updated);
});

// Delete expense (Manager ONLY)
router.delete('/:id', verifyToken, isManager, async (req, res) => {
  await Expense.findByIdAndDelete(req.params.id);
  res.json({ message: 'Expense deleted' });
});

module.exports = router;