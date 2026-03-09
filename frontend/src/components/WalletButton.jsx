import React from 'react';
import { useWallet } from '../hooks/useWallet';
import { Wallet, AlertCircle } from 'lucide-react';

export default function WalletButton() {
    const { account, connectWallet, error } = useWallet();

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
            <button
                className={`btn ${account ? 'glass-pane' : 'btn-primary'}`}
                onClick={connectWallet}
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
                <Wallet size={18} />
                {account ? `${account.substring(0, 6)}...${account.substring(account.length - 4)}` : 'Connect Wallet'}
            </button>
            {error && (
                <span style={{ color: 'var(--secondary)', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <AlertCircle size={12} /> {error}
                </span>
            )}
        </div>
    );
}
