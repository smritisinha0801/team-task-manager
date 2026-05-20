import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { StatusBadge, PriorityBadge, OverdueBadge, fmtDate } from '../components/badges.jsx';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    api
      .dashboard()
      .then(setData)
      .catch((e) => setErr(e.message));
  }, []);

  if (err) return <div className="container"><div className="error">{err}</div></div>;
  if (!data) return <div className="container">Loading…</div>;

  return (
    <div className="container">
      <h1>Dashboard</h1>

      <div className="grid-stats" style={{ marginBottom: 20 }}>
        <div className="stat">
          <div className="label">My Projects</div>
          <div className="value">{data.projectCount}</div>
        </div>
        <div className="stat">
          <div className="label">My Tasks</div>
          <div className="value">{data.myTaskCount}</div>
        </div>
        <div className="stat">
          <div className="label">In Progress</div>
          <div className="value warn">{data.myByStatus['In Progress']}</div>
        </div>
        <div className="stat">
          <div className="label">Done</div>
          <div className="value success">{data.myByStatus.Done}</div>
        </div>
        <div className="stat">
          <div className="label">Overdue</div>
          <div className="value danger">{data.overdueCount}</div>
        </div>
      </div>

      <div className="card">
        <h2>⚠️ Overdue Tasks</h2>
        {data.overdueTasks.length === 0 ? (
          <div className="muted">Nothing overdue. Nice work.</div>
        ) : (
          data.overdueTasks.map((t) => (
            <div key={t._id} className="task-row">
              <div className="title">{t.title}</div>
              <div className="meta">{fmtDate(t.dueDate)}</div>
              <StatusBadge status={t.status} />
              <OverdueBadge />
            </div>
          ))
        )}
      </div>

      <div className="card">
        <h2>Project Task Totals</h2>
        <div className="grid-stats">
          <div className="stat">
            <div className="label">Todo</div>
            <div className="value">{data.projectTaskTotals.Todo}</div>
          </div>
          <div className="stat">
            <div className="label">In Progress</div>
            <div className="value warn">{data.projectTaskTotals['In Progress']}</div>
          </div>
          <div className="stat">
            <div className="label">Done</div>
            <div className="value success">{data.projectTaskTotals.Done}</div>
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Your Projects</h2>
        {data.projects.length === 0 ? (
          <div className="muted">
            No projects yet.{' '}
            <Link to="/projects">Create one</Link> to get started.
          </div>
        ) : (
          data.projects.map((p) => (
            <div key={p._id} className="task-row">
              <Link to={`/projects/${p._id}`} className="title">
                {p.name}
              </Link>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
