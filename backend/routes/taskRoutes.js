const express = require('express');
const Task = require('../models/Task');
const Project = require('../models/Project');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// POST /api/tasks (Create task or milestone - Admin & Manager only)
router.post('/', protect, authorize('admin', 'manager'), async (req, res) => {
  try {
    const { project, title, description, assignedTo, priority, dueDate, isMilestone } = req.body;

    if (!project || !title) {
      return res.status(400).json({ message: 'Project and task title are required' });
    }

    const projectExists = await Project.findById(project);
    if (!projectExists) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const task = await Task.create({
      project,
      title,
      description: description || '',
      assignedTo: assignedTo || null,
      priority: priority || 'Medium',
      dueDate: dueDate || null,
      isMilestone: Boolean(isMilestone),
    });

    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/tasks (All logged-in users, including read-only Sponsors)
router.get('/', protect, async (req, res) => {
  try {
    const filter = req.query.project ? { project: req.query.project } : {};
    const tasks = await Task.find(filter)
      .populate('project', 'name')
      .populate('assignedTo', 'name email')
      .sort({ dueDate: 1, createdAt: -1 });

    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PATCH /api/tasks/:id/status (Admin, Manager, and Team Member only — blocked for Sponsor)
router.patch('/:id/status', protect, authorize('admin', 'manager', 'member'), async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['To Do', 'In Progress', 'Under Review', 'Completed'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid task status' });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    task.status = status;
    await task.save();

    res.json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;