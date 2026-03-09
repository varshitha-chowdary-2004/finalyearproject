import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useWallet } from '../hooks/useWallet';
import { Search, MapPin, BookOpen, Star, LogOut, Loader2 } from 'lucide-react';
import WalletButton from '../components/WalletButton';
import ProfileEditor from '../components/ProfileEditor';
import SessionList from '../components/SessionList';
import { ethers } from 'ethers';

import { db } from '../firebase';
import { collection, addDoc, serverTimestamp, query, where, getDocs, onSnapshot } from 'firebase/firestore';
import { CONTRACT_ADDRESSES, CONTRACT_ABIS } from '../config/contracts';
import TutorReviewsModal from '../components/TutorReviewsModal';

export default function StudentDashboard() {
    const { userInfo, logout } = useAuth();
    const { account, balance, signer } = useWallet(); // Need useWallet to get signer
    // Search States
    const [subjectFilter, setSubjectFilter] = useState('');
    const [languageFilter, setLanguageFilter] = useState('');
    const [qualFilter, setQualFilter] = useState('');
    const [filterType, setFilterType] = useState('recommended');
    const [loading, setLoading] = useState(false);
    const [userLocation, setUserLocation] = useState(null);
    const [tutors, setTutors] = useState([]);
    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [bookingLoadingId, setBookingLoadingId] = useState(null);
    const [viewingReviewsFor, setViewingReviewsFor] = useState(null);

    // Initial Fetch (Real-time) of ALL Tutors from Firestore
    useEffect(() => {
        if (filterType === 'recommended') {
            fetchRecommendedTutors();
        } else {
            setLoading(true);
            const q = query(collection(db, 'users'), where('role', '==', 'tutor'));
            const unsubscribe = onSnapshot(q, (snapshot) => {
                const tutorsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setTutors(tutorsList);
                setLoading(false);
            }, (err) => {
                console.error("Error fetching tutors:", err);
                setLoading(false);
            });
            return () => unsubscribe();
        }
    }, [filterType, userInfo]);

    const fetchRecommendedTutors = async () => {
        if (!userInfo?.uid) return;
        setLoading(true);
        try {
            const res = await fetch(`http://localhost:3001/recommendations/${userInfo.uid}`);
            const data = await res.json();
            // Fallback to Firestore if backend is down or returns empty
            if (data && data.length > 0) {
                setTutors(data);
            } else {
                const q = query(collection(db, 'users'), where('role', '==', 'tutor'));
                const querySnapshot = await getDocs(q);
                setTutors(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
            }
        } catch (error) {
            console.error("Error fetching recommendations:", error);
            // Silent fallback to standard fetch
            const q = query(collection(db, 'users'), where('role', '==', 'tutor'));
            const querySnapshot = await getDocs(q);
            setTutors(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        }
        setLoading(false);
    };

    const getQualLevel = (q) => {
        const levels = { "10th Pass": 1, "Intermediate": 2, "Undergraduate": 3, "Postgraduate": 4, "PhD": 5 };
        return levels[q] || 0;
    };

    // Helper for Haversine (Defined before usage to avoid any hoisting issues)
    const getDistance = (lat1, lon1, lat2, lon2) => {
        const R = 6371;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    };

    const handleSearch = () => {
        setLoading(true);
        const applyFilters = async () => {
            try {
                const q = query(collection(db, 'users'), where('role', '==', 'tutor'));
                const querySnapshot = await getDocs(q);
                let results = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

                // 1. Subject Filter (Partial Match) - Handle 'subject' and 'subjects'
                if (subjectFilter) {
                    const term = subjectFilter.toLowerCase();
                    results = results.filter(t => {
                        const s = (t.subjects || t.subject || "").toString().toLowerCase();
                        return s.includes(term);
                    });
                }

                // 2. Language Filter (Partial Match)
                if (languageFilter) {
                    const term = languageFilter.toLowerCase();
                    results = results.filter(t => {
                        const l = (t.languages || t.language || "").toString().toLowerCase();
                        return l.includes(term);
                    });
                }

                // 3. Qualification Filter (Level >= Selected)
                if (qualFilter) {
                    const minLevel = getQualLevel(qualFilter);
                    results = results.filter(t => {
                        // Ensure we have a valid qualification string
                        const qRaw = t.qualification || "";
                        // If logic fails, or if data is missing, should we exclude? Yes (strict filter).
                        // But let's log if valuable
                        const lvl = getQualLevel(qRaw);
                        return lvl >= minLevel;
                    });
                }

                // 4. Nearby Filter
                if (filterType === 'nearby') {
                    if (!userLocation) {
                        alert("Please enable location for Nearby search. Showing all results.");
                    } else {
                        results = results.filter(t => {
                            if (!t.lat || !t.lon) return false;
                            const dist = getDistance(userLocation.lat, userLocation.lon, t.lat, t.lon);
                            return dist <= 10; // 10km radius
                        });

                        // Add distance prop for display
                        results = results.map(t => ({
                            ...t,
                            distance: getDistance(userLocation.lat, userLocation.lon, t.lat, t.lon).toFixed(1) + ' km'
                        }));
                        results.sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance));
                    }
                }

                setTutors(results);

            } catch (err) {
                console.error("Search Error:", err);
                alert("Search failed: " + err.message);
            }
            setLoading(false);
        };
        applyFilters();
    };

    // Get User Location on 'Nearby' switch
    useEffect(() => {
        if (filterType === 'nearby') {
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(pos => {
                    setUserLocation({ lat: pos.coords.latitude, lon: pos.coords.longitude });
                });
            } else {
                alert("Geolocation not supported");
            }
        }
    }, [filterType]);

    const [selectedTutor, setSelectedTutor] = useState(null);
    const [bookingTime, setBookingTime] = useState('');

    const [tutorSessions, setTutorSessions] = useState([]);

    // Fetch sessions for selected tutor to check availability
    useEffect(() => {
        if (!selectedTutor) {
            setTutorSessions([]);
            return;
        }

        const q = query(collection(db, 'sessions'), where('tutorId', '==', selectedTutor.id));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const sessions = snapshot.docs.map(doc => doc.data());
            // Filter only active sessions (created or confirmed)
            const active = sessions.filter(s => s.status === 'created' || s.status === 'confirmed');
            setTutorSessions(active);
        });

        return () => unsubscribe();
    }, [selectedTutor]);

    const handleBook = async (tutor) => {
        if (bookingLoadingId) return; // STRICT GUARD: Prevent double-calling
        if (!signer) return alert("Please connect your wallet first");
        if (!tutor.walletAddress) return alert("This tutor has not connected their wallet to receive payments yet.");
        if (tutor.walletAddress.toLowerCase() === account.toLowerCase()) return alert("You cannot book your own tutoring session. Please select a different tutor.");
        if (!bookingTime) return alert("Please select a session time.");

        // Check for Slot Overlap (1 Hour Duration Assumption)
        const selectedTime = new Date(bookingTime).getTime();
        const now = Date.now();

        if (selectedTime < now) {
            return alert("Cannot book a session in the past.");
        }

        const conflict = tutorSessions.find(session => {
            if (!session.scheduledTime) return false;
            const sessionTime = new Date(session.scheduledTime).getTime();
            // Check if within 1 hour before or after
            const diff = Math.abs(selectedTime - sessionTime);
            return diff < 3600000; // 60 minutes * 60 seconds * 1000 ms
        });

        if (conflict) {
            alert(`This slot is already booked! Please select another time.\nConflict with session at: ${new Date(conflict.scheduledTime).toLocaleString()}`);
            return;
        }

        setBookingLoadingId(tutor.id);
        try {
            console.log("Booking session with:", tutor.name, tutor.walletAddress);
            const contract = new ethers.Contract(CONTRACT_ADDRESSES.SessionEscrow, CONTRACT_ABIS.SessionEscrow, signer);
            const rate = tutor.hourlyRate ? tutor.hourlyRate.toString() : "0.1";
            console.log("Sending booking transaction:", { tutor: tutor.name, walletAddress: tutor.walletAddress, rate });

            const tx = await contract.bookSession(tutor.walletAddress, {
                value: ethers.parseEther(rate),
                gasLimit: 500000,
                maxPriorityFeePerGas: ethers.parseUnits("30", "gwei"),
                maxFeePerGas: ethers.parseUnits("60", "gwei")
            });
            console.log("Transaction sent:", tx.hash);

            const receipt = await tx.wait();
            console.log("Transaction confirmed:", receipt);

            // Safer way to find and parse the SessionBooked event
            const parsedLog = receipt.logs.reduce((found, log) => {
                if (found) return found;
                try {
                    const parsed = contract.interface.parseLog(log);
                    return parsed?.name === 'SessionBooked' ? parsed : null;
                } catch (e) {
                    return null;
                }
            }, null);

            if (!parsedLog) {
                throw new Error("SessionBooked event not found in logs. Please ensure your contract addresses in config/contracts.js match your newest deployment.");
            }

            const sessionId = parsedLog.args[0].toString();

            // Create Firestore record
            await addDoc(collection(db, 'sessions'), {
                blockchainSessionId: sessionId,
                studentId: userInfo.uid,
                studentName: userInfo.name || "Student",
                tutorId: tutor.id,
                tutorName: tutor.name || "Tutor",
                subject: tutor.subjects || "General",
                amount: rate,
                status: 'created', // created, confirmed, completed, cancelled
                createdAt: serverTimestamp(),
                scheduledTime: bookingTime, // Store the selected time
                walletAddress: account,
                tutorWalletAddress: tutor.walletAddress
            });

            alert("Session booked successfully! ID: " + sessionId);
            setSelectedTutor(null);
            setBookingTime('');
        } catch (err) {
            console.error("FULL BOOKING ERROR OBJECT:", err);
            const msg = (err.message || "").toLowerCase();
            const rawError = JSON.stringify(err);

            if (rawError.includes("-32002")) {
                console.error("METAMASK PENDING ERROR:", err);
                alert("Action Pending: MetaMask is 'Busy'.\n\nHOW TO FIX:\n1. Look at the Top-Right Fox icon.\n2. In MetaMask, switch to 'Account 1' or another account, then switch back to '" + (account ? account.slice(0, 6) : "your account") + "'.\n3. This 'Switching' trick usually clears the stuck action!");
            } else if (msg.includes("too many errors") || msg.includes("rate limit")) {
                alert("RPC Notice: The blockchain node is busy. This is common on testnets.\n\nACTION:\n1. Wait 10 seconds.\n2. If it persists, close other tabs and try again.\n3. Ensure your MetaMask 'Amoy' network uses your Private Infura URL.");
            } else if (msg.includes("insufficient funds")) {
                alert("Insufficient Balance: You don't have enough POL to book this session. Please get some testnet POL from a faucet.");
            } else {
                alert("Booking failed: " + (err.reason || err.message));
            }
        }
        setBookingLoadingId(null);
    };

    return (
        <div className="container animate-fade">
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3rem' }}>
                <div>
                    <h1 style={{ fontSize: '2rem' }}>Hello, {userInfo?.name}!</h1>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <p style={{ color: 'var(--text-muted)', margin: 0 }}>Find your perfect tutor today.</p>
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
                    <button className="btn glass-pane" onClick={() => { setBookingLoadingId(null); setSelectedTutor(null); window.location.reload(); }} style={{ fontSize: '0.8rem', color: 'var(--warning)' }}>
                        Emergency Reset
                    </button>
                    <button className="btn glass-pane" onClick={logout} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <LogOut size={18} /> Logout
                    </button>
                </div>
            </header>

            {/* SEARCH SECTION */}
            <section className="glass-pane" style={{ padding: '1.5rem', marginBottom: '3rem' }}>
                <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Search size={20} /> Find a Tutor</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                    <input
                        type="text"
                        placeholder="Subject (e.g. Math)"
                        className="glass-pane"
                        style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.05)', color: 'white' }}
                        value={subjectFilter}
                        onChange={(e) => setSubjectFilter(e.target.value)}
                    />
                    <input
                        type="text"
                        placeholder="Language (e.g. English)"
                        className="glass-pane"
                        style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.05)', color: 'white' }}
                        value={languageFilter}
                        onChange={(e) => setLanguageFilter(e.target.value)}
                    />
                    <select
                        className="glass-pane"
                        style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.05)', color: 'white' }}
                        value={qualFilter}
                        onChange={(e) => setQualFilter(e.target.value)}
                    >
                        <option value="">Min Qualification (Any)</option>
                        <option value="10th Pass">10th Pass</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Undergraduate">Undergraduate</option>
                        <option value="Postgraduate">Postgraduate</option>
                        <option value="PhD">PhD</option>
                    </select>
                </div>
                <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <button className="btn btn-primary" onClick={handleSearch} disabled={loading}>
                        {loading ? <Loader2 className="animate-spin" /> : "Search Tutors"}
                    </button>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input
                            type="checkbox"
                            id="nearbyCheck"
                            checked={filterType === 'nearby'}
                            onChange={(e) => setFilterType(e.target.checked ? 'nearby' : 'recommended')}
                            style={{ width: '16px', height: '16px' }}
                        />
                        <label htmlFor="nearbyCheck" style={{ cursor: 'pointer' }}>Search Nearby Only (10km)</label>
                    </div>
                </div>
            </section>

            <section className="recommendations">
                <h2 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    {filterType === 'recommended' ? <Star style={{ color: 'var(--warning)' }} fill="var(--warning)" /> : <MapPin style={{ color: 'var(--primary)' }} />}
                    {filterType === 'recommended' ? 'Personalized Recommendations' : 'Tutors Nearby'}
                </h2>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '2rem' }}>
                    {tutors.length === 0 && <p>No tutors found matching your criteria.</p>}
                    {tutors.map(tutor => (
                        <div key={tutor.id} className="glass-pane animate-fade" style={{ padding: '1.5rem', transition: 'transform 0.2s' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
                                <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 'bold' }}>
                                    {tutor.name ? tutor.name[0] : 'T'}
                                </div>
                                {tutor.verified && <span style={{ background: 'var(--success)', color: 'white', padding: '0.25rem 0.75rem', borderRadius: '1rem', fontSize: '0.8rem', fontWeight: 'bold' }}>Verified</span>}
                            </div>
                            <h3 style={{ marginBottom: '0.25rem' }}>{tutor.name}</h3>
                            <p style={{ color: 'var(--text-muted)' }}>{tutor.qualification || 'New Tutor (Verification Pending)'}</p>
                            <p style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                <BookOpen size={16} /> {tutor.subjects || tutor.subject || 'Specialization TBD'}
                            </p>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>
                                🌍 Speaks: {tutor.languages || tutor.language || 'English (Default)'}
                            </p>

                            {tutor.slots && (
                                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1rem', borderTop: '1px solid var(--border)', paddingTop: '0.5rem' }}>
                                    <span style={{ color: 'var(--primary)' }}>Available:</span> {tutor.slots}
                                </p>
                            )}

                            {tutor.distance && (
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><MapPin size={16} /> {tutor.distance}</span>
                                </div>
                            )}

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border)', paddingTop: '1rem', marginTop: '1rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: 'var(--warning)', cursor: 'pointer' }} onClick={() => setViewingReviewsFor(tutor)}>
                                    <Star size={16} fill="var(--warning)" /> {tutor.rating || 'New'}
                                    <span style={{ fontSize: '0.75rem', color: 'var(--primary)', textDecoration: 'underline', marginLeft: '0.3rem' }}>See Reviews</span>
                                </div>
                                <span style={{ fontWeight: 'bold', color: 'var(--success)' }}>{tutor.hourlyRate || '0.1'} POL/hr</span>
                            </div>

                            <button
                                className="btn btn-primary"
                                style={{ width: '100%', marginTop: '1.5rem' }}
                                onClick={() => setSelectedTutor(tutor)}
                            >
                                Book Session
                            </button>
                        </div>
                    ))}
                </div>
            </section>

            {/* Booking Modal */}
            {selectedTutor && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(5px)' }}>
                    <div className="glass-pane animate-fade" style={{ width: '90%', maxWidth: '500px', padding: '2rem' }}>
                        <h2 style={{ marginBottom: '1rem' }}>Book Session with {selectedTutor.name}</h2>
                        <div style={{ marginBottom: '1rem' }}>
                            <p style={{ color: 'var(--text-muted)' }}>Hourly Rate: <span style={{ color: 'var(--success)', fontWeight: 'bold' }}>{selectedTutor.hourlyRate || '0.1'} POL</span></p>
                            <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>Availability: {selectedTutor.slots || 'Contact Tutor'}</p>

                            {/* NEW: Show Booked Slots */}
                            {tutorSessions.length > 0 && (
                                <div style={{ marginTop: '0.5rem', padding: '0.5rem', background: 'rgba(255,0,0,0.1)', borderRadius: '0.5rem', fontSize: '0.85rem' }}>
                                    <p style={{ color: 'var(--warning)', fontWeight: 'bold', marginBottom: '0.3rem' }}>Busy Time Slots:</p>
                                    <div style={{ maxHeight: '100px', overflowY: 'auto' }}>
                                        {tutorSessions.map(s => (
                                            <div key={s.id} style={{ color: 'var(--text-muted)' }}>
                                                • {new Date(s.scheduledTime).toLocaleString()}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <label style={{ display: 'block', marginBottom: '0.5rem' }}>Select Date & Time</label>
                        <input
                            type="datetime-local"
                            className="glass-pane"
                            style={{ width: '100%', padding: '0.75rem', color: 'white', background: 'rgba(255,255,255,0.05)', marginBottom: '1.5rem' }}
                            value={bookingTime}
                            min={new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)}
                            onChange={(e) => setBookingTime(e.target.value)}
                        />

                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <button className="btn" style={{ flex: 1, background: 'var(--secondary)' }} onClick={() => setSelectedTutor(null)}>Cancel</button>
                            <button
                                className="btn btn-primary"
                                style={{ flex: 1 }}
                                onClick={() => handleBook(selectedTutor)}
                                disabled={bookingLoadingId === selectedTutor.id}
                            >
                                {bookingLoadingId === selectedTutor.id ? <Loader2 className="animate-spin" /> : 'Confirm Payment & Book'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <SessionList />

            <ProfileEditor isOpen={isEditingProfile} onClose={() => setIsEditingProfile(false)} />

            {viewingReviewsFor && (
                <TutorReviewsModal
                    isOpen={true}
                    onClose={() => setViewingReviewsFor(null)}
                    tutor={viewingReviewsFor}
                />
            )}
        </div>
    );
}
