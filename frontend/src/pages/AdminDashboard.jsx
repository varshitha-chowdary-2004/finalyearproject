import React, { useEffect, useState } from 'react';
import { db } from '../firebase';
import { collection, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import { useWallet } from '../hooks/useWallet';
import { ethers } from 'ethers';
import { CheckCircle, XCircle, FileText, Loader2, Shield, LogOut } from 'lucide-react';
import CryptoJS from 'crypto-js';
import { CONTRACT_ADDRESSES, CONTRACT_ABIS } from '../config/contracts';

import { useAuth } from '../contexts/AuthContext';

export default function AdminDashboard() {
    const { logout } = useAuth(); // Get logout from context
    const { signer } = useWallet();
    const [tutors, setTutors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(null);
    const [decryptedImage, setDecryptedImage] = useState(null); // Modal state

    useEffect(() => {
        const fetchPendingTutors = async () => {
            setLoading(true);
            try {
                // Query users where role is tutor AND verificationStatus is pending
                const q = query(collection(db, 'users'), where('role', '==', 'tutor'), where('verificationStatus', '==', 'pending'));
                const querySnapshot = await getDocs(q);
                const tutorList = querySnapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));
                setTutors(tutorList);
            } catch (err) {
                console.error("Error fetching tutors:", err);
            }
            setLoading(false);
        };

        fetchPendingTutors();
    }, []);

    const handleVerify = async (tutor) => {
        if (!signer) {
            alert("Connect wallet first");
            return;
        }

        setActionLoading(tutor.id);
        try {
            // 1. Contract Interaction (On-Chain)
            const contract = new ethers.Contract(CONTRACT_ADDRESSES.TutorRegistry, CONTRACT_ABIS.TutorRegistry, signer);
            console.log("Verifying tutor on-chain...", tutor.walletAddress);

            // Note: In a real system, we'd use the actual wallet address from tutor data
            // If tutor.walletAddress doesn't exist, we might have an issue.
            const targetAddress = tutor.walletAddress || tutor.id; // Fallback to ID if address not stored separately

            const tx = await contract.verifyTutor(targetAddress, tutor.documentCid, {
                gasLimit: 300000,
                maxPriorityFeePerGas: ethers.parseUnits("30", "gwei"),
                maxFeePerGas: ethers.parseUnits("60", "gwei")
            });
            await tx.wait();

            // 2. Database Update
            await updateDoc(doc(db, 'users', tutor.id), {
                verificationStatus: 'verified',
                verified: true
            });

            setTutors(prev => prev.filter(t => t.id !== tutor.id));
            alert(`Tutor ${tutor.name} verified successfully!`);
        } catch (err) {
            console.error("Verification error:", err);
            alert("Verification failed: " + err.message);
        }
        setActionLoading(null);
    };

    const handleReject = async (tutor) => {
        if (!confirm(`Are you sure you want to reject ${tutor.name}?`)) return;

        try {
            await updateDoc(doc(db, 'users', tutor.id), {
                verificationStatus: 'rejected',
                verified: false
            });
            setTutors(prev => prev.filter(t => t.id !== tutor.id));
            alert("Tutor rejected.");
        } catch (err) {
            console.error("Rejection error:", err);
            alert("Action failed");
        }
    };

    return (
        <div className="container animate-fade">
            <header style={{ marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 style={{ fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <Shield size={32} /> Admin Dashboard
                    </h1>
                    <p style={{ color: 'var(--text-muted)' }}>Manage platform integrity and verify tutor credentials.</p>
                </div>
                <button className="btn glass-pane" onClick={logout} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <LogOut size={18} /> Logout
                </button>
            </header>

            <section className="glass-pane" style={{ padding: '2rem' }}>
                <h2 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    Pending Verifications <span style={{ fontSize: '1rem', background: 'var(--primary)', padding: '0.2rem 0.6rem', borderRadius: '1rem' }}>{tutors.length}</span>
                </h2>

                {loading ? <div className="center"><Loader2 className="animate-spin" /></div> : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {tutors.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No pending verifications.</p>}
                        {tutors.map(tutor => (
                            <div key={tutor.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem', borderBottom: '1px solid var(--border)' }}>
                                <div>
                                    <h3 style={{ marginBottom: '0.25rem' }}>{tutor.name}</h3>
                                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{tutor.email}</p>
                                    <div style={{ marginTop: '0.5rem', display: 'flex', gap: '1rem', fontSize: '0.85rem' }}>
                                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><FileText size={14} /> Qualification: {tutor.qualification || 'N/A'}</span>
                                        <span>Boards: {tutor.boards || 'N/A'}</span>
                                    </div>
                                    {tutor.documentCid && (
                                        <div style={{ marginTop: '0.5rem', padding: '0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '0.25rem' }}>
                                            <p style={{ fontSize: '0.8rem', fontFamily: 'monospace' }}>IPFS CID: {tutor.documentCid.substring(0, 20)}...</p>
                                            <button
                                                className="btn"
                                                style={{ marginTop: '0.2rem', fontSize: '0.75rem', padding: '0.2rem 0.5rem', background: 'var(--primary)' }}
                                                onClick={async () => {
                                                    const secret = prompt("Enter Admin Decryption Key:", "TUTOR_CONNECT_SECRET");
                                                    if (!secret) return;

                                                    try {
                                                        const res = await fetch(`https://gateway.pinata.cloud/ipfs/${tutor.documentCid}`);
                                                        const encrypted = await res.text();

                                                        const bytes = CryptoJS.AES.decrypt(encrypted, secret);
                                                        const originalDataUrl = bytes.toString(CryptoJS.enc.Utf8);

                                                        if (!originalDataUrl.startsWith('data:')) throw new Error("Decryption failed or invalid data");

                                                        setDecryptedImage(originalDataUrl); // Open Modal
                                                    } catch (e) {
                                                        alert("Failed to decrypt: " + e.message);
                                                    }
                                                }}
                                            >
                                                Decrypt & View Documents
                                            </button>
                                        </div>
                                    )}
                                </div>
                                <div style={{ display: 'flex', gap: '1rem' }}>
                                    <button
                                        className="btn"
                                        style={{ background: 'var(--secondary)', color: 'white' }}
                                        onClick={() => handleReject(tutor)}
                                        disabled={actionLoading}
                                    >
                                        <XCircle size={18} /> Reject
                                    </button>
                                    <button
                                        className="btn"
                                        style={{ background: 'var(--success)', color: 'white', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                                        onClick={() => handleVerify(tutor)}
                                        disabled={actionLoading === tutor.id}
                                    >
                                        {actionLoading === tutor.id ? <Loader2 className="animate-spin" size={18} /> : <><CheckCircle size={18} /> Verify</>}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Decrypted File Modal */}
            {decryptedImage && (
                <div
                    style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)', zIndex: 1000, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
                    onClick={() => setDecryptedImage(null)}
                >
                    <div className="glass-pane" style={{ width: '90%', height: '85vh', padding: '1rem', position: 'relative' }} onClick={(e) => e.stopPropagation()}>
                        <button
                            className="btn"
                            style={{ position: 'absolute', top: '-2.5rem', right: 0, background: 'white', color: 'black' }}
                            onClick={() => setDecryptedImage(null)}
                        >
                            Close Viewer
                        </button>

                        {decryptedImage.startsWith('data:image/') ? (
                            <img
                                src={decryptedImage}
                                style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: '0.5rem' }}
                                alt="Decrypted Document"
                            />
                        ) : (
                            <iframe
                                src={decryptedImage}
                                style={{ width: '100%', height: '100%', border: 'none', background: 'white', borderRadius: '0.5rem' }}
                                title="Decrypted PDF"
                            />
                        ) || <p>Unsupported file format</p>}
                    </div>
                </div>
            )}
        </div>
    );
}
