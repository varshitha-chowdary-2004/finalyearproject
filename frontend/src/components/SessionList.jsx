import React, { useEffect, useState } from 'react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { useWallet } from '../hooks/useWallet';
import { ethers } from 'ethers';
import { Clock, Video, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { CONTRACT_ADDRESSES, CONTRACT_ABIS } from '../config/contracts';
import ReviewModal from './ReviewModal';
import { supabase } from '../supabase';
export default function SessionList() {
    const { userInfo } = useAuth();
    const { signer } = useWallet();
    const [sessions, setSessions] = useState([]);
    const [loadingAction, setLoadingAction] = useState(null);
    const [confirmModal, setConfirmModal] = useState(null); // { type: 'start'|'join', session: object }
    const [reviewSession, setReviewSession] = useState(null);
    const [activeTab, setActiveTab] = useState('active'); // 'active' | 'history'

    const filteredSessions = sessions.filter(session => {
        if (activeTab === 'active') {
            // Include 'active' sessions in the ongoing tab
            return session.status === 'created' || session.status === 'confirmed' || session.status === 'active';
        } else {
            return session.status === 'completed' || session.status === 'cancelled';
        }
    });

    useEffect(() => {
        if (!userInfo) return;

        const field = userInfo.role === 'student' ? 'studentId' : 'tutorId';
        const q = query(collection(db, 'sessions'), where(field, '==', userInfo.uid));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setSessions(docs.sort((a, b) => b.createdAt - a.createdAt));
        });

        return () => unsubscribe();
    }, [userInfo]);

    const getStatusColor = (status) => {
        switch (status) {
            case 'created': return 'var(--warning)';
            case 'confirmed': return 'var(--primary)';
            case 'active': return 'var(--primary)';
            case 'completed': return 'var(--success)';
            case 'cancelled': return 'var(--secondary)';
            default: return 'var(--text-muted)';
        }
    };

    const initiateConfirmStart = (session) => {
        setConfirmModal({ type: 'start', session });
    };

    const handleConfirmStart = async () => {
        if (!confirmModal || !confirmModal.session) return;
        const session = confirmModal.session;
        setConfirmModal(null);

        if (!signer) return alert("Please connect wallet");

        // Safety Check: Ensure connected wallet matches the role
        // For Tutor: must be the tutor's wallet
        // For Student: must be the student's wallet
        // But here we rely on the signer. Wait, does session store wallet addresses? Yes.
        // session.walletAddress is likely the STUDENT'S address (from creation).
        // The Tutor's wallet address is in their user profile (tutor.walletAddress).
        // Let's check against current account.
        // 🛠️ Defended Wallet Check
        const currentAddress = (await signer.getAddress()).toLowerCase();
        const expectedStudent = (session.walletAddress || "").toLowerCase();
        const expectedTutor = (session.tutorWalletAddress || "").toLowerCase();

        if (userInfo.role === 'tutor' && expectedTutor && currentAddress !== expectedTutor) {
            return alert(`Wallet Mismatch!\n\nYou are logged in as Tutor (${userInfo.name}), but your MetaMask is connected to: ${currentAddress.slice(0, 6)}...\n\nThe booking was made for Tutor wallet: ${expectedTutor.slice(0, 6)}...\n\nACTION: Switch your MetaMask account!`);
        }

        if (userInfo.role === 'student' && expectedStudent && currentAddress !== expectedStudent) {
            return alert(`Wallet Mismatch!\n\nYou are logged in as Student (${userInfo.name}), but your MetaMask is connected to: ${currentAddress.slice(0, 6)}...\n\nThe booking was made using Student wallet: ${expectedStudent.slice(0, 6)}...\n\nACTION: Switch your MetaMask account!`);
        }

        if (!session.blockchainSessionId) {
            console.error("Missing blockchainSessionId for session:", session);
            return alert("Invalid session data: No blockchain ID found. Check Firestore.");
        }

        setLoadingAction(session.id);

        try {
            console.log("Starting Confirm Transaction for Session:", session.blockchainSessionId);
            const contract = new ethers.Contract(CONTRACT_ADDRESSES.SessionEscrow, CONTRACT_ABIS.SessionEscrow, signer);
            console.log("Contract instance created at:", CONTRACT_ADDRESSES.SessionEscrow);
            const tx = await contract.confirmStart(session.blockchainSessionId, {
                gasLimit: 300000,
                maxPriorityFeePerGas: ethers.parseUnits("30", "gwei"),
                maxFeePerGas: ethers.parseUnits("60", "gwei")
            });
            await tx.wait();

            await updateDoc(doc(db, 'sessions', session.id), {
                status: 'confirmed'
            });
            // Toast notification would be better here
        } catch (err) {
            console.error(err);
            alert("Action failed: " + err.message);
        }
        setLoadingAction(null);
    };

    // Dynamic Signed URL Generation (Solves 'Bucket not found' if private)
    const handleWatchRecording = async (session) => {
        if (!session.recordingUrl) return;

        // Extract filename from URL (Hack: works if URL is standard Supabase Public URL)
        // URL format: .../recordings/session-ID-TIMESTAMP.txt
        const parts = session.recordingUrl.split('/');
        const filename = parts[parts.length - 1];

        alert(`Generating Info...\nExpecting Filename: ${filename}\nOriginal URL: ${session.recordingUrl}`);

        try {
            // Try to generate a signed URL (valid for 1 hour)
            const { data, error } = await supabase.storage
                .from('recordings')
                .createSignedUrl(filename, 3600);

            if (error) {
                console.error("Signed URL Error:", error);
                // Fallback to original if signed fails (maybe bucket IS public)
                window.open(session.recordingUrl, '_blank');
            } else {
                console.log("Signed URL generated:", data.signedUrl);
                window.open(data.signedUrl, '_blank');
            }
        } catch (e) {
            console.error(e);
            window.open(session.recordingUrl, '_blank');
        }
    };

    const initiateCancel = (session) => {
        setConfirmModal({ type: 'cancel', session });
    };

    const handleCancelSession = async () => {
        if (!confirmModal || !confirmModal.session) return;
        const session = confirmModal.session;
        setConfirmModal(null);

        if (!signer) return alert("Please connect wallet");

        // 🛠️ Defended Wallet Check
        const currentAddress = (await signer.getAddress()).toLowerCase();
        const expectedStudent = (session.walletAddress || "").toLowerCase();
        const expectedTutor = (session.tutorWalletAddress || "").toLowerCase();

        if (userInfo.role === 'tutor' && expectedTutor && currentAddress !== expectedTutor) {
            return alert(`Wallet Mismatch!\n\nYou are logged in as Tutor (${userInfo.name}), but your MetaMask is connected to: ${currentAddress.slice(0, 6)}...\n\nThe booking was made for Tutor wallet: ${expectedTutor.slice(0, 6)}...\n\nACTION: Switch your MetaMask account!`);
        }

        if (userInfo.role === 'student' && expectedStudent && currentAddress !== expectedStudent) {
            return alert(`Wallet Mismatch!\n\nYou are logged in as Student (${userInfo.name}), but your MetaMask is connected to: ${currentAddress.slice(0, 6)}...\n\nThe booking was made using Student wallet: ${expectedStudent.slice(0, 6)}...\n\nACTION: Switch your MetaMask account!`);
        }

        setLoadingAction(session.id);
        try {
            const contract = new ethers.Contract(CONTRACT_ADDRESSES.SessionEscrow, CONTRACT_ABIS.SessionEscrow, signer);
            const tx = await contract.cancelSession(session.blockchainSessionId, {
                gasLimit: 300000,
                maxPriorityFeePerGas: ethers.parseUnits("30", "gwei"),
                maxFeePerGas: ethers.parseUnits("60", "gwei")
            });
            await tx.wait();

            await updateDoc(doc(db, 'sessions', session.id), {
                status: 'cancelled'
            });
            alert("Session cancelled and funds refunded.");
        } catch (err) {
            console.error(err);
            alert("Action failed: " + (err.reason || err.message));
        }
        setLoadingAction(null);
    };

    const handleJoin = (sessionId) => {
        console.log("Joining Session ID:", sessionId);
        if (!sessionId) return alert("Invalid Session ID");
        window.open(`/session/${sessionId}`, '_blank');
    };

    return (
        <div className="glass-pane" style={{ padding: '2rem', marginTop: '2rem' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>My Sessions</h2>
            {sessions.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>No sessions found.</p>
            ) : (
                <>
                    {/* Tabs */}
                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)' }}>
                        <button
                            className={`btn ${activeTab === 'active' ? 'btn-primary' : ''}`}
                            style={{ borderRadius: '0.5rem 0.5rem 0 0', background: activeTab === 'active' ? 'var(--primary)' : 'transparent', color: activeTab === 'active' ? 'white' : 'var(--text-muted)' }}
                            onClick={() => setActiveTab('active')}
                        >
                            Upcoming & Ongoing
                        </button>
                        <button
                            className={`btn ${activeTab === 'history' ? 'btn-primary' : ''}`}
                            style={{ borderRadius: '0.5rem 0.5rem 0 0', background: activeTab === 'history' ? 'var(--primary)' : 'transparent', color: activeTab === 'history' ? 'white' : 'var(--text-muted)' }}
                            onClick={() => setActiveTab('history')}
                        >
                            History & Recordings
                        </button>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {filteredSessions.length === 0 ? (
                            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>No {activeTab} sessions.</p>
                        ) : (
                            filteredSessions.map(session => (
                                <div key={session.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', border: '1px solid var(--border)', borderRadius: '0.5rem', background: 'rgba(255,255,255,0.03)' }}>
                                    <div>
                                        <h4 style={{ marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            {userInfo.role === 'student' ? session.tutorName : session.studentName}
                                            <span style={{ fontSize: '0.75rem', padding: '0.1rem 0.5rem', borderRadius: '1rem', border: `1px solid ${getStatusColor(session.status)}`, color: getStatusColor(session.status), textTransform: 'capitalize' }}>
                                                {session.status === 'active' && (session.tutorConfirmedEnd || session.studentConfirmedEnd)
                                                    ? 'Awaiting End'
                                                    : session.status}
                                            </span>
                                        </h4>
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            <Clock size={14} /> {session.subject} • {session.amount} POL
                                        </p>
                                        <p style={{ color: 'var(--primary)', fontSize: '0.85rem', marginTop: '0.3rem' }}>
                                            Scheduled: {session.scheduledTime ? new Date(session.scheduledTime).toLocaleString() : 'As soon as possible'}
                                        </p>
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.2rem' }}>Session ID: {session.blockchainSessionId}</p>
                                    </div>

                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        {session.status === 'created' && (
                                            <button
                                                className="btn btn-primary"
                                                style={{ padding: '0.5rem 1rem', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                                                onClick={() => initiateConfirmStart(session)}
                                                disabled={loadingAction === session.id}
                                            >
                                                {loadingAction === session.id ? <Loader2 className="animate-spin" size={16} /> : 'Confirm Start'}
                                            </button>
                                        )}
                                        {session.status === 'confirmed' && (
                                            <>
                                                <button
                                                    className="btn btn-primary"
                                                    style={{ padding: '0.5rem 1rem', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                                                    onClick={() => handleJoin(session.id)}
                                                >
                                                    <Video size={16} /> Join
                                                </button>
                                                {/* Allow Cancel if within 10 minutes of start (or if start time not set but status confirmed - rare edge case) */}
                                                <button
                                                    className="btn"
                                                    style={{ padding: '0.5rem 1rem', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'var(--secondary)', color: 'white' }}
                                                    onClick={() => initiateCancel(session)}
                                                >
                                                    Cancel & Refund
                                                </button>
                                            </>
                                        )}
                                        {/* Play Recording Button */}
                                        {(session.status === 'completed' || session.status === 'cancelled') && session.recordingUrl && (
                                            <button
                                                className="btn"
                                                style={{ padding: '0.5rem 1rem', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'var(--success)', color: 'white' }}
                                                onClick={() => handleWatchRecording(session)}
                                            >
                                                <Video size={16} /> Watch Recording
                                            </button>
                                        )}

                                        {/* Rate Tutor Button */}
                                        {userInfo.role === 'student' && (session.status === 'completed' || session.status === 'cancelled') && !session.isReviewed && (
                                            <button
                                                className="btn btn-primary"
                                                style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                                                onClick={() => setReviewSession(session)}
                                            >
                                                Rate Tutor
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}

                        {/* Confirmation Modal */}
                        {confirmModal && (
                            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
                                <div className="glass-pane animate-fade" style={{ padding: '2rem', maxWidth: '400px', width: '90%' }}>
                                    <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <AlertCircle color="var(--primary)" /> {confirmModal.type === 'start' ? 'Confirm Action' : 'Cancel Session'}
                                    </h3>
                                    <p style={{ marginBottom: '1.5rem', color: 'var(--text-muted)' }}>
                                        {confirmModal.type === 'start'
                                            ? `Are you sure you want to start the session with ${userInfo.role === 'student' ? confirmModal.session.tutorName : confirmModal.session.studentName}?`
                                            : "Are you sure you want to cancel this session? You will be refunded if within 10 minutes of start."}
                                    </p>
                                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                                        <button className="btn glass-pane" onClick={() => setConfirmModal(null)}>Back</button>
                                        <button
                                            className={`btn ${confirmModal.type === 'start' ? 'btn-primary' : ''}`}
                                            style={{ background: confirmModal.type === 'cancel' ? 'var(--secondary)' : '', color: 'white' }}
                                            onClick={confirmModal.type === 'start' ? handleConfirmStart : handleCancelSession}
                                        >
                                            {confirmModal.type === 'start' ? 'Confirm' : 'Confirm Cancel'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* REVIEW MODAL FALLBACK */}
                        {reviewSession && (
                            <ReviewModal
                                isOpen={true}
                                onClose={() => setReviewSession(null)}
                                sessionData={reviewSession}
                                studentId={userInfo.uid}
                                tutorId={reviewSession.tutorId}
                            />
                        )}
                    </div>
                </>
            )
            }
        </div >
    );
}
