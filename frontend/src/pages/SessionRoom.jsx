import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useWallet } from '../hooks/useWallet';
import { db } from '../firebase';
import { doc, getDoc, updateDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { ethers } from 'ethers';
import { Loader2, Clock, AlertTriangle, CheckCircle2, Video } from 'lucide-react';
import RecordingControls from '../components/RecordingControls';
import ReviewModal from '../components/ReviewModal';
import { CONTRACT_ADDRESSES, CONTRACT_ABIS } from '../config/contracts';

export default function SessionRoom() {
    const { sessionId } = useParams();
    const { userInfo } = useAuth();
    const { signer } = useWallet();
    const navigate = useNavigate();
    const jitsiContainerRef = useRef(null);
    const [sessionData, setSessionData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [elapsedTime, setElapsedTime] = useState(0);
    const [jitsiApi, setJitsiApi] = useState(null);
    const [confirmModal, setConfirmModal] = useState(null);
    const [showReviewModal, setShowReviewModal] = useState(false);

    // Real-time listener for session data (Readiness and Expiry)
    useEffect(() => {
        if (!userInfo || !sessionId) return;

        console.log("Setting up Firestore listener for session:", sessionId);
        const unsub = onSnapshot(doc(db, 'sessions', sessionId), (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.data();
                setSessionData({ id: snapshot.id, ...data });

                // Security Check: Unauthorized user
                if (data.studentId !== userInfo.uid && data.tutorId !== userInfo.uid) {
                    alert("Unauthorized access");
                    navigate('/');
                    return;
                }

                // Prevent access if session is already finished (unless it's during end-flow)
                // For students, trigger the review modal once completed or cancelled
                if ((data.status === 'completed' || data.status === 'cancelled') && userInfo.role === 'student' && !showReviewModal) {
                    setShowReviewModal(true);
                }
                setLoading(false);
            } else {
                alert("Session not found");
                navigate('/');
            }
        }, (err) => {
            console.error("Firestore listener error:", err);
            setLoading(false);
        });

        return () => unsub();
    }, [sessionId, userInfo, navigate, showReviewModal]);

    // Timer logic for session duration (starts after both ready)
    useEffect(() => {
        if (!sessionData?.actualStartTime) return;

        const interval = setInterval(() => {
            const startTime = sessionData.actualStartTime.toDate().getTime();
            setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
        }, 1000);
        return () => clearInterval(interval);
    }, [sessionData?.actualStartTime]);

    // Initialize Jitsi (Only when both ready AND not ended)
    useEffect(() => {
        if (!loading && sessionData?.actualStartTime && !jitsiApi && sessionData.status === 'active') {
            console.log("Initializing Jitsi...");
            const domain = 'meet.jit.si';
            const options = {
                roomName: `TutorConnect-${sessionData.blockchainSessionId}`,
                width: '100%',
                height: '600px',
                parentNode: jitsiContainerRef.current,
                userInfo: {
                    displayName: userInfo.name
                },
                configOverwrite: {
                    startWithAudioMuted: true,
                    disableDeepLinking: true
                },
                interfaceConfigOverwrite: {
                    SHOW_JITSI_WATERMARK: false
                }
            };
            const api = new window.JitsiMeetExternalAPI(domain, options);
            setJitsiApi(api);

            api.addEventListener('videoConferenceLeft', () => {
                alert("You left the conference.");
            });
        }
    }, [loading, sessionData?.actualStartTime, userInfo, jitsiApi, sessionData?.status]);

    const handleMarkReady = async () => {
        if (!sessionData) return;
        const isTutor = userInfo.role === 'tutor';
        const update = {
            [isTutor ? 'tutorReady' : 'studentReady']: true
        };

        // If both will be ready after this update, set the start time and status
        if ((isTutor && sessionData.studentReady) || (!isTutor && sessionData.tutorReady)) {
            update.actualStartTime = serverTimestamp();
            update.status = 'active';
        }

        try {
            await updateDoc(doc(db, 'sessions', sessionId), update);
        } catch (err) {
            console.error("Error updating readiness:", err);
            alert("Failed to mark ready");
        }
    };

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    const initiateEndSession = () => setConfirmModal({ type: 'end' });
    const initiateCancelSession = () => setConfirmModal({ type: 'cancel' });

    const handleConfirmAction = async () => {
        if (!confirmModal) return;
        const type = confirmModal.type;
        setConfirmModal(null);

        if (type === 'end') await finalizeEndSession();
        else if (type === 'cancel') await finalizeCancelSession();
    };

    const finalizeEndSession = async () => {
        if (!signer) return alert("Connect Wallet");
        try {
            const contract = new ethers.Contract(CONTRACT_ADDRESSES.SessionEscrow, CONTRACT_ABIS.SessionEscrow, signer);
            const metadataStr = JSON.stringify({
                sessionId: sessionData.id,
                timestamp: Date.now(),
                recording: sessionData.recordingUrl || "none",
                tutor: sessionData.tutorId,
                student: sessionData.studentId
            });
            const hash = ethers.id(metadataStr);

            const tx = await contract.confirmEnd(sessionData.blockchainSessionId, hash, {
                gasLimit: 400000,
                maxPriorityFeePerGas: ethers.parseUnits("30", "gwei"),
                maxFeePerGas: ethers.parseUnits("60", "gwei")
            });
            await tx.wait();

            const isTutor = userInfo.role === 'tutor';
            const update = {
                [isTutor ? 'tutorConfirmedEnd' : 'studentConfirmedEnd']: true
            };

            // Only mark as fully completed if the other party has already confirmed
            if ((isTutor && sessionData.studentConfirmedEnd) || (!isTutor && sessionData.tutorConfirmedEnd)) {
                update.status = 'completed';
                update.metadataHash = hash;
            }

            await updateDoc(doc(db, 'sessions', sessionId), update);

            alert(isTutor && !sessionData.studentConfirmedEnd
                ? "Confirmation sent. Waiting for student to also confirm to release funds."
                : "Session finalized and funds released.");

            if (userInfo.role === 'student' && update.status === 'completed') {
                setShowReviewModal(true);
            } else if (userInfo.role === 'student') {
                // DON'T navigate away. Stay to show the review modal once the other party confirms.
                alert("Confirmation recorded. The tutor will receive funds once they also confirm the end.");
            } else if (update.status === 'completed') {
                navigate('/');
            } else {
                // Tutor confirmed first
                alert("Confirmation sent. Waiting for student to also confirm.");
            }
        } catch (err) {
            console.error(err);
            alert("Error ending session: " + err.message);
        }
    };

    const finalizeCancelSession = async () => {
        if (!signer) return alert("Connect Wallet");
        try {
            const contract = new ethers.Contract(CONTRACT_ADDRESSES.SessionEscrow, CONTRACT_ABIS.SessionEscrow, signer);
            const tx = await contract.cancelSession(sessionData.blockchainSessionId, {
                gasLimit: 400000,
                maxPriorityFeePerGas: ethers.parseUnits("30", "gwei"),
                maxFeePerGas: ethers.parseUnits("60", "gwei")
            });
            await tx.wait();
            await updateDoc(doc(db, 'sessions', sessionId), { status: 'cancelled' });

            if (userInfo.role === 'student') {
                setShowReviewModal(true);
            } else {
                alert("Session cancelled.");
                navigate('/');
            }
        } catch (err) {
            console.error(err);
            alert("Cancellation failed: " + err.message);
        }
    };

    if (loading) return <div className="container center"><Loader2 className="animate-spin" /></div>;

    // Show Review Modal if session ended/cancelled
    if (showReviewModal && userInfo.role === 'student') {
        return (
            <ReviewModal
                isOpen={true}
                onClose={() => navigate('/')}
                sessionData={sessionData}
                studentId={userInfo.uid}
                tutorId={sessionData.tutorId}
            />
        );
    }

    // Waiting Room UI
    if (!sessionData?.actualStartTime) {
        const isReady = userInfo.role === 'tutor' ? sessionData?.tutorReady : sessionData?.studentReady;
        const otherReady = userInfo.role === 'tutor' ? sessionData?.studentReady : sessionData?.tutorReady;

        return (
            <div className="container center animate-fade" style={{ minHeight: '70vh' }}>
                <div className="glass-pane" style={{ padding: '3.5rem', width: '100%', maxWidth: '600px', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
                        <Clock size={48} style={{ marginBottom: '1rem', color: 'var(--primary)' }} />
                        <h1 style={{ fontSize: '2rem', fontWeight: '800' }}>Waiting Room</h1>
                        <p style={{ color: 'var(--text-muted)' }}>Session: {sessionData.subject} with {userInfo.role === 'student' ? sessionData.tutorName : sessionData.studentName}</p>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '3rem' }}>
                        <div style={{ textAlign: 'center', padding: '1.5rem', borderRadius: '1rem', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)' }}>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Student Status</p>
                            {sessionData?.studentReady ? <div style={{ color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><CheckCircle2 size={18} /> Ready</div> : <div style={{ color: 'var(--text-muted)' }}>Not Ready</div>}
                        </div>
                        <div style={{ textAlign: 'center', padding: '1.5rem', borderRadius: '1rem', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)' }}>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Tutor Status</p>
                            {sessionData?.tutorReady ? <div style={{ color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}><CheckCircle2 size={18} /> Ready</div> : <div style={{ color: 'var(--text-muted)' }}>Not Ready</div>}
                        </div>
                    </div>

                    {!isReady ? (
                        <button className="btn btn-primary" style={{ width: '100%', padding: '1.25rem', fontSize: '1.1rem', fontWeight: '600' }} onClick={handleMarkReady}>
                            I am Ready to Start
                        </button>
                    ) : (
                        <div style={{ textAlign: 'center', padding: '1rem', background: 'rgba(124, 58, 237, 0.1)', borderRadius: '0.75rem', color: 'var(--primary)', fontWeight: '600' }}>
                            Waiting for the other party to join...
                        </div>
                    )}

                    <p style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2rem' }}>
                        Note: Once both are ready, the session will officially begin.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="container animate-fade">
            <header style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h2>{sessionData?.subject} Session</h2>
                    <p style={{ color: 'var(--text-muted)' }}>with {userInfo.role === 'student' ? sessionData?.tutorName : sessionData?.studentName}</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
                    <div className="glass-pane" style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Clock size={16} /> {formatTime(elapsedTime)}
                    </div>

                    <RecordingControls sessionId={sessionId} />

                    {userInfo.role === 'student' && elapsedTime < 600 && !sessionData?.tutorConfirmedEnd && (
                        <button className="btn" style={{ background: 'var(--secondary)' }} onClick={initiateCancelSession}>
                            <AlertTriangle size={16} /> Cancel (Refund)
                        </button>
                    )}
                    <button
                        className="btn btn-primary"
                        onClick={initiateEndSession}
                        disabled={(userInfo.role === 'tutor' && sessionData?.tutorConfirmedEnd) || (userInfo.role === 'student' && sessionData?.studentConfirmedEnd)}
                    >
                        {((userInfo.role === 'tutor' && sessionData?.tutorConfirmedEnd) || (userInfo.role === 'student' && sessionData?.studentConfirmedEnd))
                            ? 'Awaiting Other Party...'
                            : 'End Session & Release Funds'}
                    </button>
                </div>
            </header>

            {/* Confirmation Status Info */}
            {(sessionData?.tutorConfirmedEnd || sessionData?.studentConfirmedEnd) && sessionData.status !== 'completed' && (
                <div style={{ padding: '1rem', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)', borderRadius: '0.5rem', marginBottom: '1rem', textAlign: 'center', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                    <CheckCircle2 size={18} style={{ verticalAlign: 'middle', marginRight: '0.5rem' }} />
                    {sessionData.tutorConfirmedEnd ? 'Tutor' : 'Student'} has confirmed the session end.
                    Waiting for {sessionData.tutorConfirmedEnd ? 'Student' : 'Tutor'} to confirm on the blockchain to release funds.
                </div>
            )}

            <div
                ref={jitsiContainerRef}
                style={{ borderRadius: '1rem', overflow: 'hidden', border: '1px solid var(--border)', background: '#000' }}
            />

            {confirmModal && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
                    <div className="glass-pane animate-fade" style={{ padding: '2rem', maxWidth: '400px', width: '90%' }}>
                        <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <AlertTriangle color="var(--primary)" /> Confirm Action
                        </h3>
                        <p style={{ marginBottom: '1.5rem', color: 'var(--text-muted)' }}>
                            {confirmModal.type === 'end'
                                ? "Are you sure you want to end the session? This will finalize the transaction and release funds to the tutor."
                                : "Are you sure you want to cancel? This will refund the amount to your wallet."}
                        </p>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                            <button className="btn glass-pane" onClick={() => setConfirmModal(null)}>Cancel</button>
                            <button className="btn btn-primary" onClick={handleConfirmAction}>Confirm</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
