import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useWallet } from '../hooks/useWallet';
import { Calendar, Users, DollarSign, CheckCircle, LogOut, Settings, Wallet, Clock } from 'lucide-react';
import WalletButton from '../components/WalletButton';
import ProfileEditor from '../components/ProfileEditor';
import SessionList from '../components/SessionList';
import DocumentUpload from '../components/DocumentUpload';

export default function TutorDashboard() {
    const { userInfo, logout } = useAuth();
    const { account, balance } = useWallet();
    const [isEditingProfile, setIsEditingProfile] = useState(false);

    // Mock statistics
    const stats = [
        { label: 'Total Earnings', value: '$1,240', icon: <DollarSign size={20} />, color: '#10b981' },
        { label: 'Active Students', value: '12', icon: <Users size={20} />, color: '#6366f1' },
        { label: 'Pending Requests', value: '3', icon: <Calendar size={20} />, color: '#f59e0b' },
    ];

    return (
        <div className="container animate-fade">
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3rem' }}>
                <div>
                    <h1 style={{ fontSize: '2rem' }}>Welcome, {userInfo?.name}</h1>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <p style={{ color: 'var(--text-muted)', margin: 0 }}>You have 3 new student requests pending.</p>
                        {account && (
                            <p style={{ fontSize: '0.85rem', color: 'var(--primary)', fontWeight: 'bold', margin: 0 }}>
                                Connected: {account.slice(0, 6)}...{account.slice(-4)} | {parseFloat(balance).toFixed(4)} POL
                            </p>
                        )}
                        <button className="btn glass-pane" style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem', width: 'fit-content' }} onClick={() => setIsEditingProfile(true)}>Edit Profile</button>
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <WalletButton />
                    <button className="btn glass-pane" onClick={() => window.location.reload()} style={{ fontSize: '0.8rem', color: 'var(--warning)' }}>
                        Emergency Reset
                    </button>
                    <button className="btn glass-pane" onClick={logout} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <LogOut size={18} /> Logout
                    </button>
                </div>
            </header>

            <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
                {stats.map((stat, i) => (
                    <div key={i} className="glass-pane" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{ padding: '0.75rem', borderRadius: '0.75rem', background: `${stat.color}22`, color: stat.color }}>
                            {stat.icon}
                        </div>
                        <div>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{stat.label}</p>
                            <h3 style={{ fontSize: '1.5rem' }}>{stat.value}</h3>
                        </div>
                    </div>
                ))}
            </section>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
                <section>
                    <SessionList />
                    <DocumentUpload />
                </section>

                <section className="glass-pane" style={{ padding: '2rem' }}>
                    <h2 style={{ marginBottom: '1.5rem' }}>Status</h2>
                    <div style={{ textAlign: 'center' }}>
                        <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: userInfo?.verified ? 'var(--success)22' : 'var(--warning)22', color: userInfo?.verified ? 'var(--success)' : 'var(--warning)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem' }}>
                            {userInfo?.verified ? <CheckCircle size={40} /> : <Clock size={40} />}
                        </div>
                        <h3>{userInfo?.verified ? 'Verified Tutor' : 'Pending Verification'}</h3>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.5rem' }}>
                            {userInfo?.verified ? 'Your credentials have been verified by the blockchain admin.' : 'Please upload documents to get verified.'}
                        </p>
                    </div>
                </section>
            </div>
            <ProfileEditor isOpen={isEditingProfile} onClose={() => setIsEditingProfile(false)} />
        </div>
    );
}
