import { formatDate, isOverdue } from '../utils/date.js';

const COLUMN_OPTIONS = [
  { key: 'todo', label: 'To Do' },
  { key: 'in-progress', label: 'In Progress' },
  { key: 'done', label: 'Done' },
];

export default function TaskCard({ task, onEdit, onDelete, onMove }) {
  const overdue = isOverdue(task.dueDate, task.status);

  // The task id travels with the drag; the column that receives the drop reads it back
  const onDragStart = (e) => {
    e.dataTransfer.setData('text/plain', task._id);
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <article className="card" draggable onDragStart={onDragStart}>
      <div className="card-top">
        <span className={`badge ${task.priority}`}>{task.priority}</span>
        <div className="card-actions">
          <button className="icon-btn" onClick={() => onEdit(task)} aria-label={`Edit ${task.title}`}>✎</button>
          <button className="icon-btn danger" onClick={() => onDelete(task)} aria-label={`Delete ${task.title}`}>🗑</button>
        </div>
      </div>

      <h3>{task.title}</h3>
      {task.description && <p className="card-desc">{task.description}</p>}

      <div className="card-bottom">
        {task.dueDate ? (
          <span className={`due ${overdue ? 'overdue' : ''}`}>
            {overdue ? 'Overdue · ' : 'Due '}
            {formatDate(task.dueDate)}
          </span>
        ) : (
          <span className="due muted">No due date</span>
        )}

        {/* Keyboard-friendly alternative to drag and drop */}
        <select
          className="move-select"
          value={task.status}
          onChange={(e) => onMove(task._id, e.target.value)}
          aria-label={`Move ${task.title} to another column`}
        >
          {COLUMN_OPTIONS.map((o) => (
            <option key={o.key} value={o.key}>{o.label}</option>
          ))}
        </select>
      </div>
    </article>
  );
}
