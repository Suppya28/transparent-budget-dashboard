const express = require('express');
const Project = require('../models/Project');
const Expense = require('../models/Expense');
const Task = require('../models/Task');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// POST /api/projects (Admin & Manager only)
router.post('/', protect, authorize('admin', 'manager'), async (req, res) => {
  try {
    const { name, description, totalBudget, teamMembers, status } = req.body;

    if (!name || totalBudget === undefined) {
      return res.status(400).json({ message: 'Project name and totalBudget are required' });
    }

    const project = await Project.create({
      name,
      description,
      totalBudget,
      manager: req.user._id,
      teamMembers: teamMembers || [],
      status: status || 'Active',
    });

    res.status(201).json(project);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/projects (All logged-in users, with live budget & task progress calculations)
router.get('/', protect, async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'manager') {
      filter = { manager: req.user._id };
    } else if (req.user.role === 'member') {
      filter = { teamMembers: req.user._id };
    }

    const projects = await Project.find(filter)
      .populate('manager', 'name email')
      .populate('teamMembers', 'name email');

    const projectsWithStats = await Promise.all(
      projects.map(async (project) => {
        const expenses = await Expense.find({ project: project._id });
        const tasks = await Task.find({ project: project._id });

        const approvedExpenses = expenses
          .filter((e) => e.status === 'approved')
          .reduce((sum, e) => sum + e.amount, 0);

        const pendingExpenses = expenses
          .filter((e) => e.status === 'pending')
          .reduce((sum, e) => sum + e.amount, 0);

        const remainingBudget = project.totalBudget - approvedExpenses;
        const budgetUtilization =
          project.totalBudget > 0
            ? Number(((approvedExpenses / project.totalBudget) * 100).toFixed(2))
            : 0;

        const totalTasks = tasks.length;
        const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
        const progressPercentage =
          totalTasks > 0 ? Number(((completedTasks / totalTasks) * 100).toFixed(2)) : 0;

        return {
          ...project.toObject(),
          approvedExpenses,
          pendingExpenses,
          remainingBudget,
          budgetUtilization,
          totalTasks,
          completedTasks,
          progressPercentage,
        };
      })
    );

    res.json(projectsWithStats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;