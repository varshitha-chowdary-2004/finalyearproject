import React, { createContext, useContext, useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { useAuth } from '../contexts/AuthContext';

const WalletContext = createContext();

export const useWallet = () => {
    return useContext(WalletContext);
};

export const WalletProvider = ({ children }) => {
    const [account, setAccount] = useState(null);
    const [provider, setProvider] = useState(null);
    const [signer, setSigner] = useState(null);
    const [error, setError] = useState(null);
    const [chainId, setChainId] = useState(null);
    const [balance, setBalance] = useState("0");
    const [isConnecting, setIsConnecting] = useState(false);

    const { user, updateUserProfile } = useAuth();

    const connectWallet = async () => {
        if (isConnecting) return;
        setIsConnecting(true);
        if (window.ethereum) {
            try {
                const _provider = new ethers.BrowserProvider(window.ethereum);
                const accounts = await _provider.send("eth_requestAccounts", []);
                const _signer = await _provider.getSigner();
                const network = await _provider.getNetwork();

                const AMOY_CHAIN_ID = 80002n;
                const AMOY_HEX = "0x13882";

                // Target Amoy Testnet instead of Localhost
                if (network.chainId !== AMOY_CHAIN_ID) {
                    try {
                        await window.ethereum.request({
                            method: 'wallet_switchEthereumChain',
                            params: [{ chainId: AMOY_HEX }],
                        });
                    } catch (switchError) {
                        if (switchError.code === 4902) {
                            await window.ethereum.request({
                                method: 'wallet_addEthereumChain',
                                params: [
                                    {
                                        chainId: AMOY_HEX,
                                        chainName: 'Polygon Amoy Testnet',
                                        rpcUrls: ['https://polygon-amoy.infura.io/v3/74a583d4c8bf45639b4ee37d330654e7'],
                                        nativeCurrency: {
                                            name: 'MATIC',
                                            symbol: 'POL',
                                            decimals: 18
                                        },
                                        blockExplorerUrls: ['https://amoy.polygonscan.com/']
                                    },
                                ],
                            });
                        } else {
                            throw switchError;
                        }
                    }
                    const newProvider = new ethers.BrowserProvider(window.ethereum);
                    const newSigner = await newProvider.getSigner();
                    setProvider(newProvider);
                    setSigner(newSigner);
                    const newNetwork = await newProvider.getNetwork();
                    setChainId(newNetwork.chainId);
                } else {
                    setProvider(_provider);
                    setSigner(_signer);
                    setChainId(network.chainId);
                }

                setAccount(accounts[0]);
                const bal = await _provider.getBalance(accounts[0]);
                setBalance(ethers.formatEther(bal));
                setError(null);
            } catch (err) {
                setError("Failed to connect wallet: " + (err.reason || err.message));
                console.error(err);
            } finally {
                setIsConnecting(false);
            }
        } else {
            setError("MetaMask not found. Please install it.");
        }
    };

    // Keep Wallet Address in Sync with Firestore Profile
    useEffect(() => {
        if (user && account) {
            console.log("Syncing wallet address to Firestore:", account);
            updateUserProfile({ walletAddress: account });
        }
    }, [user, account]);

    // Auto-connect if already authorized
    useEffect(() => {
        const checkConnection = async () => {
            if (window.ethereum) {
                try {
                    const _provider = new ethers.BrowserProvider(window.ethereum);
                    const accounts = await _provider.listAccounts(); // Check if accounts are already exposed
                    if (accounts.length > 0) {
                        const _signer = await _provider.getSigner();
                        const network = await _provider.getNetwork();

                        const addr = await _signer.getAddress();
                        setAccount(addr);
                        const bal = await _provider.getBalance(addr);
                        setBalance(ethers.formatEther(bal));

                        setProvider(_provider);
                        setSigner(_signer);
                        setChainId(network.chainId);
                    }
                } catch (err) {
                    console.log("Not connected");
                }
            }
        };
        checkConnection();
    }, []);

    useEffect(() => {
        if (window.ethereum) {
            const handleAccountsChanged = async (accounts) => {
                if (accounts.length > 0) {
                    const _provider = new ethers.BrowserProvider(window.ethereum);
                    const _signer = await _provider.getSigner();
                    setAccount(accounts[0]);
                    const bal = await _provider.getBalance(accounts[0]);
                    setBalance(ethers.formatEther(bal));
                    setProvider(_provider);
                    setSigner(_signer);
                } else {
                    setAccount(null);
                    setSigner(null);
                }
            };

            const handleChainChanged = (_chainId) => {
                window.location.reload();
            }

            window.ethereum.on('accountsChanged', handleAccountsChanged);
            window.ethereum.on('chainChanged', handleChainChanged);

            return () => {
                window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
                window.ethereum.removeListener('chainChanged', handleChainChanged);
            };
        }
    }, []);

    return (
        <WalletContext.Provider value={{ account, balance, provider, signer, error, chainId, connectWallet }}>
            {children}
        </WalletContext.Provider>
    );
};
