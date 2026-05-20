import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import {
  StatusBadge,
  PriorityBadge,
  OverdueBadge,
  isOverdue,
  fmtDate,
} from '../components/badges.jsx';

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [isProjectAdmin, setIsProjectAdmin] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [err, setErr] = useState('');
  const [filter, setFilter] = useState({ status: '', assignee: '' });
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showMemberForm, setShowMemberForm] = useState(false);

  const load = async () => {
    try {
      const p = await api.getProject(id);
      setProject(p.project);
      setIsProjectAdmin(p.isProjectAdmin);
      const q = {};
      if (filter.status) q.status = filter.status;
      if (filter.assignee) q.assignee = filter.assignee;
      const t = await api.listProjectTasks(id, q);
      setTasks(t.tasks);
    } catch (e) {
      setErr(e.message);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, filter.status, filter.assignee]);

  const handleDeleteProject = async () => {
    if (!confirm('Delete this project and all its tasks?')) return;
    try {
      await api.deleteProject(id);
      navigate('/projects');
    } catch (e) {
      setErr(e.message);
    }
  };

  if (err) return <div className="container"><div className="error">{err}</div></div>;
  if (!project) return <div className="container">Loading…</div>;

  const isOwner = project.owner._id === user._id;

  return (
    <div className="container">
      <div className="flex-between" style={{ marginBottom: 8 }}>
        <h1>{project.name}</h1>
        <div className="flex-end">
          {isProjectAdmin && (
            <button
              className="btn"
              onClick={() => setShowMemberForm((v) => !v)}
            >
              {showMemberForm ? 'Cancel' : '+ Add Member'}
            </button>
          )}
          {isProjectAdmin && (
            <button
              className="btn btn-primary"
              onClick={() => setShowTaskForm((v) => !v)}
            >
              {showTaskForm ? 'Cancel' : '+ New Task'}
            </button>
          )}
          {isOwner && (
            <button className="btn btn-danger" onClick={handleDeleteProject}>
              Delete
            </button>
          )}
        </div>
      </div>
      <p className="muted">{project.description || 'No description'}</p>

      {showTaskForm && (
        <TaskForm
          projectId={id}
          members={[
            project.owner,
            ...project.members.map((m) => m.user).filter(
              (u) => u._id !== project.owner._id
            ),
          ]}
          onCreated={() => {
            setShowTaskForm(false);
            load();
          }}
        />
      )}

      {showMemberForm && (
        <MemberForm
          projectId={id}
          onAdded={() => {
            setShowMemberForm(false);
            load();
          }}
        />
      )}

      <div className="card">
        <div className="flex-between" style={{ marginBottom: 12 }}>
          <h2>Tasks</h2>
          <div className="row" style={{ maxWidth: 380 }}>
            <select
              className="select"
              value={filter.status}
              onChange={(e) => setFilter({ ...filter, status: e.target.value })}
            >
              <option value="">All statuses</option>
              <option value="Todo">Todo</option>
              <option value="In Progress">In Progress</option>
              <option value="Done">Done</option>
            </select>
            <select
              className="select"
              value={filter.assignee}
              onChange={(e) =>
                setFilter({ ...filter, assignee: e.target.value })
              }
            >
              <option value="">All assignees</option>
              {[
                project.owner,
                ...project.members
                  .map((m) => m.user)
                  .filter((u) => u._id !== project.owner._id),
              ].map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {tasks.length === 0 ? (
          <div className="muted">No tasks match the filters.</div>
        ) : (
          tasks.map((t) => (
            <TaskRow
              key={t._id}
              task={t}
              isProjectAdmin={isProjectAdmin}
              currentUserId={user._id}
              members={[
                project.owner,
                ...project.members
                  .map((m) => m.user)
                  .filter((u) => u._id !== project.owner._id),
              ]}
              onChanged={load}
            />
          ))
        )}
      </div>

      <div className="card">
        <h2>Members</h2>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Project Role</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong>{project.owner.name}</strong>
              </td>
              <td>{project.owner.email}</td>
              <td>
                <span className="badge badge-admin">Owner</span>
              </td>
              <td></td>
            </tr>
            {project.members
              .filter((m) => m.user._id !== project.owner._id)
              .map((m) => (
                <tr key={m.user._id}>
                  <td>{m.user.name}</td>
                  <td>{m.user.email}</td>
                  <td>
                    <span
                      className={`badge badge-${m.role.toLowerCase()}`}
                    >
                      {m.role}
                    </span>
                  </td>
                  <td>
                    {isProjectAdmin && (
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={async () => {
                          if (!confirm(`Remove ${m.user.name}?`)) return;
                          try {
                            await api.removeMember(id, m.user._id);
                            load();
                          } catch (e) {
                            setErr(e.message);
                          }
                        }}
                      >
                        Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TaskRow({ task, isProjectAdmin, currentUserId, members, onChanged }) {
  const [editing, setEditing] = useState(false);
  const isAssignee = task.assignee && task.assignee._id === currentUserId;
  const canEditAll = isProjectAdmin;
  const canEditStatus = isAssignee || isProjectAdmin;

  const updateStatus = async (status) => {
    try {
      await api.updateTask(task._id, { status });
      onChanged();
    } catch (e) {
      alert(e.message);
    }
  };

  const remove = async () => {
    if (!confirm('Delete this task?')) return;
    try {
      await api.deleteTask(task._id);
      onChanged();
    } catch (e) {
      alert(e.message);
    }
  };

  if (editing && canEditAll) {
    return (
      <EditTaskRow
        task={task}
        members={members}
        onCancel={() => setEditing(false)}
        onSaved={() => {
          setEditing(false);
          onChanged();
        }}
      />
    );
  }

  return (
    <div className="task-row">
      <div className="title">
        {task.title}
        {task.description && (
          <div className="muted" style={{ fontSize: 12 }}>
            {task.description}
          </div>
        )}
      </div>
      <div className="meta">
        {task.assignee ? task.assignee.name : 'Unassigned'}
      </div>
      <div className="meta">Due: {fmtDate(task.dueDate)}</div>
      <PriorityBadge priority={task.priority} />
      {canEditStatus ? (
        <select
          className="select"
          style={{ width: 130 }}
          value={task.status}
          onChange={(e) => updateStatus(e.target.value)}
        >
          <option value="Todo">Todo</option>
          <option value="In Progress">In Progress</option>
          <option value="Done">Done</option>
        </select>
      ) : (
        <StatusBadge status={task.status} />
      )}
      {isOverdue(task) && <OverdueBadge />}
      {canEditAll && (
        <>
          <button className="btn btn-sm" onClick={() => setEditing(true)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={remove}>
            Del
          </button>
        </>
      )}
    </div>
  );
}

function EditTaskRow({ task, members, onCancel, onSaved }) {
  const [form, setForm] = useState({
    title: task.title,
    description: task.description || '',
    assignee: task.assignee?._id || '',
    priority: task.priority,
    dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
  });
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await api.updateTask(task._id, {
        title: form.title,
        description: form.description,
        assignee: form.assignee || null,
        priority: form.priority,
        dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null,
      });
      onSaved();
    } catch (e) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="task-row" style={{ display: 'block' }}>
      <div className="row">
        <input
          className="input"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
        <select
          className="select"
          value={form.assignee}
          onChange={(e) => setForm({ ...form, assignee: e.target.value })}
        >
          <option value="">Unassigned</option>
          {members.map((u) => (
            <option key={u._id} value={u._id}>
              {u.name}
            </option>
          ))}
        </select>
        <select
          className="select"
          value={form.priority}
          onChange={(e) => setForm({ ...form, priority: e.target.value })}
        >
          <option>Low</option>
          <option>Medium</option>
          <option>High</option>
        </select>
        <input
          className="input"
          type="date"
          value={form.dueDate}
          onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
        />
      </div>
      <textarea
        className="textarea"
        style={{ marginTop: 8 }}
        value={form.description}
        onChange={(e) => setForm({ ...form, description: e.target.value })}
        placeholder="Description (optional)"
      />
      <div className="flex-end" style={{ marginTop: 8 }}>
        <button className="btn" onClick={onCancel}>
          Cancel
        </button>
        <button className="btn btn-primary" onClick={save} disabled={busy}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}

function TaskForm({ projectId, members, onCreated }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    assignee: '',
    priority: 'Medium',
    dueDate: '',
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await api.createTask(projectId, {
        title: form.title,
        description: form.description,
        assignee: form.assignee || null,
        priority: form.priority,
        dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null,
      });
      onCreated();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <h2>New task</h2>
      <form onSubmit={submit}>
        <div className="field">
          <label>Title</label>
          <input
            className="input"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
            minLength={2}
          />
        </div>
        <div className="field">
          <label>Description</label>
          <textarea
            className="textarea"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>
        <div className="row">
          <div className="field">
            <label>Assignee</label>
            <select
              className="select"
              value={form.assignee}
              onChange={(e) => setForm({ ...form, assignee: e.target.value })}
            >
              <option value="">Unassigned</option>
              {members.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Priority</label>
            <select
              className="select"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>
          </div>
          <div className="field">
            <label>Due date</label>
            <input
              className="input"
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />
          </div>
        </div>
        <button className="btn btn-primary" disabled={busy}>
          {busy ? 'Creating…' : 'Create task'}
        </button>
        {err && <div className="error">{err}</div>}
      </form>
    </div>
  );
}

function MemberForm({ projectId, onAdded }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Member');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await api.addMember(projectId, { email, role });
      setEmail('');
      onAdded();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <h2>Add member</h2>
      <form onSubmit={submit}>
        <div className="row">
          <div className="field">
            <label>Email of existing user</label>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label>Project role</label>
            <select
              className="select"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option>Member</option>
              <option>Admin</option>
            </select>
          </div>
        </div>
        <button className="btn btn-primary" disabled={busy}>
          {busy ? 'Adding…' : 'Add member'}
        </button>
        {err && <div className="error">{err}</div>}
      </form>
    </div>
  );
}
