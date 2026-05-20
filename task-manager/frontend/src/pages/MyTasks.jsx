import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import {
  StatusBadge,
  PriorityBadge,
  OverdueBadge,
  isOverdue,
  fmtDate,
} from '../components/badges.jsx';

export default function MyTasks() {
  const [tasks, setTasks] = useState([]);
  const [err, setErr] = useState('');

  const load = () =>
    api.myTasks().then((d) => setTasks(d.tasks)).catch((e) => setErr(e.message));

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id, status) => {
    try {
      await api.updateTask(id, { status });
      load();
    } catch (e) {
      alert(e.message);
    }
  };

  return (
    <div className="container">
      <h1>My Tasks</h1>
      {err && <div className="error">{err}</div>}

      <div className="card">
        {tasks.length === 0 ? (
          <div className="muted">No tasks assigned to you yet.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Task</th>
                <th>Project</th>
                <th>Priority</th>
                <th>Due</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((t) => (
                <tr key={t._id}>
                  <td>
                    <strong>{t.title}</strong>
                    {t.description && (
                      <div className="muted" style={{ fontSize: 12 }}>
                        {t.description}
                      </div>
                    )}
                  </td>
                  <td>
                    {t.project && (
                      <Link to={`/projects/${t.project._id}`}>
                        {t.project.name}
                      </Link>
                    )}
                  </td>
                  <td>
                    <PriorityBadge priority={t.priority} />
                  </td>
                  <td>
                    {fmtDate(t.dueDate)}{' '}
                    {isOverdue(t) && <OverdueBadge />}
                  </td>
                  <td>
                    <select
                      className="select"
                      style={{ width: 140 }}
                      value={t.status}
                      onChange={(e) => updateStatus(t._id, e.target.value)}
                    >
                      <option value="Todo">Todo</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Done">Done</option>
                    </select>
                  </td>
                  <td>
                    <StatusBadge status={t.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
