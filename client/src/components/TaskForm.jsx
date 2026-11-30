import { useEffect, useRef, useState } from 'react';
export default function TaskForm({ task, onSave, onCancel, busy }) {
  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [dueDate, setDueDate] = useState(task?.dueDate?.slice(0, 10) || '');
  const [status, setStatus] = useState(task?.status || 'todo');
  const [error, setError] = useState('');
  const titleRef = useRef(null);
  useEffect(() => {
    if (task) titleRef.current?.focus();
  }, [task]);
  async function submit(event) {
    event.preventDefault();
    if (!title.trim()) {
      setError('Give your task a title.');
      titleRef.current?.focus();
      return;
    }
    setError('');
    const submittedDate = new FormData(event.currentTarget).get('dueDate');
    await onSave({ title: title.trim(), description, dueDate: submittedDate || null, status });
  }
  return (
    <section className="editor" aria-labelledby="editor-title">
      <div className="editor-heading">
        <span className="editor-symbol" aria-hidden="true">
          {task ? '✎' : '+'}
        </span>
        <div>
          <h2 id="editor-title">{task ? 'Edit task' : 'A fresh task'}</h2>
          <p>{task ? 'Make a little adjustment.' : 'Turn a thought into a next step.'}</p>
        </div>
      </div>
      <form onSubmit={submit}>
        <fieldset disabled={busy}>
          <label htmlFor="task-title">
            Task title <span aria-hidden="true">*</span>
          </label>
          <input
            ref={titleRef}
            id="task-title"
            required
            maxLength={160}
            placeholder="What would you like to do?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <label htmlFor="task-description">
            Description <span className="optional">optional</span>
          </label>
          <textarea
            id="task-description"
            rows={4}
            maxLength={2000}
            placeholder="A little context, a useful detail…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <label htmlFor="task-date">
            Due date <span className="optional">optional</span>
          </label>
          <input
            id="task-date"
            name="dueDate"
            type="date"
            value={dueDate}
            onInput={(e) => setDueDate(e.currentTarget.value)}
            onChange={(e) => setDueDate(e.target.value)}
          />
          <label htmlFor="task-status">Status</label>
          <select id="task-status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="todo">To do</option>
            <option value="in-progress">In progress</option>
            <option value="done">Done</option>
          </select>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button className="button primary full" type="submit">
            {busy ? 'Saving…' : task ? 'Save changes' : 'Add task'}
          </button>
          {task && (
            <button className="button ghost full" type="button" onClick={onCancel}>
              Cancel editing
            </button>
          )}
        </fieldset>
      </form>
      <p className="editor-footnote">One thing at a time is still progress.</p>
    </section>
  );
}
