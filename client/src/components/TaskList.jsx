import { useState } from 'react';
export const statusLabels = { todo: 'To do', 'in-progress': 'In progress', done: 'Done' };
export default function TaskList({ tasks, onEdit, onDelete, onToggle, busy = false }) {
  const [confirmId, setConfirmId] = useState(null);
  if (!tasks.length)
    return (
      <div className="empty-state">
        <div className="empty-icon" aria-hidden="true">
          ✓
        </div>
        <h3>A little space for your next step.</h3>
        <p>Add a task, or adjust your filters to see more.</p>
      </div>
    );
  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <li key={task._id} className={`task-card ${task.status === 'done' ? 'completed' : ''}`}>
          <button
            className="task-check"
            aria-label={`Mark ${task.title} ${task.status === 'done' ? 'to do' : 'done'}`}
            aria-pressed={task.status === 'done'}
            disabled={busy}
            onClick={() => onToggle(task)}
          >
            {task.status === 'done' ? '✓' : ''}
          </button>
          <div className="task-details">
            <div className="task-heading">
              <h3>{task.title}</h3>
              <span className={`badge ${task.status}`}>{statusLabels[task.status]}</span>
            </div>
            {task.description && <p className="task-description">{task.description}</p>}
            <div className="task-meta">
              <span>
                {task.dueDate
                  ? `Due ${new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}`
                  : 'No due date'}
              </span>
              <div className="task-actions">
                <button
                  onClick={() => onEdit(task)}
                  disabled={busy}
                  aria-label={`Edit ${task.title}`}
                >
                  Edit
                </button>
                <button
                  className="danger-text"
                  onClick={() => setConfirmId(task._id)}
                  disabled={busy}
                  aria-label={`Delete ${task.title}`}
                >
                  Delete
                </button>
              </div>
            </div>
            {confirmId === task._id && (
              <div className="delete-confirm">
                <p>Delete this task? This cannot be undone.</p>
                <button
                  className="button danger"
                  disabled={busy}
                  onClick={async () => {
                    await onDelete(task);
                    setConfirmId(null);
                  }}
                >
                  Delete task
                </button>
                <button className="button ghost" disabled={busy} onClick={() => setConfirmId(null)}>
                  Keep task
                </button>
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
