import { useEffect, useState } from "react";
import api from "../services/api";
import { useParams, useNavigate } from "react-router-dom";
import { Plus, CheckCircle, Clock, AlertCircle } from "lucide-react";

export default function TaskBoard() {
    const { id } = useParams(); // Project ID
    const navigate = useNavigate();
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState(null);
    const [newTaskTitle, setNewTaskTitle] = useState("");
    const [isCreating, setIsCreating] = useState(false);

    useEffect(() => {
        api.get("/auth/me")
            .then(res => {
                console.log("RBAC CHECK [TaskBoard]:", res.data.user);
                setUser(res.data.user);
            })
            .catch(err => console.error("Failed to fetch user", err));
        fetchTasks();
    }, [id]);

    const fetchTasks = async () => {
        try {
            const res = await api.get(`/tasks/${id}`);
            setTasks(res.data.data || []);
        } catch (error) {
            console.error("Failed to fetch tasks", error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateTask = async (e) => {
        if (e.key === "Enter" && newTaskTitle.trim()) {
            setIsCreating(true);
            try {
                const res = await api.post("/tasks", {
                    title: newTaskTitle,
                    projectId: id
                });
                setNewTaskTitle("");
                // Optimistically add to list
                setTasks([res.data.data, ...tasks]);
            } catch (error) {
                console.error("Failed to create task", error);
            } finally {
                setIsCreating(false);
            }
        }
    };

    const handleDeleteTask = async (taskId) => {
        if (!window.confirm("Delete task?")) return;
        try {
            await api.delete(`/tasks/${taskId}`);
            fetchTasks();
        } catch (err) {
            console.error(err);
        }
    };

    const handleStatusChange = async (taskId, newStatus) => {
        try {
            await api.put(`/tasks/${taskId}`, { status: newStatus });
            fetchTasks();
        } catch (err) {
            console.error(err);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'completed': return 'var(--text-muted)';
            case 'in_progress': return 'var(--accent-primary)';
            case 'todo': default: return 'var(--text-secondary)';
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'completed': return <CheckCircle size={18} color="#22c55e" />;
            case 'in_progress': return <Clock size={18} color="var(--accent-primary)" />;
            default: return <AlertCircle size={18} color="var(--text-muted)" />;
        }
    };

    return (
        <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '0 var(--spacing-lg)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--spacing-xl)' }}>
                <div>
                    <button
                        className="btn"
                        onClick={() => navigate('/')}
                        style={{ color: 'var(--text-muted)', paddingLeft: 0, marginBottom: '0.5rem' }}
                    >
                        ← Back to Projects
                    </button>
                    <h1 style={{ margin: 0, fontSize: '1.8rem', fontWeight: 700, color: 'var(--text-primary)' }}>Project Tasks</h1>
                </div>
            </div>

            {/* Quick Add Task */}
            {['tenant_admin', 'project_manager'].includes(user?.role) && (
                <div className="card" style={{
                    marginBottom: 'var(--spacing-lg)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--spacing-md)',
                    padding: 'var(--spacing-lg)',
                    borderLeft: '4px solid var(--accent-primary)',
                    boxShadow: 'var(--shadow-md)'
                }}>
                    <Plus size={24} color="var(--accent-primary)" />
                    <input
                        placeholder="What needs to be done? (Press Enter)"
                        value={newTaskTitle}
                        onChange={e => setNewTaskTitle(e.target.value)}
                        onKeyDown={handleCreateTask}
                        disabled={isCreating}
                        style={{
                            flex: 1,
                            backgroundColor: 'transparent',
                            border: 'none',
                            color: 'var(--text-primary)',
                            outline: 'none',
                            fontSize: '1.1rem',
                            fontWeight: 500
                        }}
                    />
                    {isCreating && <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Creating...</span>}
                </div>
            )}

            {/* Task List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
                {loading ? (
                    <p style={{ color: 'var(--text-muted)' }}>Loading tasks...</p>
                ) : tasks.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: 'var(--spacing-xl)', color: 'var(--text-muted)' }}>
                        No tasks found. Create one above!
                    </div>
                ) : (
                    tasks.map(t => (
                        <div
                            key={t.id}
                            className="card"
                            style={{
                                padding: 'var(--spacing-lg)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                borderLeft: `4px solid ${getStatusColor(t.status)}`,
                                transition: 'transform 0.2s',
                                cursor: 'default'
                            }}
                            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)' }}>
                                {getStatusIcon(t.status)}
                                <span style={{
                                    textDecoration: t.status === 'completed' ? 'line-through' : 'none',
                                    color: t.status === 'completed' ? 'var(--text-muted)' : 'var(--text-primary)',
                                    fontWeight: 500,
                                    fontSize: '1.05rem'
                                }}>
                                    {t.title}
                                </span>
                            </div>

                            <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                                <span style={{
                                    fontSize: '0.75rem',
                                    padding: '0.25rem 0.75rem',
                                    borderRadius: 'var(--radius-full)',
                                    backgroundColor: t.status === 'in_progress' ? 'var(--accent-light)' : 'var(--bg-app)',
                                    color: t.status === 'in_progress' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                                    fontWeight: 600,
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em'
                                }}>
                                    {t.status.replace('_', ' ')}
                                </span>

                                <select
                                    value={t.status}
                                    onChange={(e) => handleStatusChange(t.id, e.target.value)}
                                    style={{ fontSize: '0.8rem', padding: '0.2rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}
                                    onClick={e => e.stopPropagation()}
                                >
                                    <option value="todo">Todo</option>
                                    <option value="in_progress">In Progress</option>
                                    <option value="completed">Done</option>
                                </select>

                                {['tenant_admin', 'project_manager'].includes(user?.role) && (
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleDeleteTask(t.id); }}
                                        style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', marginLeft: '0.5rem' }}
                                    >
                                        ×
                                    </button>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
