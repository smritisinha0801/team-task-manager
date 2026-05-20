export function StatusBadge({ status }) {
  const map = {
    Todo: 'badge-todo',
    'In Progress': 'badge-progress',
    Done: 'badge-done',
  };
  return <span className={`badge ${map[status] || 'badge-todo'}`}>{status}</span>;
}

export function PriorityBadge({ priority }) {
  const map = { Low: 'badge-low', Medium: 'badge-medium', High: 'badge-high' };
  return (
    <span className={`badge ${map[priority] || 'badge-medium'}`}>{priority}</span>
  );
}

export function OverdueBadge() {
  return <span className="badge badge-overdue">Overdue</span>;
}

export function isOverdue(task) {
  if (!task.dueDate || task.status === 'Done') return false;
  return new Date(task.dueDate) < new Date();
}

export function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString();
}
