import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Mail, Lock, User, Loader2, GraduationCap, School, ArrowRight } from 'lucide-react';

export default function Auth() {
    const [isLogin, setIsLogin] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();
    const { login, signup } = useAuth();

    const [formData, setFormData] = useState({
        email: '',
        password: '',
        confirmPassword: '',
        role: 'student',
        name: ''
    });

    const handleToggle = () => {
        setIsLogin(!isLogin);
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            if (isLogin) {
                await login(formData.email, formData.password);
                navigate('/');
            } else {
                if (formData.password !== formData.confirmPassword) {
                    throw new Error("Passwords don't match");
                }
                if (formData.password.length < 6) {
                    throw new Error("Password must be at least 6 characters");
                }
                await signup(formData.email, formData.password, formData.role, {
                    name: formData.name,
                    displayName: formData.name
                });
                navigate('/');
            }
        } catch (err) {
            console.error("Auth error:", err);
            const message = err.message || "An unexpected error occurred";
            if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
                setError('Invalid email or password.');
            } else if (err.code === 'auth/email-already-in-use') {
                setError('This email is already registered. Please sign in instead.');
            } else if (err.code === 'auth/weak-password') {
                setError('Password is too weak. Use at least 6 characters.');
            } else {
                setError(message);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container animate-fade" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '90vh' }}>
            <div className="glass-pane" style={{
                padding: '3rem',
                width: '100%',
                maxWidth: '900px',
                display: 'grid',
                gridTemplateColumns: window.innerWidth > 768 ? '1.2fr 1fr' : '1fr',
                gap: '3rem',
                border: '1px solid rgba(255,255,255,0.1)',
                overflow: 'hidden'
            }}>
                {/* Visual Side */}
                <div style={{
                    display: window.innerWidth > 768 ? 'flex' : 'none',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    padding: '2rem',
                    background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.1) 0%, rgba(30, 64, 175, 0.1) 100%)',
                    borderRadius: '1.5rem',
                    border: '1px solid rgba(255,255,255,0.05)'
                }}>
                    <h2 style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '1rem', background: 'linear-gradient(to right, #fff, #94a3b8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                        TutorConnect V2
                    </h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', lineHeight: '1.6', marginBottom: '2rem' }}>
                        A secure, decentralized platform where knowledge meets ambition. Connect with top tutors or empower students worldwide.
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <div style={{ padding: '0.75rem', borderRadius: '0.75rem', background: 'rgba(255,255,255,0.05)' }}>
                                <Lock size={20} className="text-secondary" />
                            </div>
                            <span>Secure Firebase Authentication</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <div style={{ padding: '0.75rem', borderRadius: '0.75rem', background: 'rgba(255,255,255,0.05)' }}>
                                <User size={20} className="text-secondary" />
                            </div>
                            <span>Role-based access (Tutor/Student)</span>
                        </div>
                    </div>
                </div>

                {/* Form Side */}
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', background: 'rgba(255,255,255,0.05)', padding: '0.4rem', borderRadius: '0.75rem' }}>
                        <button
                            onClick={() => setIsLogin(true)}
                            className="btn"
                            style={{
                                flex: 1,
                                background: isLogin ? 'var(--primary)' : 'transparent',
                                color: isLogin ? 'white' : 'var(--text-muted)',
                                boxShadow: isLogin ? '0 4px 12px rgba(124, 58, 237, 0.3)' : 'none',
                                transition: 'all 0.3s ease'
                            }}
                        >
                            Sign In
                        </button>
                        <button
                            onClick={() => setIsLogin(false)}
                            className="btn"
                            style={{
                                flex: 1,
                                background: !isLogin ? 'var(--primary)' : 'transparent',
                                color: !isLogin ? 'white' : 'var(--text-muted)',
                                boxShadow: !isLogin ? '0 4px 12px rgba(124, 58, 237, 0.3)' : 'none',
                                transition: 'all 0.3s ease'
                            }}
                        >
                            Sign Up
                        </button>
                    </div>

                    <h3 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.5rem' }}>
                        {isLogin ? 'Welcome Back' : 'Get Started'}
                    </h3>
                    <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                        {isLogin ? 'Sign in to access your dashboard' : 'Create an account to join the community'}
                    </p>

                    {error && (
                        <div className="error-animate" style={{
                            background: 'rgba(239, 68, 68, 0.1)',
                            border: '1px solid rgba(239, 68, 68, 0.2)',
                            color: '#f87171',
                            padding: '0.75rem',
                            borderRadius: '0.5rem',
                            marginBottom: '1.5rem',
                            fontSize: '0.85rem'
                        }}>
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                        {!isLogin && (
                            <>
                                <div className="input-group">
                                    <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Role</label>
                                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                                        <button
                                            type="button"
                                            onClick={() => setFormData({ ...formData, role: 'student' })}
                                            className="glass-pane"
                                            style={{
                                                flex: 1,
                                                padding: '0.75rem',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '0.5rem',
                                                border: formData.role === 'student' ? '1px solid var(--primary)' : '1px solid var(--border)',
                                                background: formData.role === 'student' ? 'rgba(124, 58, 237, 0.1)' : 'transparent'
                                            }}
                                        >
                                            <School size={16} color={formData.role === 'student' ? 'var(--primary)' : 'currentColor'} />
                                            <span>Student</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setFormData({ ...formData, role: 'tutor' })}
                                            className="glass-pane"
                                            style={{
                                                flex: 1,
                                                padding: '0.75rem',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '0.5rem',
                                                border: formData.role === 'tutor' ? '1px solid var(--primary)' : '1px solid var(--border)',
                                                background: formData.role === 'tutor' ? 'rgba(124, 58, 237, 0.1)' : 'transparent'
                                            }}
                                        >
                                            <GraduationCap size={16} color={formData.role === 'tutor' ? 'var(--primary)' : 'currentColor'} />
                                            <span>Tutor</span>
                                        </button>
                                    </div>
                                </div>
                                <div className="input-group">
                                    <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Full Name</label>
                                    <div style={{ position: 'relative' }}>
                                        <User size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                                        <input
                                            type="text"
                                            placeholder="John Doe"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            required
                                            className="glass-pane"
                                            style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 3rem', background: 'rgba(255,255,255,0.05)' }}
                                        />
                                    </div>
                                </div>
                            </>
                        )}

                        <div className="input-group">
                            <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Email</label>
                            <div style={{ position: 'relative' }}>
                                <Mail size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                                <input
                                    type="email"
                                    placeholder="email@example.com"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    required
                                    className="glass-pane"
                                    style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 3rem', background: 'rgba(255,255,255,0.05)' }}
                                />
                            </div>
                        </div>

                        <div className="input-group">
                            <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Password</label>
                            <div style={{ position: 'relative' }}>
                                <Lock size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                                <input
                                    type="password"
                                    placeholder="••••••••"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    required
                                    className="glass-pane"
                                    style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 3rem', background: 'rgba(255,255,255,0.05)' }}
                                />
                            </div>
                        </div>

                        {!isLogin && (
                            <div className="input-group">
                                <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Confirm Password</label>
                                <div style={{ position: 'relative' }}>
                                    <Lock size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                                    <input
                                        type="password"
                                        placeholder="••••••••"
                                        value={formData.confirmPassword}
                                        onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                        required
                                        className="glass-pane"
                                        style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 3rem', background: 'rgba(255,255,255,0.05)' }}
                                    />
                                </div>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="btn btn-primary"
                            style={{
                                marginTop: '0.5rem',
                                padding: '0.85rem',
                                display: 'flex',
                                justifyContent: 'center',
                                alignItems: 'center',
                                gap: '0.75rem',
                                fontWeight: '600'
                            }}
                        >
                            {loading ? <Loader2 size={18} className="animate-spin" /> : (isLogin ? 'Sign In' : 'Create Account')}
                            {!loading && <ArrowRight size={18} />}
                        </button>
                    </form>

                    <div style={{ marginTop: '2rem', textAlign: 'center' }}>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            {isLogin ? "Don't have an account?" : "Already have an account?"} {' '}
                            <span
                                onClick={handleToggle}
                                style={{ color: 'var(--primary)', fontWeight: '600', cursor: 'pointer', borderBottom: '1px solid transparent' }}
                                onMouseOver={(e) => e.target.style.borderBottom = '1px solid var(--primary)'}
                                onMouseOut={(e) => e.target.style.borderBottom = '1px solid transparent'}
                            >
                                {isLogin ? 'Sign up for free' : 'Sign in here'}
                            </span>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
