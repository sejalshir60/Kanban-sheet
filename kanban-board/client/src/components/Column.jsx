import { useState } from 'react';
import TaskCard from './TaskCard.jsx';

export default function Column({ column, tasks, onDropTask, onAdd, onEdit, onDelete, onMove }) {
  const [isOver, setIsOver] = useState(false);

  const onDragOver = (e) => {
    e.preventDefault(); // required, otherwise the browser will not allow a drop
    e.dataTransfer.dropEffect = 'move';
    setIsOver(true);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsOver(false);
    const id = e.dataTransfer.getData('text/plain');
    if (id) onDropTask(id, column.key);
  };

  return (
    <section
      className={`column ${column.key} ${isOver ? 'over' : ''}`}
      onDragOver={onDragOver}
      onDragLeave={() => setIsOver(false)}
      onDrop={onDrop}
      aria-label={column.title}
    >
      <header className="column-head">
        <h2>
          {column.title} <span className="count">{tasks.length}</span>
        </h2>
        <button className="icon-btn" onClick={() => onAdd(column.key)} aria-label={`Add task to ${column.title}`}>＋</button>
      </header>

      <div className="column-body">
        {tasks.length === 0 && <p className="empty">Drop a task here or click ＋</p>}
        {tasks.map((task) => (
          <TaskCard key={task._id} task={task} onEdit={onEdit} onDelete={onDelete} onMove={onMove} />
        ))}
      </div>
    </section>
  );
}
