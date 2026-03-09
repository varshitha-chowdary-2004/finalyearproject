import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { GraduationCap, School, Loader2, ArrowRight } from 'lucide-react';

export default function Onboarding() {
    const { user, completeProfile } = useAuth();
    const [role, setRole] = useState('student');
    const [name, setName] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!name) return setError("Please enter your name");

        setLoading(true);
        setError('');
        try {
            await completeProfile(role, { name });
            navigate('/');
        } catch (err) {
            console.error("Onboarding error:", err);
            setError("Failed to complete profile. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container animate-fade" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
            <div className="glass-pane" style={{ padding: '3.5rem', width: '100%', maxWidth: '500px', border: '1px solid rgba(255,255,255,0.1)' }}>
                <h1 style={{ marginBottom: '0.5rem', textAlign: 'center', fontSize: '2rem', fontWeight: '800' }}>Complete Your Profile</h1>
                <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: '2.5rem' }}>
                    Welcome, {user?.email}! Just one last step to set up your account.
                </p>

                {error && (
                    <div style={{
                        background: 'rgba(239, 68, 68, 0.1)',
                        border: '1px solid rgba(239, 68, 68, 0.2)',
                        color: '#f87171',
                        padding: '0.75rem',
                        borderRadius: '0.5rem',
                        marginBottom: '1.5rem',
                        textAlign: 'center'
                    }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                    <div className="input-group">
                        <label style={{ display: 'block', marginBottom: '1rem', color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center' }}>
                            I am joining as a...
                        </label>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <button
                                type="button"
                                onClick={() => setRole('student')}
                                className={`btn ${role === 'student' ? 'btn-primary' : 'glass-pane'}`}
                                style={{
                                    flex: 1,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    padding: '1.5rem',
                                    border: role === 'student' ? 'none' : '1px solid var(--border)',
                                    transition: 'all 0.3s ease'
                                }}
                            >
                                <School size={32} />
                                <span style={{ fontWeight: '600' }}>Student</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setRole('tutor')}
                                className={`btn ${role === 'tutor' ? 'btn-primary' : 'glass-pane'}`}
                                style={{
                                    flex: 1,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    padding: '1.5rem',
                                    border: role === 'tutor' ? 'none' : '1px solid var(--border)',
                                    transition: 'all 0.3s ease'
                                }}
                            >
                                <GraduationCap size={32} />
                                <span style={{ fontWeight: '600' }}>Tutor</span>
                            </button>
                        </div>
                    </div>

                    <div className="input-group">
                        <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>Full Name</label>
                        <input
                            type="text"
                            className="glass-pane"
                            style={{ width: '100%', padding: '0.85rem 1.25rem', background: 'rgba(255,255,255,0.05)', color: 'white' }}
                            placeholder="How should we call you?"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="btn btn-primary"
                        style={{
                            marginTop: '0.5rem',
                            padding: '1rem',
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            gap: '0.75rem',
                            fontSize: '1rem',
                            fontWeight: '600'
                        }}
                    >
                        {loading ? <Loader2 size={20} className="animate-spin" /> : 'Finish Setup'}
                        {!loading && <ArrowRight size={20} />}
                    </button>
                </form>
            </div>
        </div>
    );
}
