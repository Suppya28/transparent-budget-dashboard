import { useState, useEffect } from 'react';
import api from './services/api';
import {
  LogOut,
  Plus,
  FolderKanban,
  Wallet,
  TrendingUp,
  Receipt,
  CheckCircle,
  XCircle,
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
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')) || null);
  const [email, setEmail] = useState('admin@test.com');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');

  // Projects state
  const [projects, setProjects] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [totalBudget, setTotalBudget] = useState('');

  // Expenses state
  const [expenses, setExpenses] = useState([]);
  const [expProject, setExpProject] = useState('');
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState('Equipment');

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

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const { data } = await api.post('/auth/login', { email, password });
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data));
      setUser(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setProjects([]);
    setExpenses([]);
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    try {
      await api.post('/projects', {
        name,
        description,
        totalBudget: Number(totalBudget),
      });
      setName('');
      setDescription('');
      setTotalBudget('');
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not create project');
    }
  };

  const handleSubmitExpense = async (e) => {
    e.preventDefault();
    try {
      await api.post('/expenses', {
        project: expProject,
        title: expTitle,
        amount: Number(expAmount),
        category: expCategory,
      });
      setExpTitle('');
      setExpAmount('');
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not submit expense');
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

  // --- LOGIN SCREEN ---
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-xl shadow-md w-full max-w-md">
          <h1 className="text-2xl font-bold text-slate-800 mb-2">Transparent Budget</h1>
          <p className="text-sm text-slate-500 mb-6">Sign in to manage projects & budgets</p>

          {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-4">{error}</div>}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition"
            >
              Sign In
            </button>
          </form>
        </div>
      </div>
    );
  }

  // --- DASHBOARD SCREEN ---
  const totalBudgetAll = projects.reduce((sum, p) => sum + p.totalBudget, 0);
  const totalApprovedAll = projects.reduce((sum, p) => sum + (p.approvedExpenses || 0), 0);

  const chartData = projects.map((p) => ({
    name: p.name.length > 15 ? p.name.slice(0, 15) + '…' : p.name,
    Budget: p.totalBudget,
    Approved: p.approvedExpenses || 0,
  }));

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Transparent Budget Dashboard</h1>
          <p className="text-xs text-slate-500">
            Logged in as <span className="font-semibold">{user.name}</span> ({user.role})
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
            <div className="p-3 bg-blue-50 text-blue-600 rounded-lg"><FolderKanban size={24} /></div>
            <div>
              <p className="text-sm text-slate-500">Total Projects</p>
              <p className="text-2xl font-bold text-slate-800">{projects.length}</p>
            </div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200 flex items-center gap-4">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg"><Wallet size={24} /></div>
            <div>
              <p className="text-sm text-slate-500">Total Approved Budget</p>
              <p className="text-2xl font-bold text-slate-800">₹{totalBudgetAll.toLocaleString()}</p>
            </div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200 flex items-center gap-4">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-lg"><TrendingUp size={24} /></div>
            <div>
              <p className="text-sm text-slate-500">Approved Expenses</p>
              <p className="text-2xl font-bold text-slate-800">₹{totalApprovedAll.toLocaleString()}</p>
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

        {/* Create Project Form (Admin & Manager only) */}
        {(user.role === 'admin' || user.role === 'manager') && (
          <form onSubmit={handleCreateProject} className="bg-white p-5 rounded-xl border border-slate-200">
            <h2 className="text-base font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Plus size={18} /> Add New Project
            </h2>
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
                Create Project
              </button>
            </div>
          </form>
        )}

        {/* Projects List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((project) => (
            <div key={project._id} className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-slate-800 text-lg">{project.name}</h3>
                  <p className="text-sm text-slate-500">{project.description || 'No description'}</p>
                </div>
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
                  {project.status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-sm pt-2 border-t border-slate-100">
                <div>
                  <p className="text-slate-400 text-xs">Budget</p>
                  <p className="font-semibold text-slate-700">₹{project.totalBudget.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Approved</p>
                  <p className="font-semibold text-emerald-600">₹{project.approvedExpenses.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Remaining</p>
                  <p className="font-semibold text-slate-700">₹{project.remainingBudget.toLocaleString()}</p>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>Budget Utilization</span>
                  <span>{project.budgetUtilization}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      project.budgetUtilization > 85 ? 'bg-red-500' : 'bg-blue-600'
                    }`}
                    style={{ width: `${Math.min(project.budgetUtilization, 100)}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Submit Expense Form */}
        {projects.length > 0 && (
          <form onSubmit={handleSubmitExpense} className="bg-white p-5 rounded-xl border border-slate-200">
            <h2 className="text-base font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Receipt size={18} /> Submit Expense Request
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <select
                value={expProject}
                onChange={(e) => setExpProject(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                required
              >
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>{p.name}</option>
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
                Submit Expense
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
                  {(user.role === 'admin' || user.role === 'manager') && (
                    <th className="py-2">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {expenses.map((exp) => (
                  <tr key={exp._id} className="border-b border-slate-100">
                    <td className="py-3 pr-4 font-medium text-slate-800">
                      {exp.title}
                      {exp.rejectionReason && (
                        <p className="text-xs text-red-500 font-normal">Reason: {exp.rejectionReason}</p>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{exp.project?.name || 'N/A'}</td>
                    <td className="py-3 pr-4 text-slate-600">{exp.category}</td>
                    <td className="py-3 pr-4 font-semibold text-slate-800">₹{exp.amount.toLocaleString()}</td>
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
                    {(user.role === 'admin' || user.role === 'manager') && (
                      <td className="py-3">
                        {exp.status === 'pending' ? (
                          <div className="flex items-center gap-2">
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
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Processed</span>
                        )}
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