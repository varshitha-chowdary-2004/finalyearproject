import React, { useState, useEffect } from 'react';
import { supabase } from '../supabase';
import { db } from '../firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { Video, StopCircle, Check, Loader2 } from 'lucide-react';
import { ethers } from 'ethers';
import { CONTRACT_ADDRESSES, CONTRACT_ABIS } from '../config/contracts';

export default function RecordingControls({ sessionId, isTutor }) {
    const [recording, setRecording] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [recordingUrl, setRecordingUrl] = useState(null);
    const [timer, setTimer] = useState(0);

    const [mediaRecorder, setMediaRecorder] = useState(null);
    const [chunks, setChunks] = useState([]);

    useEffect(() => {
        let interval;
        if (recording) {
            interval = setInterval(() => setTimer(t => t + 1), 1000);
        }
        return () => clearInterval(interval);
    }, [recording]);

    const handleStart = async () => {
        try {
            // 1. Capture Screen (Best for tutoring)
            const stream = await navigator.mediaDevices.getDisplayMedia({
                video: { cursor: "always" },
                audio: true
            });

            // 2. Initialize Recorder
            const recorder = new MediaRecorder(stream, {
                mimeType: 'video/webm;codecs=vp8,opus'
            });

            const localChunks = [];
            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) localChunks.push(e.data);
            };

            recorder.onstop = async () => {
                setUploading(true);
                try {
                    const blob = new Blob(localChunks, { type: 'video/webm' });
                    const timestamp = Date.now();
                    const filename = `session-${sessionId}-${timestamp}.webm`;

                    // 1. Upload to Supabase
                    console.log("Uploading video to Supabase...");
                    const { data: uploadData, error: uploadError } = await supabase.storage
                        .from('recordings')
                        .upload(filename, blob);

                    if (uploadError) throw uploadError;

                    const { data: urlData } = supabase.storage
                        .from('recordings')
                        .getPublicUrl(filename);

                    const publicUrl = urlData.publicUrl;

                    // 2. Update Firestore
                    await updateDoc(doc(db, 'sessions', sessionId), {
                        recordingUrl: publicUrl,
                        recordingStatus: 'available'
                    });

                    // 3. Blockchain proof
                    if (window.ethereum) {
                        const provider = new ethers.BrowserProvider(window.ethereum);
                        const signer = await provider.getSigner();
                        const contract = new ethers.Contract(CONTRACT_ADDRESSES.RecordingRegistry, CONTRACT_ABIS.RecordingRegistry, signer);
                        const tx = await contract.registerRecording(sessionId, filename, {
                            gasLimit: 300000,
                            maxPriorityFeePerGas: ethers.parseUnits("30", "gwei"),
                            maxFeePerGas: ethers.parseUnits("60", "gwei")
                        });
                        await tx.wait();
                    }

                    setRecordingUrl(publicUrl);
                    alert("Recording saved and verified on-chain!");
                } catch (err) {
                    console.error("Upload/Proof Error:", err);
                    alert("Error saving recording: " + err.message);
                }
                setUploading(false);
                // Stop all tracks to release the hardware
                stream.getTracks().forEach(track => track.stop());
            };

            setMediaRecorder(recorder);
            setChunks([]); // Reset for safety
            recorder.start();
            setRecording(true);
            setTimer(0);
        } catch (err) {
            console.error("Capture Error:", err);
            alert("Permission denied or capture failed: " + err.message);
        }
    };

    const handleStop = () => {
        if (mediaRecorder && recording) {
            mediaRecorder.stop();
            setRecording(false);
        }
    };

    const formatTime = (s) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

    if (recordingUrl) {
        return (
            <div className="btn glass-pane" style={{ color: 'var(--success)', display: 'flex', gap: '0.5rem', alignItems: 'center', fontSize: '0.9rem' }}>
                <Check size={16} /> Recording Saved
            </div>
        );
    }

    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            {recording ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <span style={{ color: 'var(--secondary)', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--secondary)', animation: 'pulse 1s infinite' }} />
                        REC {formatTime(timer)}
                    </span>
                    <button className="btn glass-pane" onClick={handleStop} disabled={uploading}>
                        <StopCircle size={20} color="var(--secondary)" />
                    </button>
                </div>
            ) : (
                <button className="btn glass-pane" onClick={handleStart} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Video size={16} /> Start Recording
                </button>
            )}

            {uploading && <span style={{ fontSize: '0.8rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}><Loader2 className="animate-spin" size={14} /> Uploading...</span>}
        </div>
    );
}
