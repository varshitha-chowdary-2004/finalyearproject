import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from '../firebase';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [userInfo, setUserInfo] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                setUser(user);
                try {
                    const docRef = doc(db, 'users', user.uid);
                    const docSnap = await getDoc(docRef);
                    if (docSnap.exists()) {
                        const data = docSnap.data();

                        // DEBUGGING: Log the fetched profile
                        console.log("AUTH DEBUG: Fetched profile from Firestore:", data);

                        // Fail-safe: If email matches, force role to admin
                        // This identifies the user as admin even if Firestore is incorrect
                        if (user.email.toLowerCase() === 'varshithachowdary21@gmail.com') {
                            console.log("AUTH DEBUG: Admin email match! Forcing admin role for", user.email);
                            data.role = 'admin';

                            // Proactively update Firestore if it was wrong
                            if (docSnap.data().role !== 'admin') {
                                console.log("AUTH DEBUG: Firestore role was wrong, correcting to admin...");
                                setDoc(docRef, { role: 'admin' }, { merge: true }).catch(e => console.error("Failed to persist admin role:", e));
                            }
                        }

                        if (data.role) data.role = data.role.toLowerCase();
                        setUserInfo(data);
                    } else {
                        console.warn("AUTH DEBUG: Authenticated but no profile doc in Firestore!");

                        // Fail-safe for onboarding: If email is admin, let's pre-set it
                        if (user.email.toLowerCase() === 'varshithachowdary21@gmail.com') {
                            setUserInfo({ role: 'admin', email: user.email });
                        } else {
                            setUserInfo(null);
                        }
                    }
                } catch (error) {
                    console.error("AUTH ERROR: Error fetching user profile:", error);
                }
            } else {
                setUser(null);
                setUserInfo(null);
            }
            setLoading(false);
        });
        return unsubscribe;
    }, []);

    const signup = async (email, password, role, extraData) => {
        try {
            const res = await createUserWithEmailAndPassword(auth, email, password);
            const userData = {
                uid: res.user.uid,
                email: email.toLowerCase(),
                role: role?.toLowerCase(), // Normalize role to lowercase
                ...extraData,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };
            await setDoc(doc(db, 'users', res.user.uid), userData);
            setUserInfo(userData);
            return res;
        } catch (error) {
            console.error("Signup error details:", error);
            throw error;
        }
    };

    const login = (email, password) => signInWithEmailAndPassword(auth, email, password);
    const logout = () => signOut(auth);

    const completeProfile = async (role, extraData) => {
        if (!user) throw new Error("No authenticated user found");
        try {
            const normalizedRole = user.email.toLowerCase() === 'varshithachowdary21@gmail.com' ? 'admin' : role?.toLowerCase();
            const userData = {
                uid: user.uid,
                email: user.email.toLowerCase(),
                role: normalizedRole,
                ...extraData,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };
            await setDoc(doc(db, 'users', user.uid), userData);
            setUserInfo(userData);
            return userData;
        } catch (error) {
            console.error("Error completing profile:", error);
            throw error;
        }
    };

    const updateUserProfile = async (updates) => {
        if (!user) return;
        try {
            const docRef = doc(db, 'users', user.uid);
            await setDoc(docRef, {
                ...updates,
                updatedAt: new Date().toISOString()
            }, { merge: true });

            // Refresh local userInfo
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                const data = docSnap.data();
                // Ensure forced admin role is maintained during refresh
                if (user.email.toLowerCase() === 'varshithachowdary21@gmail.com') {
                    data.role = 'admin';
                }
                if (data.role) data.role = data.role.toLowerCase();
                setUserInfo(data);
            }
        } catch (error) {
            console.error("Error updating profile:", error);
        }
    };

    return (
        <AuthContext.Provider value={{ user, userInfo, signup, login, logout, completeProfile, updateUserProfile, loading }}>
            {loading ? (
                <div style={{
                    height: '100vh',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    color: 'white',
                    fontSize: '1.5rem'
                }}>
                    Loading TutorConnect...
                </div>
            ) : children}
        </AuthContext.Provider>
    );
};
