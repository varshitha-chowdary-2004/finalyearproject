import React, { useState } from 'react';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
import { Star, X, Loader2, MessageSquare, Send } from 'lucide-react';

export default function ReviewModal({ isOpen, onClose, sessionData, studentId, tutorId }) {
    const [rating, setRating] = useState(0);
    const [hover, setHover] = useState(0);
    const [comment, setComment] = useState('');
    const [loading, setLoading] = useState(false);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (rating === 0) return alert("Please select a star rating");

        setLoading(true);
        try {
            await addDoc(collection(db, 'reviews'), {
                sessionId: sessionData.id,
                studentId,
                tutorId,
                tutorName: sessionData.tutorName,
                subject: sessionData.subject,
                rating,
                comment,
                timestamp: serverTimestamp()
            });
            await updateDoc(doc(db, 'sessions', sessionData.id), { isReviewed: true });
            alert("Review submitted! Thank you for your feedback.");
            onClose();
        } catch (err) {
            console.error("Error submitting review:", err);
            alert("Failed to submit review");
        }
        setLoading(false);
    };

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
            <div className="glass-pane animate-fade" style={{ width: '100%', maxWidth: '500px', padding: '2.5rem', position: 'relative' }}>
                <button onClick={onClose} style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', color: 'var(--text-muted)', background: 'transparent', border: 'none', cursor: 'pointer' }}>
                    <X size={24} />
                </button>

                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <div style={{ display: 'inline-flex', padding: '1rem', borderRadius: '1rem', background: 'rgba(124, 58, 237, 0.1)', color: 'var(--primary)', marginBottom: '1.5rem' }}>
                        <MessageSquare size={32} />
                    </div>
                    <h2 style={{ fontSize: '1.75rem', fontWeight: '800', marginBottom: '0.5rem' }}>How was the class?</h2>
                    <p style={{ color: 'var(--text-muted)' }}>Rate your session with {sessionData.tutorName}</p>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                    {/* Star Rating */}
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem' }}>
                        {[1, 2, 3, 4, 5].map((star) => (
                            <button
                                key={star}
                                type="button"
                                onClick={() => setRating(star)}
                                onMouseEnter={() => setHover(star)}
                                onMouseLeave={() => setHover(0)}
                                style={{ background: 'transparent', border: 'none', cursor: 'pointer', transition: 'transform 0.2s' }}
                                className={hover >= star || rating >= star ? 'scale-up' : ''}
                            >
                                <Star
                                    size={36}
                                    fill={(hover || rating) >= star ? 'var(--primary)' : 'none'}
                                    color={(hover || rating) >= star ? 'var(--primary)' : 'rgba(255,255,255,0.2)'}
                                    strokeWidth={1.5}
                                />
                            </button>
                        ))}
                    </div>

                    {/* Feedback Text */}
                    <div className="input-group">
                        <label style={{ display: 'block', marginBottom: '0.75rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>Additional Feedback (Optional)</label>
                        <textarea
                            className="glass-pane"
                            placeholder="What did you learn? How can the tutor improve?"
                            style={{ width: '100%', padding: '1rem', background: 'rgba(255,255,255,0.03)', color: 'white', minHeight: '120px', borderRadius: '0.75rem', resize: 'none' }}
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                        />
                    </div>

                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <button type="button" onClick={onClose} className="btn glass-pane" style={{ flex: 1, padding: '1rem' }}>Skip</button>
                        <button type="submit" disabled={loading} className="btn btn-primary" style={{ flex: 2, padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                            {loading ? <Loader2 className="animate-spin" /> : <><Send size={18} /> Submit Review</>}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
