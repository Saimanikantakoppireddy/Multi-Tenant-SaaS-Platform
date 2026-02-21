import { useEffect, useState } from "react";
import api from "../services/api";
import { useNavigate } from "react-router-dom";
import { Folder, Plus, ArrowRight } from "lucide-react";

export default function Dashboard() {
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        api.get("/auth/me")
            .then(res => setUser(res.data.user))
            .catch(err => console.error("Failed to fetch user", err));

        api.get("/projects")
            .then(res => setProjects(res.data.data))
            .catch(() => setProjects([]))
            .finally(() => setLoading(false));
    }, []);

    const handleCreateProject = async () => {
        const name = prompt("Enter project name:");
        if (!name) return;

        const description = prompt("Enter project description (optional):") || "";

        try {
            const res = await api.post("/projects", { name, description });
            setProjects([res.data.data, ...projects]);
        } catch (err) {
            console.error("Failed to create project", err);
            alert(err.response?.data?.message || "Failed to create project");
        }
    };

    const handleDeleteProject = async (e, id) => {
        e.stopPropagation();
        if (!window.confirm("Delete this project?")) return;
        try {
            await api.delete(`/projects/${id}`);
            setProjects(projects.filter(p => p.id !== id));
        } catch (err) {
            alert("Failed to delete project");
        }
    };

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-xl)' }}>
                <div>
                    <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Dashboard</h1>
                    <p style={{ color: 'var(--text-muted)', marginTop: '0.25rem' }}>Overview of your projects</p>
                </div>
                {user?.role === 'tenant_admin' && (
                    <button className="btn btn-primary" onClick={handleCreateProject}>
                        <Plus size={18} />
                        New Project
                    </button>
                )}
            </div>

            {loading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
                    <div className="spinner" style={{ width: '30px', height: '30px', border: '3px solid rgba(255,255,255,0.3)', borderRadius: '50%', borderTopColor: 'var(--accent-primary)', animation: 'spin 1s ease-in-out infinite' }}></div>
                    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                </div>
            ) : projects.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '4rem 2rem', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-lg)', border: '1px dashed var(--border-subtle)' }}>
                    <div style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}><Folder size={48} /></div>
                    <h3 style={{ margin: '0 0 0.5rem 0', color: 'var(--text-primary)' }}>No projects yet</h3>
                    <p style={{ color: 'var(--text-muted)' }}>Get started by creating your first project above.</p>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 'var(--spacing-lg)' }}>
                    {projects.map(p => (
                        <div
                            key={p.id}
                            className="card"
                            style={{
                                cursor: 'pointer',
                                transition: 'transform 0.2s, border-color 0.2s',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 'var(--spacing-md)'
                            }}
                            onClick={() => navigate(`/projects/${p.id}`)}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.borderColor = 'var(--accent-primary)';
                                e.currentTarget.style.transform = 'translateY(-2px)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.borderColor = 'var(--border-subtle)';
                                e.currentTarget.style.transform = 'translateY(0)';
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                                <div style={{ padding: '0.5rem', backgroundColor: 'rgba(139, 92, 246, 0.1)', borderRadius: 'var(--radius-md)', color: 'var(--accent-primary)' }}>
                                    <Folder size={20} />
                                </div>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', backgroundColor: 'var(--bg-app)', padding: '0.2rem 0.5rem', borderRadius: 'var(--radius-full)' }}>
                                    {p.status}
                                </span>
                            </div>

                            {user?.role === 'tenant_admin' && (
                                <button
                                    onClick={(e) => handleDeleteProject(e, p.id)}
                                    style={{ position: 'absolute', top: '10px', right: '10px', background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                                    title="Delete Project"
                                >
                                    ×
                                </button>
                            )}

                            <div>
                                <h3 style={{ margin: '0 0 0.5rem 0' }}>{p.name}</h3>
                                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.875rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                    {p.description || "No description provided."}
                                </p>
                            </div>

                            <div style={{ marginTop: 'auto', paddingTop: 'var(--spacing-md)', borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'flex-end' }}>
                                <span style={{ fontSize: '0.8rem', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                    View Board <ArrowRight size={14} />
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
