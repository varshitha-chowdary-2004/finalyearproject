import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { Star, X, Loader2, MessageSquare } from 'lucide-react';

export default function TutorReviewsModal({ isOpen, onClose, tutor }) {
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!isOpen || !tutor?.id) return;

        setLoading(true);
        const q = query(
            collection(db, 'reviews'),
            where('tutorId', '==', tutor.id)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const reviewsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            // Manual sort by timestamp desc (handles nulls from serverTimestamp)
            reviewsList.sort((a, b) => {
                const timeA = a.timestamp?.toMillis() || Date.now();
                const timeB = b.timestamp?.toMillis() || Date.now();
                return timeB - timeA;
            });
            setReviews(reviewsList);
            setLoading(false);
        }, (err) => {
            console.error("Error fetching reviews:", err);
            // If index is missing, firestore usually gives a link in console.
            // For now, let's just stop loading.
            setLoading(false);
        });

        return () => unsubscribe();
    }, [isOpen, tutor?.id]);

    if (!isOpen) return null;

    const averageRating = reviews.length > 0
        ? (reviews.reduce((acc, rev) => acc + (rev.rating || 0), 0) / reviews.length).toFixed(1)
        : 0;

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
            <div className="glass-pane animate-fade" style={{ width: '100%', maxWidth: '600px', maxHeight: '80vh', overflowY: 'auto', padding: '2.5rem', position: 'relative' }}>
                <button onClick={onClose} style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', color: 'var(--text-muted)', background: 'transparent', border: 'none', cursor: 'pointer' }}>
                    <X size={24} />
                </button>

                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <h2 style={{ fontSize: '1.75rem', fontWeight: '800', marginBottom: '0.5rem' }}>Reviews for {tutor.name}</h2>
                    {reviews.length > 0 && (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                            <Star size={24} fill="var(--warning)" color="var(--warning)" />
                            <span style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{averageRating}</span>
                            <span style={{ color: 'var(--text-muted)' }}>({reviews.length} reviews)</span>
                        </div>
                    )}
                </div>

                {loading ? (
                    <div style={{ textAlign: 'center', padding: '2rem' }}><Loader2 className="animate-spin" /></div>
                ) : reviews.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                        <MessageSquare size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
                        <p>No reviews yet for this tutor.</p>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        {reviews.map((review) => (
                            <div key={review.id} style={{ padding: '1.25rem', borderRadius: '1rem', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '0.75rem' }}>
                                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <Star
                                                key={star}
                                                size={14}
                                                fill={review.rating >= star ? 'var(--warning)' : 'none'}
                                                color={review.rating >= star ? 'var(--warning)' : 'rgba(255,255,255,0.2)'}
                                            />
                                        ))}
                                    </div>
                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                        {review.timestamp ? review.timestamp.toDate().toLocaleDateString() : 'Just now'}
                                    </span>
                                </div>
                                <p style={{ fontSize: '0.95rem', lineHeight: '1.5', marginBottom: '0.5rem' }}>
                                    {review.comment || (<i>No comment left.</i>)}
                                </p>
                                <div style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: '500' }}>
                                    Subject: {review.subject}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <button
                    onClick={onClose}
                    className="btn btn-primary"
                    style={{ width: '100%', marginTop: '2rem', padding: '1rem' }}
                >
                    Close
                </button>
            </div>
        </div>
    );
}
