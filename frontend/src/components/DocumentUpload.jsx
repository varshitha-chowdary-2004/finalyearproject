import React, { useState } from 'react';
import { db } from '../firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import CryptoJS from 'crypto-js';
import { Upload, FileText, Lock, CheckCircle, Loader2 } from 'lucide-react';
import { uploadToIPFS } from '../utils/ipfs';

export default function DocumentUpload() {
    const { user, userInfo } = useAuth();
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [uploaded, setUploaded] = useState(userInfo?.documentCid ? true : false);

    const handleFileChange = (e) => {
        if (e.target.files[0]) setFile(e.target.files[0]);
    };

    const handleUpload = async () => {
        if (!file) return;
        setUploading(true);

        // 1. Read File
        const reader = new FileReader();
        reader.onload = async (e) => {
            const fileContent = e.target.result;

            // 2. Encrypt (AES)
            // For demo, we use a fixed secret or user-specific secret. 
            // In prod, use proper key management (e.g. encrypt with Admin's Public Key)
            const secretKey = "TUTOR_CONNECT_SECRET";
            const encrypted = CryptoJS.AES.encrypt(fileContent, secretKey).toString();

            // 3. Upload to IPFS (Simulated/Real)
            const mockCid = await uploadToIPFS(encrypted);

            // 4. Save CID to Firestore
            try {
                await updateDoc(doc(db, 'users', user.uid), {
                    documentCid: mockCid,
                    verificationStatus: 'pending',
                    // Storing the encrypted content purely for validation demo since we don't have real IPFS
                    // In real IPFS, this wouldn't be here, just the CID.
                    // encryptedMockData: encrypted 
                });
                setUploaded(true);
                alert(`Document uploaded securely! CID: ${mockCid}`);
            } catch (err) {
                console.error(err);
                alert("Upload failed");
            }
            setUploading(false);
        };
        reader.readAsDataURL(file);
    };

    return (
        <div className="glass-pane" style={{ padding: '1.5rem', marginTop: '2rem' }}>
            <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FileText size={20} /> Verification Documents
            </h3>

            {uploaded ? (
                <div style={{ textAlign: 'center', padding: '1rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '0.5rem' }}>
                    <CheckCircle size={32} style={{ color: 'var(--success)', margin: '0 auto 0.5rem' }} />
                    <p style={{ color: 'var(--success)', fontWeight: 'bold' }}>Documents Uploaded</p>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Status: {userInfo?.verified ? 'Verified' : 'Pending Verification'}</p>
                    <p style={{ fontSize: '0.75rem', marginTop: '0.5rem', fontFamily: 'monospace' }}>CID: {userInfo?.documentCid}</p>
                </div>
            ) : (
                <div>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                        Upload your ID and Qualification certificates. Files will be <Lock size={12} style={{ display: 'inline' }} /> AES encrypted before storage on IPFS.
                    </p>

                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                        <input type="file" onChange={handleFileChange} style={{ flex: 1 }} />
                        <button
                            className="btn btn-primary"
                            onClick={handleUpload}
                            disabled={!file || uploading}
                            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                        >
                            {uploading ? <Loader2 className="animate-spin" size={16} /> : <Upload size={16} />}
                            {uploading ? 'Encrypting...' : 'Upload'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
