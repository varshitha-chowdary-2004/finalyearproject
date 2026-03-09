import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { X, Save, Loader2, MapPin } from 'lucide-react';

export default function ProfileEditor({ isOpen, onClose }) {
    const { user, userInfo } = useAuth();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({});
    const [citySearch, setCitySearch] = useState('');
    const [geoLoading, setGeoLoading] = useState(false);

    useEffect(() => {
        if (userInfo) setFormData(userInfo);
    }, [userInfo]);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const docRef = doc(db, 'users', user.uid);
            await updateDoc(docRef, {
                ...formData,
                // Ensure we save numbers if available
                lat: formData.lat ? parseFloat(formData.lat) : null,
                lon: formData.lon ? parseFloat(formData.lon) : null
            });
            onClose();
        } catch (err) {
            console.error("Error updating profile:", err);
            alert("Failed to update profile");
        }
        setLoading(false);
    };

    const handleGeolocation = () => {
        if (!navigator.geolocation) return alert("Geolocation is not supported by your browser");
        setGeoLoading(true);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                setFormData(prev => ({
                    ...prev,
                    lat: latitude,
                    lon: longitude,
                    location: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
                }));
                setGeoLoading(false);
            },
            () => {
                alert("Unable to retrieve your location");
                setGeoLoading(false);
            }
        );
    };

    const handleCitySearch = async () => {
        if (!citySearch) return;
        setGeoLoading(true);
        try {
            const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${citySearch}`);
            const data = await res.json();
            if (data && data.length > 0) {
                const { lat, lon, display_name } = data[0];
                setFormData(prev => ({
                    ...prev,
                    lat: parseFloat(lat),
                    lon: parseFloat(lon),
                    location: display_name // or `${lat}, ${lon}`
                }));
            } else {
                alert("City not found");
            }
        } catch (err) {
            console.error(err);
            alert("Error searching city");
        }
        setGeoLoading(false);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '1rem' }}>
            <div className="glass-pane animate-fade" style={{ width: '100%', maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto', padding: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                    <h2>Edit Profile ({userInfo?.role})</h2>
                    <button onClick={onClose} className="btn glass-pane" style={{ padding: '0.5rem' }}><X size={20} /></button>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <div className="input-group">
                        <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Full Name</label>
                        <input name="name" className="glass-pane" style={{ width: '100%', padding: '0.75rem', background: 'transparent', color: 'white' }} value={formData.name || ''} onChange={handleInputChange} />
                    </div>

                    <div className="input-group">
                        <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Location</label>

                        {/* Coordinates Display */}
                        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                            <input
                                placeholder="Latitude"
                                className="glass-pane"
                                style={{ flex: 1, padding: '0.75rem', background: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)', cursor: 'not-allowed' }}
                                value={formData.lat || ''}
                                readOnly
                            />
                            <input
                                placeholder="Longitude"
                                className="glass-pane"
                                style={{ flex: 1, padding: '0.75rem', background: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)', cursor: 'not-allowed' }}
                                value={formData.lon || ''}
                                readOnly
                            />
                            <button
                                type="button"
                                onClick={handleGeolocation}
                                className="btn glass-pane"
                                title="Use Current Location"
                                disabled={geoLoading}
                            >
                                {geoLoading ? <Loader2 className="animate-spin" size={20} /> : <MapPin size={20} />}
                            </button>
                        </div>

                        {/* City Search */}
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <input
                                placeholder="Search City (e.g. London)"
                                className="glass-pane"
                                style={{ flex: 1, padding: '0.75rem', background: 'transparent', color: 'white' }}
                                value={citySearch}
                                onChange={(e) => setCitySearch(e.target.value)}
                            />
                            <button
                                type="button"
                                onClick={handleCitySearch}
                                className="btn btn-primary"
                                disabled={geoLoading}
                            >
                                Search
                            </button>
                        </div>
                    </div>

                    <div className="input-group">
                        <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Languages</label>
                        <input name="languages" className="glass-pane" style={{ width: '100%', padding: '0.75rem', background: 'transparent', color: 'white' }} value={formData.languages || ''} onChange={handleInputChange} placeholder="English, Hindi, Telugu" />
                    </div>

                    {userInfo?.role === 'student' && (
                        <>
                            <div className="input-group">
                                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Subjects you are interested in</label>
                                <input name="targetSubjects" className="glass-pane" style={{ width: '100%', padding: '0.75rem', background: 'transparent', color: 'white' }} value={formData.targetSubjects || ''} onChange={handleInputChange} placeholder="Math, Physics" />
                            </div>
                            <div className="input-group">
                                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Preferred Tutor Qualification</label>
                                <select name="preferredQualification" className="glass-pane" style={{ width: '100%', padding: '0.75rem', background: 'var(--bg-dark)', color: 'white' }} value={formData.preferredQualification || ''} onChange={handleInputChange}>
                                    <option value="">Select Minimum Qualification</option>
                                    <option value="10th Pass">10th Pass</option>
                                    <option value="Intermediate">Intermediate</option>
                                    <option value="Undergraduate">Undergraduate</option>
                                    <option value="Postgraduate">Postgraduate</option>
                                    <option value="PhD">PhD</option>
                                </select>
                            </div>
                        </>
                    )}

                    {userInfo?.role === 'tutor' && (
                        <>
                            <div className="input-group">
                                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Your Highest Qualification</label>
                                <select name="qualification" className="glass-pane" style={{ width: '100%', padding: '0.75rem', background: 'var(--bg-dark)', color: 'white' }} value={formData.qualification || ''} onChange={handleInputChange}>
                                    <option value="">Select Qualification</option>
                                    <option value="10th Pass">10th Pass</option>
                                    <option value="Intermediate">Intermediate</option>
                                    <option value="Undergraduate">Undergraduate</option>
                                    <option value="Postgraduate">Postgraduate</option>
                                    <option value="PhD">PhD</option>
                                </select>
                            </div>
                            <div className="input-group">
                                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Boards you teach</label>
                                <input name="boards" className="glass-pane" style={{ width: '100%', padding: '0.75rem', background: 'transparent', color: 'white' }} value={formData.boards || ''} onChange={handleInputChange} placeholder="CBSE, SSC, ICSE" />
                            </div>
                            <div className="input-group">
                                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Subjects you teach</label>
                                <input name="subjects" className="glass-pane" style={{ width: '100%', padding: '0.75rem', background: 'transparent', color: 'white' }} value={formData.subjects || ''} onChange={handleInputChange} placeholder="Math, Science" />
                            </div>
                            <div className="input-group">
                                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Hourly Charge (MATIC)</label>
                                <input name="hourlyRate" type="number" step="0.01" className="glass-pane" style={{ width: '100%', padding: '0.75rem', background: 'transparent', color: 'white' }} value={formData.hourlyRate || ''} onChange={handleInputChange} />
                            </div>
                            <div className="input-group">
                                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Available Slots</label>
                                <textarea name="slots" className="glass-pane" style={{ width: '100%', padding: '0.75rem', background: 'transparent', color: 'white', minHeight: '100px' }} value={formData.slots || ''} onChange={handleInputChange} placeholder="e.g. Mon-Fri: 4PM - 8PM" />
                            </div>
                        </>
                    )}

                    <button type="submit" className="btn btn-primary" disabled={loading} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', marginTop: '1rem' }}>
                        {loading ? <Loader2 className="animate-spin" size={20} /> : <><Save size={18} /> Save Changes</>}
                    </button>
                </form>
            </div>
        </div>
    );
}
