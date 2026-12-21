import { useEffect, useState } from 'react';
import { getErrorMessage } from '../api';
import { toInputDate } from '../utils/date.js';

// Used for both creating (task = null) and editing a task
export default function TaskModal({ task, defaultStatus, onClose, onSave }) {
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    status: task?.status || defaultStatus || 'todo',
    priority: task?.priority || 'medium',
    dueDate: toInputDate(task?.dueDate),
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Close with the Escape key
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const title = form.title.trim();
    if (!title) return setError('Title is required');
    if (title.length > 100) return setError('Title must be at most 100 characters');
    if (form.description.length > 500) return setError('Description must be at most 500 characters');

    setSaving(true);
    try {
      await onSave({
        title,
        description: form.description.trim(),
        status: form.status,
        priority: form.priority,
        dueDate: form.dueDate || null, // empty input means "no due date"
      });
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={onSubmit} role="dialog" aria-modal="true" aria-label={task ? 'Edit task' : 'New task'} noValidate>
        <h2>{task ? 'Edit task' : 'New task'}</h2>

        {error && <div className="alert" role="alert">{error}</div>}

        <label>
          Title
          <input name="title" value={form.title} onChange={onChange} maxLength={100} autoFocus required />
        </label>

        <label>
          Description <span className="muted">(optional)</span>
          <textarea name="description" value={form.description} onChange={onChange} rows={3} maxLength={500} />
        </label>

        <div className="row">
          <label>
            Priority
            <select name="priority" value={form.priority} onChange={onChange}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>

          <label>
            Status
            <select name="status" value={form.status} onChange={onChange}>
              <option value="todo">To Do</option>
              <option value="in-progress">In Progress</option>
              <option value="done">Done</option>
            </select>
          </label>
        </div>

        <label>
          Due date <span className="muted">(optional)</span>
          <input name="dueDate" type="date" value={form.dueDate} onChange={onChange} />
        </label>

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={saving}>{saving ? 'Saving…' : 'Save task'}</button>
        </div>
      </form>
    </div>
  );
}
