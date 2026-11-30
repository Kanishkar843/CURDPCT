import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TaskList from './TaskList';

afterEach(cleanup);
const task = {
  _id: 'task-1',
  title: 'Review the release',
  description: 'Check the final build',
  dueDate: '2026-12-05T00:00:00.000Z',
  status: 'todo',
};
function setup(tasks = [task]) {
  const props = { tasks, onEdit: vi.fn(), onDelete: vi.fn(), onToggle: vi.fn() };
  render(<TaskList {...props} />);
  return props;
}
describe('TaskList', () => {
  it('renders task content and its calendar date', () => {
    setup();
    expect(screen.getByRole('heading', { name: task.title })).toBeVisible();
    expect(screen.getByText(task.description)).toBeVisible();
    expect(screen.getByText('Due Dec 5, 2026')).toBeVisible();
  });
  it('shows a helpful empty state', () => {
    setup([]);
    expect(screen.getByText('A little space for your next step.')).toBeVisible();
  });
  it('sends the selected task to edit and completion handlers', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole('button', { name: `Edit ${task.title}` }));
    expect(props.onEdit).toHaveBeenCalledWith(task);
    await user.click(screen.getByRole('button', { name: `Mark ${task.title} done` }));
    expect(props.onToggle).toHaveBeenCalledWith(task);
  });
  it('requires confirmation and allows cancelling deletion', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole('button', { name: `Delete ${task.title}` }));
    expect(props.onDelete).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Keep task' }));
    expect(
      screen.queryByRole('button', { name: 'Delete task', exact: true }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: `Delete ${task.title}` }));
    await user.click(screen.getByRole('button', { name: 'Delete task', exact: true }));
    expect(props.onDelete).toHaveBeenCalledWith(task);
  });
});
