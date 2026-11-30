import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth';
import TaskList from '../components/TaskList';
import TaskForm from '../components/TaskForm';

export default function TasksPage() {
  const { session, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [formVersion, setFormVersion] = useState(0);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    api('/tasks', { token: session.token, signal: controller.signal })
      .then((data) => setTasks(data.tasks))
      .catch((failure) => {
        if (failure.name !== 'AbortError') {
          if (failure.status === 401) logout(failure.message);
          else setError(failure.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [session.token, retry]);
  function resetForm() {
    setEditing(null);
    setFormVersion((value) => value + 1);
  }
  async function mutate(action, message) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
      setNotice(message);
    } catch (failure) {
      if (failure.status === 401) logout(failure.message);
      else setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  const save = (values) =>
    mutate(
      async () => {
        const data = await api(editing ? `/tasks/${editing._id}` : '/tasks', {
          token: session.token,
          method: editing ? 'PUT' : 'POST',
          body: values,
        });
        setTasks((current) =>
          editing
            ? current.map((task) => (task._id === editing._id ? data.task : task))
            : [data.task, ...current],
        );
        resetForm();
      },
      editing ? 'Task updated.' : 'Task added. A good next step.',
    );
  const remove = (task) =>
    mutate(async () => {
      await api(`/tasks/${task._id}`, { token: session.token, method: 'DELETE' });
      setTasks((current) => current.filter((item) => item._id !== task._id));
      if (editing?._id === task._id) resetForm();
    }, 'Task deleted.');
  const toggle = (task) =>
    mutate(
      async () => {
        const data = await api(`/tasks/${task._id}`, {
          token: session.token,
          method: 'PUT',
          body: {
            title: task.title,
            description: task.description,
            dueDate: task.dueDate?.slice(0, 10) || null,
            status: task.status === 'done' ? 'todo' : 'done',
          },
        });
        setTasks((current) => current.map((item) => (item._id === task._id ? data.task : item)));
        if (editing?._id === task._id) resetForm();
      },
      task.status === 'done' ? 'Task reopened.' : 'Task completed. Nicely done.',
    );
  const counts = {
    all: tasks.length,
    todo: tasks.filter((t) => t.status === 'todo').length,
    'in-progress': tasks.filter((t) => t.status === 'in-progress').length,
    done: tasks.filter((t) => t.status === 'done').length,
  };
  const visible = tasks.filter(
    (task) =>
      (filter === 'all' || task.status === filter) &&
      `${task.title} ${task.description}`.toLowerCase().includes(search.toLowerCase()),
  );
  const progress = tasks.length ? Math.round((counts.done / tasks.length) * 100) : 0;
  return (
    <div className="workspace">
      <aside className="sidebar">
        <p className="eyebrow">WORKSPACE</p>
        <nav className="filter-nav" aria-label="Task filters">
          {[
            ['all', 'All tasks'],
            ['todo', 'To do'],
            ['in-progress', 'In progress'],
            ['done', 'Completed'],
          ].map(([value, label]) => (
            <button
              key={value}
              className={filter === value ? 'active' : ''}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              <span>{label}</span>
              <span className="filter-count">{counts[value]}</span>
            </button>
          ))}
        </nav>
        <div className="progress-card">
          <span className="eyebrow">SMALL STEPS ADD UP</span>
          <p>
            <strong>{progress}%</strong> complete
          </p>
          <progress value={counts.done} max={tasks.length || 1} aria-label="Tasks completed" />
          <p>
            {counts.done} of {tasks.length} tasks finished.
            <br />
            Keep making space for what’s next.
          </p>
        </div>
        <p className="sidebar-footer">A calmer way to get there.</p>
      </aside>
      <main className="dashboard">
        <div className="page-heading">
          <div>
            <p className="eyebrow">YOUR DAY, A LITTLE CLEARER</p>
            <h1>Let’s make things happen.</h1>
            <p className="muted">Big plans start with small, doable steps.</p>
          </div>
          <span className="today">
            {new Date().toLocaleDateString(undefined, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            })}
          </span>
        </div>
        <div className="stats">
          <div>
            <span>On your list</span>
            <strong>{counts.all.toString().padStart(2, '0')}</strong>
            <small>Everything in one place</small>
          </div>
          <div>
            <span>In progress</span>
            <strong>{counts['in-progress'].toString().padStart(2, '0')}</strong>
            <small>A little closer every day</small>
          </div>
          <div>
            <span>Completed</span>
            <strong>{counts.done.toString().padStart(2, '0')}</strong>
            <small>Give yourself some credit</small>
          </div>
        </div>
        {error && (
          <div className="error" role="alert">
            {error}{' '}
            <button
              className="button ghost"
              onClick={() => setRetry((value) => value + 1)}
              disabled={busy}
            >
              Retry loading
            </button>
          </div>
        )}
        <p className="save-notice" role="status">
          {notice}
        </p>
        <div className="task-workspace">
          <section className="tasks-panel" aria-labelledby="tasks-heading">
            <div className="list-heading">
              <h2 id="tasks-heading">
                {filter === 'all'
                  ? 'All tasks'
                  : filter === 'done'
                    ? 'Completed'
                    : filter === 'todo'
                      ? 'To do'
                      : 'In progress'}{' '}
                <span>{visible.length}</span>
              </h2>
              <label className="search">
                <span className="sr-only">Search tasks</span>
                <input
                  type="search"
                  placeholder="Search your tasks"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
            </div>
            {loading ? (
              <p role="status" className="empty-state">
                Loading your tasks…
              </p>
            ) : (
              <TaskList
                tasks={visible}
                onEdit={(task) => {
                  setEditing(task);
                  setFormVersion((value) => value + 1);
                }}
                onDelete={remove}
                onToggle={toggle}
                busy={busy}
              />
            )}
          </section>
          <TaskForm
            key={`${editing?._id || 'new'}-${formVersion}`}
            task={editing}
            onSave={save}
            onCancel={resetForm}
            busy={busy}
          />
        </div>
      </main>
    </div>
  );
}
