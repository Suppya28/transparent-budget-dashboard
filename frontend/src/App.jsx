import { useState, useEffect } from 'react';
import api from './services/api';
import Login from './pages/Login';
import {
  LogOut,
  Plus,
  FolderKanban,
  Wallet,
  TrendingUp,
  Receipt,
  CheckCircle,
  XCircle,
  Trash2,
  Pencil,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user')) || null;
    } catch {
      return null;
    }
  });

  // Projects state
  const [projects, setProjects] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [totalBudget, setTotalBudget] = useState('');
  const [editingProjectId, setEditingProjectId] = useState(null);
  const [memberEmails, setMemberEmails] = useState({});

  // Expenses state
  const [expenses, setExpenses] = useState([]);
  const [expProject, setExpProject] = useState('');
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState('Equipment');
  const [editingExpenseId, setEditingExpenseId] = useState(null);

  const isManager = user?.role === 'manager' || user?.role === 'admin';

  const fetchData = async () => {
    try {
      const [projRes, expRes] = await Promise.all([
        api.get('/projects'),
        api.get('/expenses'),
      ]);
      setProjects(projRes.data);
      setExpenses(expRes.data);
      if (projRes.data.length > 0 && !expProject) {
        setExpProject(projRes.data[0]._id);
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    }
  };

  useEffect(() => {
    if (user) fetchData();
  }, [user]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setProjects([]);
    setExpenses([]);
  };

  // --- PROJECT HANDLERS (Manager Only) ---
  const handleSaveProject = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name,
        description,
        totalBudget: Number(totalBudget),
      };

      if (editingProjectId) {
        await api.put(`/projects/${editingProjectId}`, payload);
        setEditingProjectId(null);
      } else {
        await api.post('/projects', payload);
      }

      setName('');
      setDescription('');
      setTotalBudget('');
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not save project');
    }
  };

  const handleEditProject = (project) => {
    setEditingProjectId(project._id);
    setName(project.name);
    setDescription(project.description || '');
    setTotalBudget(project.totalBudget);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteProject = async (id) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return;
    try {
      await api.delete(`/projects/${id}`);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not delete project');
    }
  };

  const handleAddMember = async (projectId) => {
    const email = memberEmails[projectId];
    if (!email) return;
    try {
      await api.post(`/projects/${projectId}/members`, { email });
      setMemberEmails((prev) => ({ ...prev, [projectId]: '' }));
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not add team member');
    }
  };

  const handleProjectStatus = async (id, status) => {
    try {
      await api.patch(`/projects/${id}/status`, { status });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update project status');
    }
  };

  // --- EXPENSE HANDLERS ---
  const handleSaveExpense = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        project: expProject,
        title: expTitle,
        amount: Number(expAmount),
        category: expCategory,
      };

      if (editingExpenseId) {
        await api.put(`/expenses/${editingExpenseId}`, payload);
        setEditingExpenseId(null);
      } else {
        await api.post('/expenses', payload);
      }

      setExpTitle('');
      setExpAmount('');
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not save expense');
    }
  };

  const handleEditExpense = (exp) => {
    setEditingExpenseId(exp._id);
    setExpProject(exp.project?._id || exp.project || '');
    setExpTitle(exp.title);
    setExpAmount(exp.amount);
    setExpCategory(exp.category || 'Equipment');
  };

  const handleDeleteExpense = async (id) => {
    if (!window.confirm('Delete this expense?')) return;
    try {
      await api.delete(`/expenses/${id}`);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not delete expense');
    }
  };

  const handleExpenseAction = async (id, status) => {
    let rejectionReason = '';
    if (status === 'rejected') {
      rejectionReason = window.prompt('Enter rejection reason:');
      if (!rejectionReason) return;
    }

    try {
      await api.patch(`/expenses/${id}/status`, { status, rejectionReason });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed');
    }
  };

  // --- LOGIN / REGISTER SCREEN ---
  if (!user) {
    return <Login onLogin={(loggedInUser) => setUser(loggedInUser)} />;
  }

  // --- DASHBOARD SCREEN ---
  const totalBudgetAll = projects.reduce((sum, p) => sum + (p.totalBudget || 0), 0);
  const totalApprovedAll = projects.reduce((sum, p) => sum + (p.approvedExpenses || 0), 0);

  const chartData = projects.map((p) => ({
    name: p.name.length > 15 ? p.name.slice(0, 15) + '…' : p.name,
    Budget: p.totalBudget || 0,
    Approved: p.approvedExpenses || 0,
  }));

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Transparent Budget Dashboard</h1>
          <p className="text-xs text-slate-500">
            Logged in as <span className="font-semibold">{user.name}</span> (
            <span className="capitalize">{user.role}</span>)
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-sm text-slate-600 hover:text-red-600 font-medium"
        >
          <LogOut size={16} /> Logout
        </button>
      </header>

      <main className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 flex items-center gap-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
              <FolderKanban size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-500">Total Projects</p>
              <p className="text-2xl font-bold text-slate-800">{projects.length}</p>
            </div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200 flex items-center gap-4">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
              <Wallet size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-500">Total Approved Budget</p>
              <p className="text-2xl font-bold text-slate-800">
                ₹{totalBudgetAll.toLocaleString()}
              </p>
            </div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200 flex items-center gap-4">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
              <TrendingUp size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-500">Approved Expenses</p>
              <p className="text-2xl font-bold text-slate-800">
                ₹{totalApprovedAll.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        {/* Budget vs Approved Expenses Chart */}
        {chartData.length > 0 && (
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <h2 className="text-base font-semibold text-slate-800 mb-4">
              Budget vs. Approved Expenses
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
                  <Legend />
                  <Bar dataKey="Budget" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Approved" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Create / Edit Project Form (Manager Only) */}
        {isManager && (
          <form
            onSubmit={handleSaveProject}
            className="bg-white p-5 rounded-xl border border-slate-200"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-800 flex items-center gap-2">
                <Plus size={18} /> {editingProjectId ? 'Edit Project' : 'Add New Project'}
              </h2>
              {editingProjectId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingProjectId(null);
                    setName('');
                    setDescription('');
                    setTotalBudget('');
                  }}
                  className="text-xs text-slate-500 hover:text-slate-700 underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input
                type="text"
                placeholder="Project Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                required
              />
              <input
                type="text"
                placeholder="Short Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Total Budget (₹)"
                value={totalBudget}
                onChange={(e) => setTotalBudget(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                required
              />
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg px-4 py-2"
              >
                {editingProjectId ? 'Update Project' : 'Create Project'}
              </button>
            </div>
          </form>
        )}

        {/* Projects List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((project) => {
            const approved = project.approvedExpenses || 0;
            const remaining =
              project.remainingBudget ?? (project.totalBudget || 0) - approved;
            const utilization = project.budgetUtilization || 0;

            return (
              <div
                key={project._id}
                className="bg-white p-5 rounded-xl border border-slate-200 space-y-3"
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h3 className="font-bold text-slate-800 text-lg">{project.name}</h3>
                    <p className="text-sm text-slate-500">
                      {project.description || 'No description'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 capitalize">
                      {project.status || 'active'}
                    </span>
                    {isManager && (
                      <>
                        <button
                          onClick={() => handleEditProject(project)}
                          title="Edit Project"
                          className="p-1.5 text-slate-500 hover:text-blue-600 rounded-md hover:bg-blue-50"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => handleDeleteProject(project._id)}
                          title="Delete Project"
                          className="p-1.5 text-slate-500 hover:text-red-600 rounded-md hover:bg-red-50"
                        >
                          <Trash2 size={15} />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {isManager && project.status === 'pending' && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => handleProjectStatus(project._id, 'approved')}
                      className="flex items-center gap-1 text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-md font-medium"
                    >
                      <CheckCircle size={14} /> Approve Project
                    </button>
                    <button
                      onClick={() => handleProjectStatus(project._id, 'rejected')}
                      className="flex items-center gap-1 text-xs bg-red-50 hover:bg-red-100 text-red-700 px-2.5 py-1 rounded-md font-medium"
                    >
                      <XCircle size={14} /> Reject Project
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2 text-sm pt-2 border-t border-slate-100">
                  <div>
                    <p className="text-slate-400 text-xs">Budget</p>
                    <p className="font-semibold text-slate-700">
                      ₹{(project.totalBudget || 0).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs">Approved</p>
                    <p className="font-semibold text-emerald-600">
                      ₹{approved.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs">Remaining</p>
                    <p className="font-semibold text-slate-700">
                      ₹{remaining.toLocaleString()}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>Budget Utilization</span>
                    <span>{utilization}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full ${
                        utilization > 85 ? 'bg-red-500' : 'bg-blue-600'
                      }`}
                      style={{ width: `${Math.min(utilization, 100)}%` }}
                    />
                  </div>
                </div>

                {/* Team Members Section */}
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <p className="text-xs font-medium text-slate-500">
                    Team Members:{' '}
                    {project.members?.length > 0
                      ? project.members.map((m) => m.email).join(', ')
                      : 'None added yet'}
                  </p>

                  {isManager && (
                    <div className="flex gap-2">
                      <input
                        type="email"
                        placeholder="Add member by email"
                        value={memberEmails[project._id] || ''}
                        onChange={(e) =>
                          setMemberEmails((prev) => ({
                            ...prev,
                            [project._id]: e.target.value,
                          }))
                        }
                        className="flex-1 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddMember(project._id)}
                        className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-medium px-3 py-1.5 rounded-lg"
                      >
                        Add Member
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Submit / Edit Expense Form (Both Manager & Team Member) */}
        {projects.length > 0 && (
          <form
            onSubmit={handleSaveExpense}
            className="bg-white p-5 rounded-xl border border-slate-200"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-800 flex items-center gap-2">
                <Receipt size={18} />{' '}
                {editingExpenseId ? 'Edit Expense' : 'Submit Expense Request'}
              </h2>
              {editingExpenseId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingExpenseId(null);
                    setExpTitle('');
                    setExpAmount('');
                  }}
                  className="text-xs text-slate-500 hover:text-slate-700 underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <select
                value={expProject}
                onChange={(e) => setExpProject(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                required
              >
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Expense Title (e.g. Sensors)"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                required
              />
              <input
                type="number"
                placeholder="Amount (₹)"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                required
              />
              <select
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
              >
                <option value="Equipment">Equipment</option>
                <option value="Development">Development</option>
                <option value="Infrastructure">Infrastructure</option>
                <option value="Transportation">Transportation</option>
                <option value="Marketing">Marketing</option>
                <option value="Miscellaneous">Miscellaneous</option>
              </select>
              <button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg px-4 py-2"
              >
                {editingExpenseId ? 'Update Expense' : 'Submit Expense'}
              </button>
            </div>
          </form>
        )}

        {/* Expenses Table */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 overflow-x-auto">
          <h2 className="text-base font-semibold text-slate-800 mb-4">Expense Requests</h2>
          {expenses.length === 0 ? (
            <p className="text-sm text-slate-400">No expenses submitted yet.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4">Title</th>
                  <th className="py-2 pr-4">Project</th>
                  <th className="py-2 pr-4">Category</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Status</th>
                  {isManager && <th className="py-2">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {expenses.map((exp) => (
                  <tr key={exp._id} className="border-b border-slate-100">
                    <td className="py-3 pr-4 font-medium text-slate-800">
                      {exp.title}
                      {exp.rejectionReason && (
                        <p className="text-xs text-red-500 font-normal">
                          Reason: {exp.rejectionReason}
                        </p>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">
                      {exp.project?.name || 'N/A'}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{exp.category}</td>
                    <td className="py-3 pr-4 font-semibold text-slate-800">
                      ₹{(exp.amount || 0).toLocaleString()}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`text-xs font-medium px-2.5 py-1 rounded-full capitalize ${
                          exp.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : exp.status === 'rejected'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {exp.status}
                      </span>
                    </td>
                    {isManager && (
                      <td className="py-3">
                        <div className="flex items-center gap-2">
                          {exp.status === 'pending' && (
                            <>
                              <button
                                onClick={() => handleExpenseAction(exp._id, 'approved')}
                                className="flex items-center gap-1 text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-md font-medium"
                              >
                                <CheckCircle size={14} /> Approve
                              </button>
                              <button
                                onClick={() => handleExpenseAction(exp._id, 'rejected')}
                                className="flex items-center gap-1 text-xs bg-red-50 hover:bg-red-100 text-red-700 px-2.5 py-1 rounded-md font-medium"
                              >
                                <XCircle size={14} /> Reject
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => handleEditExpense(exp)}
                            title="Edit Expense"
                            className="p-1.5 text-slate-500 hover:text-blue-600 rounded-md hover:bg-blue-50"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => handleDeleteExpense(exp._id)}
                            title="Delete Expense"
                            className="p-1.5 text-slate-500 hover:text-red-600 rounded-md hover:bg-red-50"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}