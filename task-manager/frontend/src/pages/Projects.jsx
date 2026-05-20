import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';

export default function Projects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [err, setErr] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () =>
    api
      .listProjects()
      .then((d) => setProjects(d.projects))
      .catch((e) => setErr(e.message));

  useEffect(() => {
    load();
  }, []);

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await api.createProject({ name, description });
      setName('');
      setDescription('');
      setShowCreate(false);
      load();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <div className="flex-between" style={{ marginBottom: 16 }}>
        <h1>Projects</h1>
        {user?.role === 'Admin' && (
          <button
            className="btn btn-primary"
            onClick={() => setShowCreate((v) => !v)}
          >
            {showCreate ? 'Cancel' : '+ New Project'}
          </button>
        )}
      </div>

      {showCreate && (
        <div className="card">
          <h2>Create project</h2>
          <form onSubmit={create}>
            <div className="field">
              <label>Name</label>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
              />
            </div>
            <div className="field">
              <label>Description</label>
              <textarea
                className="textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <button className="btn btn-primary" disabled={busy}>
              {busy ? 'Creating…' : 'Create'}
            </button>
            {err && <div className="error">{err}</div>}
          </form>
        </div>
      )}

      {projects.length === 0 ? (
        <div className="card muted">
          No projects yet.{' '}
          {user?.role === 'Admin'
            ? 'Click "+ New Project" to create one.'
            : 'Ask an admin to add you to a project.'}
        </div>
      ) : (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Owner</th>
                <th>Members</th>
                <th>Created</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p._id}>
                  <td>
                    <strong>{p.name}</strong>
                    {p.description && (
                      <div className="muted" style={{ fontSize: 12 }}>
                        {p.description}
                      </div>
                    )}
                  </td>
                  <td>{p.owner?.name}</td>
                  <td>{p.members.length}</td>
                  <td className="muted">
                    {new Date(p.createdAt).toLocaleDateString()}
                  </td>
                  <td>
                    <Link to={`/projects/${p._id}`} className="btn btn-sm">
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
