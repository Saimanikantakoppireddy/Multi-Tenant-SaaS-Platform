import { useState } from "react";
import api from "../services/api";
import { useNavigate, Link } from "react-router-dom";
import { LayoutDashboard } from "lucide-react";

export default function Register() {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        tenantName: "",
        subdomain: "",
        adminEmail: "",
        adminFullName: "",
        adminPassword: "",
        confirmPassword: ""
    });
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);

        // Validation
        if (formData.adminPassword !== formData.confirmPassword) {
            return setError("Passwords do not match");
        }
        if (formData.adminPassword.length < 8) {
            return setError("Password must be at least 8 characters");
        }

        setLoading(true);
        try {
            const res = await api.post("/auth/register-tenant", formData);
            if (res.data.success) {
                alert("Registration successful! Please login.");
                navigate("/login");
            }
        } catch (err) {
            setError(err.response?.data?.message || "Registration failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            height: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'var(--bg-app)',
            padding: 'var(--spacing-md)'
        }}>
            <div className="card" style={{ width: '100%', maxWidth: '500px', padding: 'var(--spacing-xl)' }}>
                <div style={{ textAlign: 'center', marginBottom: 'var(--spacing-lg)' }}>
                    <div style={{
                        display: 'inline-flex',
                        padding: 'var(--spacing-sm)',
                        borderRadius: 'var(--radius-lg)',
                        backgroundColor: 'var(--accent-light)',
                        marginBottom: 'var(--spacing-md)'
                    }}>
                        <LayoutDashboard size={32} color="var(--accent-primary)" />
                    </div>
                    <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>Register Organization</h1>
                    <p style={{ color: 'var(--text-secondary)', marginTop: 'var(--spacing-sm)' }}>Start your 14-day free trial</p>
                </div>

                {error && (
                    <div style={{
                        backgroundColor: '#fee2e2',
                        color: '#ef4444',
                        padding: 'var(--spacing-md)',
                        borderRadius: 'var(--radius-md)',
                        marginBottom: 'var(--spacing-lg)',
                        fontSize: '0.875rem'
                    }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, fontSize: '0.875rem' }}>Organization Name</label>
                        <input
                            className="input"
                            required
                            placeholder="Acme Corp"
                            value={formData.tenantName}
                            onChange={e => setFormData({ ...formData, tenantName: e.target.value })}
                            style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-app)', color: 'var(--text-primary)' }}
                        />
                    </div>

                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, fontSize: '0.875rem' }}>Subdomain</label>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                            <input
                                className="input"
                                required
                                placeholder="acme"
                                pattern="[a-z0-9-]+"
                                title="Lowercase letters, numbers, and hyphens only"
                                value={formData.subdomain}
                                onChange={e => setFormData({ ...formData, subdomain: e.target.value.toLowerCase() })}
                                style={{ flex: 1, padding: '0.75rem', borderRadius: 'var(--radius-md) 0 0 var(--radius-md)', border: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-app)', color: 'var(--text-primary)' }}
                            />
                            <span style={{ padding: '0.75rem', backgroundColor: 'var(--bg-app)', border: '1px solid var(--border-subtle)', borderLeft: 'none', borderRadius: '0 var(--radius-md) var(--radius-md) 0', color: 'var(--text-muted)' }}>.saas.com</span>
                        </div>
                    </div>

                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, fontSize: '0.875rem' }}>Admin Name</label>
                        <input
                            className="input"
                            required
                            placeholder="John Doe"
                            value={formData.adminFullName}
                            onChange={e => setFormData({ ...formData, adminFullName: e.target.value })}
                            style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-app)', color: 'var(--text-primary)' }}
                        />
                    </div>

                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, fontSize: '0.875rem' }}>Admin Email</label>
                        <input
                            className="input"
                            type="email"
                            required
                            placeholder="john@acme.com"
                            value={formData.adminEmail}
                            onChange={e => setFormData({ ...formData, adminEmail: e.target.value })}
                            style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-app)', color: 'var(--text-primary)' }}
                        />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-md)' }}>
                        <div>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, fontSize: '0.875rem' }}>Password</label>
                            <input
                                className="input"
                                type="password"
                                required
                                value={formData.adminPassword}
                                onChange={e => setFormData({ ...formData, adminPassword: e.target.value })}
                                style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-app)', color: 'var(--text-primary)' }}
                            />
                        </div>
                        <div>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500, fontSize: '0.875rem' }}>Confirm</label>
                            <input
                                className="input"
                                type="password"
                                required
                                value={formData.confirmPassword}
                                onChange={e => setFormData({ ...formData, confirmPassword: e.target.value })}
                                style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-app)', color: 'var(--text-primary)' }}
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            backgroundColor: 'var(--accent-primary)',
                            color: 'white',
                            padding: '0.75rem',
                            borderRadius: 'var(--radius-md)',
                            border: 'none',
                            fontWeight: 600,
                            cursor: 'pointer',
                            marginTop: 'var(--spacing-sm)',
                            opacity: loading ? 0.7 : 1
                        }}
                    >
                        {loading ? "Registering..." : "Create Account"}
                    </button>
                </form>

                <div style={{ textAlign: 'center', marginTop: 'var(--spacing-lg)', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    Already have an account? <Link to="/login" style={{ color: 'var(--accent-primary)', textDecoration: 'none', fontWeight: 600 }}>Login</Link>
                </div>
            </div>
        </div>
    );
}
