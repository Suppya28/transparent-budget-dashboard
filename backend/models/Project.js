const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String },
    totalBudget: { type: Number, required: true },
    manager: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    teamMembers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    status: {
      type: String,
      enum: ['Planning', 'Active', 'Completed'],
      default: 'Active',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Project', projectSchema);