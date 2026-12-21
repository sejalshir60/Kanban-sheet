import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import Column from '../components/Column.jsx';
import TaskModal from '../components/TaskModal.jsx';

const COLUMNS = [
  { key: 'todo', title: 'To Do' },
  { key: 'in-progress', title: 'In Progress' },
  { key: 'done', title: 'Done' },
];

const EMPTY_STATS = { todo: 0, 'in-progress': 0, done: 0, total: 0, overdue: 0 };

export default function Board() {
  const { user, logout } = useAuth();

  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // searchInput updates on every keystroke; filters.search is the debounced value sent to the API
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({ search: '', priority: '', sort: 'newest' });

  // modal: null (closed) or { task, status }
  const [modal, setModal] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setFilters((f) => ({ ...f, search: searchInput.trim() })), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadStats = useCallback(async () => {
    const res = await api.get('/tasks/stats');
    setStats(res.data.stats);
  }, []);

  const loadTasks = useCallback(async () => {
    try {
      setError('');
      const params = { sort: filters.sort };
      if (filters.search) params.search = filters.search;
      if (filters.priority) params.priority = filters.priority;

      const [taskRes] = await Promise.all([api.get('/tasks', { params }), loadStats()]);
      setTasks(taskRes.data.tasks);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters, loadStats]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  // Move a card: update the screen immediately, then tell the server.
  // If the server says no, put the card back and show why.
  const moveTask = async (id, status) => {
    const current = tasks.find((t) => t._id === id);
    if (!current || current.status === status) return;

    const previous = tasks;
    setTasks(tasks.map((t) => (t._id === id ? { ...t, status } : t)));
    setError('');

    try {
      await api.patch(`/tasks/${id}/status`, { status });
      await loadStats();
    } catch (err) {
      setTasks(previous);
      setError(getErrorMessage(err));
    }
  };

  // Throws on failure so the modal can show the message and stay open
  const saveTask = async (payload) => {
    if (modal.task) await api.put(`/tasks/${modal.task._id}`, payload);
    else await api.post('/tasks', payload);
    setModal(null);
    await loadTasks();
  };

  const deleteTask = async (task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    try {
      await api.delete(`/tasks/${task._id}`);
      await loadTasks();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const hasFilters = filters.search || filters.priority;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">▦</span> TaskBoard
        </div>
        <div className="topbar-right">
          <span className="muted hide-sm">Hi, {user.name}</span>
          <button className="btn" onClick={logout}>Log out</button>
        </div>
      </header>

      <main className="content">
        <div className="stats" aria-label="Task summary">
          <div className="stat"><strong>{stats.total}</strong> total</div>
          <div className="stat"><strong>{stats['in-progress']}</strong> in progress</div>
          <div className="stat"><strong>{stats.done}</strong> done</div>
          <div className={`stat ${stats.overdue ? 'warn' : ''}`}><strong>{stats.overdue}</strong> overdue</div>
        </div>

        <div className="toolbar">
          <input
            type="search"
            placeholder="Search tasks by title…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search tasks"
          />
          <select value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value })} aria-label="Filter by priority">
            <option value="">All priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })} aria-label="Sort tasks">
            <option value="newest">Newest first</option>
            <option value="dueDate">Due date</option>
            <option value="priority">Priority</option>
          </select>
          <button className="btn primary" onClick={() => setModal({ task: null, status: 'todo' })}>＋ New task</button>
        </div>

        {error && <div className="alert" role="alert">{error}</div>}

        {loading ? (
          <p className="muted center">Loading your board…</p>
        ) : (
          <>
            {hasFilters && tasks.length === 0 && (
              <p className="muted center">No tasks match your filters.</p>
            )}
            <div className="board">
              {COLUMNS.map((column) => (
                <Column
                  key={column.key}
                  column={column}
                  tasks={tasks.filter((t) => t.status === column.key)}
                  onDropTask={moveTask}
                  onAdd={(status) => setModal({ task: null, status })}
                  onEdit={(task) => setModal({ task, status: task.status })}
                  onDelete={deleteTask}
                  onMove={moveTask}
                />
              ))}
            </div>
          </>
        )}
      </main>

      {modal && (
        <TaskModal
          task={modal.task}
          defaultStatus={modal.status}
          onClose={() => setModal(null)}
          onSave={saveTask}
        />
      )}
    </div>
  );
}
