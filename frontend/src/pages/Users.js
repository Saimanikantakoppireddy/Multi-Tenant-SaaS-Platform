import { useState, useEffect } from "react";
import api from "../services/api";
import { Trash2, UserPlus, Shield, User } from "lucide-react";

export default function Users() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isCreating, setIsCreating] = useState(false);
    const [newUser, setNewUser] = useState({ email: "", fullName: "", role: "user" });

    const [userContext, setUserContext] = useState(null);

    useEffect(() => {
        // First get the current user context to know our tenantId
        api.get("/auth/me")
            .then(res => {
                setUserContext(res.data.user);
                fetchUsers(res.data.user.tenantId);
            })
            .catch(err => {
                console.error("Failed to fetch user context", err);
                setLoading(false);
            });
    }, []);

    const fetchUsers = async (tenantId) => {
        if (!tenantId) {
            console.error("Missing tenantId for Users fetch");
            setLoading(false);
            return;
        }
        try {
            console.log("Using tenantId:", tenantId);
            const res = await api.get(`/tenants/${tenantId}/users`);
            setUsers(res.data.data || []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateUser = async (e) => {
        e.preventDefault();
        if (!userContext?.tenantId) {
            alert("No tenantId context available");
            return;
        }
        try {
            const payload = {
                email: newUser.email,
                password: "Temp@123", // Adding the missing required field
                fullName: newUser.fullName,
                role: newUser.role
            };

            await api.post(`/tenants/${userContext.tenantId}/users`, payload);
            setIsCreating(false);
            setNewUser({ email: "", fullName: "", role: "user" });
            fetchUsers(userContext.tenantId);
            alert("User invited! Temporary password: Temp@123");
        } catch (err) {
            alert(err.response?.data?.message || "Failed to invite user");
        }
    };

    const handleDeleteUser = async (id) => {
        if (!window.confirm("Are you sure you want to delete this user?")) return;
        try {
            // Delete endpoint is global per user, not scoped over tenant
            await api.delete(`/users/${id}`);
            if (userContext?.tenantId) fetchUsers(userContext.tenantId);
        } catch (err) {
            alert(err.response?.data?.message || "Failed to delete user");
        }
    };

    return (
        <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '0 var(--spacing-lg)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--spacing-xl)' }}>
                <h1 style={{ margin: 0, fontSize: '1.8rem', fontWeight: 700, color: 'var(--text-primary)' }}>Team Members</h1>
                <button
                    className="btn"
                    onClick={() => setIsCreating(true)}
                    style={{ backgroundColor: 'var(--accent-primary)', color: 'white' }}
                >
                    <UserPlus size={18} />
                    Invite Member
                </button>
            </div>

            {isCreating && (
                <div className="card" style={{ marginBottom: 'var(--spacing-lg)', padding: 'var(--spacing-lg)' }}>
                    <h3 style={{ marginTop: 0 }}>Invite New Member</h3>
                    <form onSubmit={handleCreateUser} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 'var(--spacing-md)', alignItems: 'end' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Full Name</label>
                            <input
                                required
                                className="input"
                                value={newUser.fullName}
                                onChange={e => setNewUser({ ...newUser, fullName: e.target.value })}
                                style={{ width: '100%', padding: '0.5rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}
                            />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Email</label>
                            <input
                                required
                                type="email"
                                className="input"
                                value={newUser.email}
                                onChange={e => setNewUser({ ...newUser, email: e.target.value })}
                                style={{ width: '100%', padding: '0.5rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}
                            />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Role</label>
                            <select
                                className="input"
                                value={newUser.role}
                                onChange={e => setNewUser({ ...newUser, role: e.target.value })}
                                style={{ width: '100%', padding: '0.6rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}
                            >
                                <option value="user">Member</option>
                                <option value="tenant_admin">Admin</option>
                            </select>
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button type="button" className="btn" onClick={() => setIsCreating(false)} style={{ border: '1px solid var(--border-subtle)' }}>Cancel</button>
                            <button type="submit" className="btn" style={{ backgroundColor: 'var(--accent-primary)', color: 'white' }}>Send Invite</button>
                        </div>
                    </form>
                </div>
            )}

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead style={{ backgroundColor: 'var(--bg-app)', borderBottom: '1px solid var(--border-subtle)' }}>
                        <tr>
                            <th style={{ padding: '1rem', fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Member</th>
                            <th style={{ padding: '1rem', fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Role</th>
                            <th style={{ padding: '1rem', fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Joined</th>
                            <th style={{ padding: '1rem', fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map(u => (
                            <tr key={u.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                                <td style={{ padding: '1rem' }}>
                                    <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{u.full_name}</div>
                                    <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{u.email}</div>
                                </td>
                                <td style={{ padding: '1rem' }}>
                                    <span style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.25rem',
                                        padding: '0.25rem 0.75rem',
                                        borderRadius: '9999px',
                                        fontSize: '0.75rem',
                                        fontWeight: 600,
                                        backgroundColor: u.role === 'tenant_admin' ? 'var(--accent-light)' : 'var(--bg-app)',
                                        color: u.role === 'tenant_admin' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                                        border: '1px solid transparent',
                                        borderColor: u.role === 'tenant_admin' ? 'transparent' : 'var(--border-subtle)'
                                    }}>
                                        {u.role === 'tenant_admin' ? <Shield size={12} /> : <User size={12} />}
                                        {u.role === 'tenant_admin' ? 'Admin' : 'Member'}
                                    </span>
                                </td>
                                <td style={{ padding: '1rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                                    {new Date(u.created_at).toLocaleDateString()}
                                </td>
                                <td style={{ padding: '1rem' }}>
                                    <button
                                        className="btn"
                                        onClick={() => handleDeleteUser(u.id)}
                                        style={{ color: '#ef4444', padding: '0.5rem', border: '1px solid #fee2e2', backgroundColor: '#fef2f2' }}
                                        title="Remove User"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
