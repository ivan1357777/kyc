/* global BigInt */
import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import "./presale.css";
import * as anchor from "@project-serum/anchor";
import { Program, AnchorProvider, BN } from "@project-serum/anchor";
import idl from "../../utils/presale.json";
import nftMintIdl from "../../utils/nft_mint.json";
import {
  getPresaleProgram,
  getNFTMintProgram,
  getSmartContractProgram,
  SystemProgram,
  connection,
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID
} from "../../utils/solana.js";
import {
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
  createTransferInstruction,
  getMint,
  MINT_SIZE,
  createInitializeMintInstruction,
} from "@solana/spl-token";
import { PublicKey, Transaction, SYSVAR_RENT_PUBKEY, Keypair } from "@solana/web3.js";
import { fetchSNV2Balance } from "../../utils/tokenBalance.js";
// eslint-disable-next-line
import SafeImg from '../../utils/SafeImg';

// IMPORTANT: EXPECTED_MINT must be your token mint address,
// not the presale authority PDA.
const EXPECTED_MINT = "M4KxfRYwZa1K5E1JAKA41RuipX1RhYvoGnyBCAyc9et";
// NEW: Updated NFT mint address. This should be a fresh mint with 0 decimals and 0 supply.
const NFT_MINT = "7J5uSpYgMy7uYbUYgdEocd5Grc5TiBytDqgeFujPsrGc";

// ← from your .env or user input
const USDT_MINT_ADDRESS = "kYwu7vwQAZFAruRjgtxV1CRgq9KCMcjtGZSoEd5DwqG";

const usdtMintPubkey = new PublicKey(USDT_MINT_ADDRESS);

// Token price in lamports (1,000,000 lamports = 0.001 SOL)
const tokenPriceLamports = 1000000;
// Conversion factor: lamports per SOL
const lamportsPerSol = 1000000000;

const Presale = () => {
  // State variables
  // eslint-disable-next-line no-unused-vars
  const [timeLeft, setTimeLeft] = useState({});
  const [tokensSold, setTokensSold] = useState(0); // UPDATED: zero initial, load saved per wallet
  // NEW: track which currency the buyer wants to use
  const [paymentMethod, setPaymentMethod] = useState("SOL");
  const totalTokens = 1700000000;
  const presaleEnd = new Date("2024-12-31T23:59:59").getTime();
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [initializationStatus, setInitializationStatus] = useState("");
  // State for the token amount the buyer wants to purchase (input as string)
  const [buyAmount, setBuyAmount] = useState("");
  const [adminVerified, setAdminVerified] = useState(false);
  // NEW: state for user-held SNV2 balance
  const [userUiBalance, setUserUiBalance] = useState(0);
  // eslint-disable-next-line no-unused-vars
  const [userRawBalance, setUserRawBalance] = useState("0");

  // new: track the user’s desired withdrawal amount (in UI tokens)
  const [withdrawInput, setWithdrawInput] = useState("");
  // NEW: state for UI messages
  const [uiMessage, setUiMessage] = useState("");
  // NEW: state for admin funding presale
  const [showAdminTransferInput, setShowAdminTransferInput] = useState(false);
  const [adminTransferAmount, setAdminTransferAmount] = useState("");

  const [snv2Balance, setSnv2Balance] = useState(0);

  // Wallet state
  const [walletConnected, setWalletConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState("");
  const [wallet, setWallet] = useState(null);
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);

  // Add this state
  const [programInitialized, setProgramInitialized] = useState(false);

  // Move your fetching logic into its own function
  const fetchUserBalance = useCallback(async () => {
    if (!wallet || !wallet.publicKey) { // Ensure wallet and publicKey are available
      setUserUiBalance(0);
      setUserRawBalance("0");
      return;
    }
    try {
      const mintAddr = new PublicKey(EXPECTED_MINT);
      const ata = await getAssociatedTokenAddress(
        mintAddr, 
        wallet.publicKey,
        false,
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID
      );
      const bal = await connection.getTokenAccountBalance(ata);
      setUserUiBalance(bal.value.uiAmount || 0);
      setUserRawBalance(bal.value.amount || "0"); // Also update raw balance
    } catch {
      setUserUiBalance(0);
      setUserRawBalance("0"); // Reset raw balance on error too
    }
  }, [wallet, setUserUiBalance, setUserRawBalance]);

  // eslint-disable-next-line
  const fetchCombinedBalance = async (walletAddress) => {
    if (!walletAddress) return 0;

    try {
      const mintPubkey = new PublicKey(EXPECTED_MINT);
      const ata = await getAssociatedTokenAddress(
        mintPubkey,
        new PublicKey(walletAddress),
        false,
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID
      );

      // Check if ATA exists first
      const accountInfo = await connection.getAccountInfo(ata);
      if (!accountInfo) {
        console.log("ATA doesn't exist yet - creating...");
        return 0; // New account has 0 balance
      }

      const balance = await connection.getTokenAccountBalance(ata);
      return balance.value.uiAmount || 0;
    } catch (error) {
      console.error("Balance fetch error:", error);
      return 0; // Return 0 on error
    }
  };

  // eslint-disable-next-line
  const handlePurchase = async (amount, mintAddress) => {
    if (!walletAddress) {
      alert("Please connect wallet first");
      return;
    }

    try {
      // 1. Process purchase transaction
      // eslint-disable-next-line
      const res = await fetch('http://localhost:5000/api/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          walletAddress,
          amount,
          mintAddress, // ← dynamic now
        })
      });

      // 2. Refresh balance
      const newBalance = await fetchCombinedBalance(walletAddress);
      setSnv2Balance(newBalance);
      
      alert(`Successfully purchased ${amount} SNV2! New balance: ${newBalance}`);
      await fetchUserBalance();
    } catch (error) {
      console.error("Purchase failed:", error);
    }
  };

  // --- Effects ---
  useEffect(() => {
    if (window.solana && window.solana.isPhantom) {
      console.log("Phantom wallet detected:", window.solana);
    } else {
      console.log("Phantom wallet not detected.");
    }
  }, []);

  useEffect(() => {
    if (!window.solana?.isPhantom) {
      setUiMessage("Please install Phantom Wallet to continue");
    }
  }, []);

  useEffect(() => {
    if (!wallet) return;

    const initializePrograms = async () => {
      try {
        const presaleProgram = getPresaleProgram(wallet);
        if (!presaleProgram) return;

        const [pda, bump] = PublicKey.findProgramAddressSync(
          [Buffer.from("presale"), Buffer.from("v6")],
          presaleProgram.programId
        );
        console.log("Computed PDA:", pda.toString(), "Bump:", bump);
      } catch (error) {
        console.error("Program initialization error:", error);
      }
    };

    initializePrograms();
  }, [wallet]);

  useEffect(() => {
    const checkInitialization = async () => {
      if (wallet) {
        try {
          const presaleProgram = getPresaleProgram(wallet);
          const [presaleAccount] = PublicKey.findProgramAddressSync(
            [Buffer.from("presale"), Buffer.from("v6")],
            presaleProgram.programId
          );
          try {
            const presaleState = await presaleProgram.account.presale.fetch(presaleAccount);
            console.log("Stored mint:", presaleState.mint.toString(), "Expected:", EXPECTED_MINT);
            if (presaleState.mint.toString() !== EXPECTED_MINT) {
              setIsInitialized(false);
              const message = "Presale account exists but with the wrong mint. Please close the old presale account and reinitialize.";
              setInitializationStatus(message);
              console.error("Mismatch: Stored mint", presaleState.mint.toString(), "Expected", EXPECTED_MINT);
              setUiMessage("Presale account has been initialized with the wrong mint.\nPlease close the current presale account and reinitialize with the correct token mint.");
            } else {
              setIsInitialized(true);
              setInitializationStatus("Presale is initialized and ready!");
              console.log("Real token mint address:", presaleState.mint.toString());
            }
          } catch (error) {
            setIsInitialized(false);
            setInitializationStatus("Presale not initialized yet");
          }
        } catch (error) {
          console.error("Error checking presale initialization:", error);
          setInitializationStatus("Error checking presale status");
        }
      }
    };
    checkInitialization();
  }, [wallet]);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      const timeRemaining = presaleEnd - now;
      if (timeRemaining <= 0) {
        clearInterval(timer);
        setTimeLeft({});
      } else {
        setTimeLeft({
          days: Math.floor(timeRemaining / (1000 * 60 * 60 * 24)),
          hours: Math.floor((timeRemaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((timeRemaining % (1000 * 60)) / 1000),
        });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [presaleEnd]);

  useEffect(() => {
    if (walletAddress) {
      const saved = localStorage.getItem(`tokensSold-${walletAddress}`);
      setTokensSold(saved ? Number(saved) : 0);
    }
  }, [walletAddress]);

  useEffect(() => {
    const saved = localStorage.getItem('adminVerified');
    if (saved === 'true') setAdminVerified(true);
  }, []);

  // NEW: fetch user SNV2 balance when wallet connects
  useEffect(() => {
    if (wallet && wallet.publicKey) {
      fetchUserBalance();
    }
  }, [wallet, wallet?.publicKey, fetchUserBalance]); // Dependency on wallet.publicKey ensures it runs when publicKey is available

  useEffect(() => {
    const fetchTokensSoldOnChain = async () => {
      try {
        const presaleProgram = getPresaleProgram(wallet);
        const [presaleAccount] = PublicKey.findProgramAddressSync(
          [Buffer.from("presale"), Buffer.from("v6")],
          presaleProgram.programId
        );
        const presaleState = await presaleProgram.account.presale.fetch(presaleAccount);
        // Ensure tokensSold is converted to a number (adjust field name if needed)
        setTokensSold(Number(presaleState.tokensSold.toString()));
      } catch (error) {
        console.error("Error fetching on-chain tokens sold:", error);
      }
    };

    if (wallet && isInitialized) {
      fetchTokensSoldOnChain();
    }
  }, [wallet, isInitialized]);

  useEffect(() => {
    const storedWallet = localStorage.getItem('walletAddress');
    if (storedWallet) {
      const updateBalance = async () => {
        const balance = await fetchSNV2Balance(storedWallet);
        setSnv2Balance(balance);
      };
      updateBalance();
    }
  }, []);

  useEffect(() => {
    const loadBalance = async () => {
      if (walletAddress) { // Only fetch if walletAddress is available
        const balance = await fetchCombinedBalance(walletAddress);
        setSnv2Balance(balance);
      }
    };
    loadBalance();
  }, [walletAddress, fetchCombinedBalance]);

  useEffect(() => {
    const storedWalletAddress = localStorage.getItem('walletAddress');
    if (storedWalletAddress && window.solana?.isPhantom) {
      handleConnectWallet();
    }
  }, []);

  useEffect(() => {
    const checkAdminStatus = async () => {
      if (!wallet || !wallet.publicKey) return;
      
      try {
        const presaleProgram = getPresaleProgram(wallet);
        if (!presaleProgram) return;
        
        const [presaleAccount] = await PublicKey.findProgramAddressSync(
          [Buffer.from("presale"), Buffer.from("v6")],
          presaleProgram.programId
        );
        
        const presaleState = await presaleProgram.account.presale.fetch(presaleAccount);
        const isWalletAdmin = presaleState.admin.equals(wallet.publicKey);
        
        setIsAdmin(isWalletAdmin);
        setAdminVerified(isWalletAdmin);
        localStorage.setItem('adminVerified', isWalletAdmin.toString());
      } catch (error) {
        console.error("Error checking admin status:", error);
        setIsAdmin(false);
        setAdminVerified(false);
      }
    };

    checkAdminStatus();
  }, [wallet]);

  // Add this useEffect
  useEffect(() => {
    const verifyProgram = async () => {
      if (!wallet) return;

      try {
        const program = getPresaleProgram(wallet);
        if (!program) {
          throw new Error("Program not initialized");
        }

        // Derive the same PDA your Rust uses
        const [presalePda] = PublicKey.findProgramAddressSync(
          [Buffer.from("presale"), Buffer.from("v6")],
          program.programId
        );
        // fetch only that one account
        await program.account.presale.fetch(presalePda);
        setProgramInitialized(true);
      } catch (error) {
        console.error("Program verification failed:", error);
        setProgramInitialized(false);
      }
    };

    verifyProgram();
  }, [wallet]);

  // --- Function Definitions ---

  const handleConnectWallet = async () => {
    if (!window.solana?.isPhantom) {
      setUiMessage("Phantom Wallet not detected");
      return;
    }

    setIsLoading(true);
    setUiMessage("Connecting wallet...");

    try {
      // Step 1: Connect wallet
      const response = await window.solana.connect();
      const walletInstance = window.solana;
      
      // Step 2: Verify network connection
      try {
        await connection.getVersion();
      } catch (error) {
        throw new Error("Network connection failed");
      }

      // Step 3: Initialize program with retry
      let presaleProgram = null;
      let attempts = 0;
      const maxAttempts = 3;
      const delay = 1000;

      while (attempts < maxAttempts && !presaleProgram) {
        attempts++;
        try {
          presaleProgram = getPresaleProgram(walletInstance);
          if (presaleProgram) {
            break;
          }
        } catch (error) {
          console.warn(`Attempt ${attempts} failed:`, error.message);
          if (attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, delay));
          }
        }
      }

      if (!presaleProgram) {
        throw new Error("Failed to initialize program after retries");
      }

      // Update state
      setWallet(walletInstance);
      setWalletAddress(response.publicKey.toString());
      setWalletConnected(true);
      setProgramInitialized(true);
      setUiMessage("Wallet connected successfully!");
      
      // Store wallet address
      localStorage.setItem('walletAddress', response.publicKey.toString());
      
    } catch (error) {
      console.error("Connection failed:", error);
      setUiMessage(`Connection failed: ${error.message}`);
      setProgramInitialized(false);
    } finally {
      setIsLoading(false);
    }
  };

  // Separate admin check function
  const checkAdminStatus = async (wallet) => {
    try {
      const presaleProgram = getPresaleProgram(wallet);
      if (!presaleProgram) return;

      const [presaleAccount] = await PublicKey.findProgramAddressSync(
        [Buffer.from("presale"), Buffer.from("v6")],
        presaleProgram.programId
      );
      
      const presaleState = await presaleProgram.account.presale.fetch(presaleAccount);
      const isAdmin = presaleState.admin.equals(wallet.publicKey);
      
      setIsAdmin(isAdmin);
      setAdminVerified(isAdmin);
      localStorage.setItem('adminVerified', isAdmin.toString());
    } catch (error) {
      console.error("Admin check failed:", error);
      setIsAdmin(false);
      setAdminVerified(false);
    }
  };

  const handleDisconnectWallet = async () => {
    if (window.solana) {
      try {
        await window.solana.disconnect();
        setWallet(null);
        setWalletAddress("");
        setWalletConnected(false);
        localStorage.removeItem('walletAddress');
        setUiMessage("Wallet disconnected");
      } catch (error) {
        console.error("Wallet disconnection error:", error);
      }
    }
  };

  const initializePresale = async () => {
    if (!wallet) {
      setUiMessage("Please connect your wallet first!");
      return;
    }
    setIsLoading(true);
    setInitializationStatus("Initializing presale...");
    setUiMessage("");
    try {
      const presaleProgram = getPresaleProgram(wallet);
      const [presalePda] = PublicKey.findProgramAddressSync(
        [Buffer.from("presale"), Buffer.from("v6")],
        presaleProgram.programId
      );

      const [presaleAuthority] = PublicKey.findProgramAddressSync(
        [Buffer.from("presale_authority"), presalePda.toBuffer()],
        presaleProgram.programId
      );

      const [vaultPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("vault")],
        presaleProgram.programId
      );

      const mintAddress = new PublicKey(EXPECTED_MINT);

      // Get or create token account for the vault
      const vaultTokenAccount = await getAssociatedTokenAddress(
        mintAddress,
        presaleAuthority,
        true
      );

      // Check if vault token account exists, if not create it
      try {
        const accountInfo = await connection.getAccountInfo(vaultTokenAccount);
        if (!accountInfo) {
          const createATAIx = createAssociatedTokenAccountInstruction(
            wallet.publicKey,
            vaultTokenAccount,
            presaleAuthority,
            mintAddress,
            TOKEN_PROGRAM_ID,
            ASSOCIATED_TOKEN_PROGRAM_ID
          );
          const ataTx = new anchor.web3.Transaction().add(createATAIx);
          ataTx.feePayer = wallet.publicKey;
          ataTx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
          const signedAtaTx = await wallet.signTransaction(ataTx);
          const ataTxid = await connection.sendRawTransaction(signedAtaTx.serialize());
          await connection.confirmTransaction(ataTxid, "confirmed");
          console.log("Created vault token account:", vaultTokenAccount.toString());
        }
      } catch (err) {
        console.error("Error checking/creating vault token account:", err);
        throw err;
      }

      const tx = await presaleProgram.methods
        .initializePresale(
          new BN(totalTokens),        // total_tokens: u64
          new BN(tokenPriceLamports), // token_price: u64
          0,                          // withdrawal_fee_bps: u16
          0,                          // transfer_fee_bps: u16
        )
        .accounts({
          presale: presalePda,
          admin:    wallet.publicKey,
          vault:    vaultPda,
          mint:     mintAddress,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      console.log("Presale initialized:", tx);
      setIsInitialized(true);
      setInitializationStatus("Presale initialized and ready!");
      setUiMessage("Presale initialized successfully!");

    } catch (error) {
      console.error("Failed to initialize presale:", error);
      setInitializationStatus("Initialization failed");
      setUiMessage(`Failed to initialize presale: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const transferTokensToPresale = async () => {
    if (!wallet) {
      setUiMessage("Please connect your wallet first!");
      return;
    }
    if (!isInitialized) {
      setUiMessage("Presale not initialized. Please initialize first.");
      return;
    }

    const uiAmountToTransfer = parseFloat(adminTransferAmount);
    if (isNaN(uiAmountToTransfer) || uiAmountToTransfer <= 0) {
      setUiMessage("Please enter a valid amount greater than 0 for the transfer.");
      return;
    }

    setIsLoading(true);
    setUiMessage("");
    try {
      const presaleProgram = getPresaleProgram(wallet);
      const [presaleAccount] = PublicKey.findProgramAddressSync(
        [Buffer.from("presale"), Buffer.from("v6")],
        presaleProgram.programId
      );

      // 2) Derive the same vault PDA you passed in at init
      // eslint-disable-next-line no-unused-vars
      const [vaultPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("vault")],
        presaleProgram.programId
      );

      const [presaleAuthority] = PublicKey.findProgramAddressSync(
        [Buffer.from("presale_authority"), presaleAccount.toBuffer()],
        presaleProgram.programId
      );
      
      // Get the token mint
      const mintAddress = new PublicKey(EXPECTED_MINT);
      
      // 1) Derive the buyer ATA
      const myTokenAccount = await getAssociatedTokenAddress(
        mintAddress,
        wallet.publicKey,
        false,
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID
      );

      // 2) Try fetch balance, or auto‑create ATA if missing
      let tokenAccountInfo;
      try {
        tokenAccountInfo = await connection.getTokenAccountBalance(myTokenAccount);
      } catch (err) {
        if (err.message.includes("could not find account")) {
          console.log("Buyer ATA missing, creating it...");
          const createAtaIx = createAssociatedTokenAccountInstruction(
            wallet.publicKey,
            myTokenAccount,
            wallet.publicKey,
            mintAddress,
            TOKEN_PROGRAM_ID,
            ASSOCIATED_TOKEN_PROGRAM_ID
          );
          const ataTx = new anchor.web3.Transaction().add(createAtaIx);
          ataTx.feePayer = wallet.publicKey;
          ataTx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
          const signedAtaTx = await wallet.signTransaction(ataTx);
          const ataSig = await connection.sendRawTransaction(signedAtaTx.serialize());
          await connection.confirmTransaction(ataSig, "confirmed");
          console.log("Created ATA:", myTokenAccount.toString());

          // retry balance fetch
          tokenAccountInfo = await connection.getTokenAccountBalance(myTokenAccount);
        } else {
          console.error("Error fetching token balance:", err);
          setUiMessage(`Error checking token balance: ${err.message}`);
          setIsLoading(false);
          return;
        }
      }

      console.log("Your token balance:", tokenAccountInfo.value.uiAmount);
      if (tokenAccountInfo.value.uiAmount <= 0) {
        setUiMessage("You (admin) don't have any tokens to transfer. Please mint or acquire tokens first.");
        setIsLoading(false);
        return;
      }
      
      // Convert UI amount to raw amount using mint decimals
      const mintInfo = await getMint(connection, mintAddress);
      const decimals = mintInfo.decimals;
      const rawAmountToTransfer = new anchor.BN(uiAmountToTransfer * Math.pow(10, decimals));
      
      if (rawAmountToTransfer.gt(new anchor.BN(tokenAccountInfo.value.amount))) {
        setUiMessage("You (admin) don't have enough tokens in your wallet. Please enter a smaller amount.");
        setIsLoading(false);
        return;
      }
      
      // Get the presale authority's token account
      const presaleTokenAccount = await getAssociatedTokenAddress(
        mintAddress,
        presaleAuthority,
        true,
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID
      );
      
      // Check if the presale token account exists
      const presaleTokenAccountInfo = await connection.getAccountInfo(presaleTokenAccount);
      if (!presaleTokenAccountInfo) {
        console.log("Creating presale token account...");
        const createATAIx = createAssociatedTokenAccountInstruction(
          wallet.publicKey,
          presaleTokenAccount,
          presaleAuthority,
          mintAddress,
          TOKEN_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );
        const ataTx = new anchor.web3.Transaction().add(createATAIx);
        ataTx.feePayer = wallet.publicKey;
        const { blockhash } = await connection.getLatestBlockhash();
        ataTx.recentBlockhash = blockhash;
        const signedAtaTx = await wallet.signTransaction(ataTx);
        const ataTxid = await connection.sendRawTransaction(signedAtaTx.serialize());
        await connection.confirmTransaction(ataTxid, "confirmed");
        console.log("Created presale token account:", presaleTokenAccount.toString());
      }
      
      // Transfer tokens to presale account
      console.log("Transferring tokens to presale:", rawAmountToTransfer.toString());
      const transferIx = createTransferInstruction(
        myTokenAccount,
        presaleTokenAccount,
        wallet.publicKey,
        rawAmountToTransfer.toNumber(), // Use the raw amount
        [],
        TOKEN_PROGRAM_ID
      );
      
      const tx = new anchor.web3.Transaction().add(transferIx);
      tx.feePayer = wallet.publicKey;
      const { blockhash } = await connection.getLatestBlockhash();
      tx.recentBlockhash = blockhash;
      
      const signedTx = await wallet.signTransaction(tx);
      const txid = await connection.sendRawTransaction(signedTx.serialize());
      console.log("Transaction signature:", txid);
      await connection.confirmTransaction(txid, "confirmed");
      
      console.log("Tokens transferred to presale account:", txid);
      setUiMessage(`Successfully transferred ${uiAmountToTransfer.toString()} tokens to presale contract!`);
      setAdminTransferAmount(""); // Clear the input
      setShowAdminTransferInput(false); // Hide the input section
    } catch (error) {
      console.error("Failed to transfer tokens:", error);
      if (error.message.includes("insufficient funds")) {
        setUiMessage("Failed to transfer tokens: You don't have enough tokens in your wallet.");
      } else if (error.message.includes("0x1")) {
        setUiMessage("Failed to transfer tokens: Insufficient token balance. Try a smaller amount.");
      } else {
        setUiMessage(`Failed to transfer tokens: ${error.message}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleInitiateAdminTransfer = () => {
    if (!wallet) {
      setUiMessage("Please connect your wallet first!");
      return;
    }
    if (!isInitialized) {
      setUiMessage("Presale not initialized. Please initialize first.");
      return;
    }
    setShowAdminTransferInput(!showAdminTransferInput); // Toggle visibility
    setAdminTransferAmount(""); // Clear previous amount
    setUiMessage(""); // Clear any previous messages
  };

  const handleBuyTokens = async () => {
    if (!programInitialized) {
      setUiMessage("Program not properly initialized");
      return;
    }
    if (!wallet || !wallet.publicKey) {
      setUiMessage("Please connect wallet first");
      return;
    }
    if (!isInitialized) {
      setUiMessage("Presale not initialized");
      return;
    }
  
    const amountNumber = parseInt(buyAmount, 10);
    if (isNaN(amountNumber) || amountNumber <= 0) {
      setUiMessage("Enter a valid amount");
      return;
    }
  
    setIsLoading(true);
    setUiMessage("Processing transaction...");
  
    try {
      const presaleProgram = getPresaleProgram(wallet);
      if (!presaleProgram) {
        throw new Error("Failed to initialize presale program");
      }
  
      // 1) Derive PDAs
      const [presalePda] = PublicKey.findProgramAddressSync(
        [Buffer.from("presale"), Buffer.from("v6")],
        presaleProgram.programId
      );
      const [presaleAuthority] = PublicKey.findProgramAddressSync(
        [Buffer.from("presale_authority"), presalePda.toBuffer()],
        presaleProgram.programId
      );
      const buyerState = PublicKey.findProgramAddressSync(
        [Buffer.from("buyer"), presalePda.toBuffer(), wallet.publicKey.toBuffer()],
        presaleProgram.programId
      )[0];
  
      // 2) Compute mint & buyer ATA
      const mintPubkey = new PublicKey(EXPECTED_MINT);
      const buyerTokenAccount = await getAssociatedTokenAddress(
        mintPubkey,
        wallet.publicKey,
        false,
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID
      );
  
      // ── NEW: Ensure the buyer’s ATA exists ────────────────────────────
      if (!(await connection.getAccountInfo(buyerTokenAccount))) {
        console.log("Buyer ATA missing – creating it…");
        const createAtaIx = createAssociatedTokenAccountInstruction(
          wallet.publicKey,      // payer
          buyerTokenAccount,     // ATA address
          wallet.publicKey,      // owner
          mintPubkey,            // mint
          TOKEN_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );
        const ataTx = new Transaction().add(createAtaIx);
        ataTx.feePayer = wallet.publicKey;
        ataTx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
        const signedAtaTx = await wallet.signTransaction(ataTx);
        const ataSig = await connection.sendRawTransaction(signedAtaTx.serialize());
        await connection.confirmTransaction(ataSig, "confirmed");
        console.log("Created buyer ATA:", buyerTokenAccount.toBase58());
      }
  
      // 3) Derive vault PDA
      const [vaultPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("vault")],
        presaleProgram.programId
      );
      const vaultAddress = vaultPda;
  
      // 4) Call your buyTokens instruction
      const tx = await presaleProgram.methods
        .buyTokens(new anchor.BN(amountNumber))
        .accounts({
          presale:           presalePda,
          buyer:             wallet.publicKey,
          mint:              mintPubkey,
          buyerTokenAccount,          // now guaranteed to exist
          presaleAuthority,
          vault:             vaultAddress,
          buyerState,
          tokenProgram:      TOKEN_PROGRAM_ID,
          systemProgram:     SystemProgram.programId,
        })
        .rpc();
  
      setUiMessage(`Successfully purchased ${amountNumber} SNV2! Tx: ${tx}`);
      await fetchUserBalance();
  
    } catch (error) {
      console.error("Transaction failed:", error);
      setUiMessage(`Transaction failed: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };  

  const handleBuyWithUsdt = async () => {
    if (!wallet || !wallet.publicKey) {
      setUiMessage("Please connect your wallet first");
      return;
    }
    if (!isInitialized) {
      setUiMessage("Presale not initialized");
      return;
    }
    const amountUi = parseFloat(buyAmount);
    if (isNaN(amountUi) || amountUi <= 0) {
      setUiMessage("Enter a valid amount");
      return;
    }
    setIsLoading(true);
    setUiMessage("Processing USDT payment…");

    try {
      const presaleProgram = getPresaleProgram(wallet);
      const instructions = [];

      // Derive the vault PDA
      const [vaultPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("vault")],
        presaleProgram.programId
      );

      // 2) Fetch the buyer’s USDT ATA (and create if missing)
      const userUsdtAta = await getAssociatedTokenAddress(
        usdtMintPubkey,
        wallet.publicKey
      );
      if (!(await connection.getAccountInfo(userUsdtAta))) {
        instructions.push(
          createAssociatedTokenAccountInstruction(
            wallet.publicKey,     // payer
            userUsdtAta,          // ata
            wallet.publicKey,     // owner
            usdtMintPubkey,
            TOKEN_PROGRAM_ID,
            ASSOCIATED_TOKEN_PROGRAM_ID
          )
        );
      }

      // 3) Fetch the vault’s USDT ATA (PDA owner; allow off‑curve)
      const vaultUsdtAta = await getAssociatedTokenAddress(
        usdtMintPubkey,
        vaultPda,
        true
      );
      if (!(await connection.getAccountInfo(vaultUsdtAta))) {
        instructions.push(
          createAssociatedTokenAccountInstruction(
            wallet.publicKey, // payer
            vaultUsdtAta,
            vaultPda,         // owner of ATA
            usdtMintPubkey,
            TOKEN_PROGRAM_ID,
            ASSOCIATED_TOKEN_PROGRAM_ID
          )
        );
      }

      // 4) Build your USDT transfer
      // New — send only the dollar‑equivalent cost:
      const mintInfo    = await getMint(connection, usdtMintPubkey);
      const decimals    = mintInfo.decimals;
      const costSol     = (amountUi * tokenPriceLamports) / lamportsPerSol;
      const rawAmount   = Math.floor(costSol * 10 ** decimals);

      // NEW: Check user's USDT balance (treat missing ATA as zero)
      let userBalance = BigInt(0);
      try {
        const bal = await connection.getTokenAccountBalance(userUsdtAta);
        userBalance = BigInt(bal.value.amount);
      } catch (err) {
        // ATA not found → balance stays 0
        console.warn("User USDT ATA not found, assuming 0 balance");
      }
      if (userBalance < BigInt(rawAmount)) {
        const requiredUi  = rawAmount / (10 ** decimals);
        const availableUi = Number(userBalance) / (10 ** decimals);
        throw new Error(
          `Not enough USDT. Required: ${requiredUi.toFixed(decimals)}, available: ${availableUi}`
        );
      }

      instructions.push(
        createTransferInstruction(
          userUsdtAta,
          vaultUsdtAta,
          wallet.publicKey,
          rawAmount,              // ← pays correct cost, not amountUi
          [],
          TOKEN_PROGRAM_ID
        )
      );

      // 5) Send the combined transaction
      const tx = new Transaction().add(...instructions);
      tx.feePayer = wallet.publicKey;
      const { blockhash } = await connection.getLatestBlockhash();
      tx.recentBlockhash = blockhash;

      const signedTx = await wallet.signTransaction(tx);
      const sig = await connection.sendRawTransaction(signedTx.serialize());
      await connection.confirmTransaction(sig, "confirmed");

      setUiMessage(`USDT sent! Txn: ${sig}`);
      // (Optionally) now call your on‑chain Anchor buyWithUsdt ix to mint SNV2
    } catch (err) {
      console.error(err);
      let message = `USDT purchase failed: ${err.message}`;
      // NEW: Check for SendTransactionError and extract logs
      if (err.getLogs) {
        const logs = await err.getLogs();
        console.log("Transaction Logs:", logs);
        if (logs.some(log => log.includes("insufficient funds"))) {
          message = "USDT purchase failed: Insufficient USDT balance.";
        } else {
          message += `\nLogs: ${logs.join('\n')}`;
        }
      }
      setUiMessage(message);
    } finally {
      setIsLoading(false);
    }
  };

  // Fixed smart contract action:
  // If the account exists, call update; if it doesn't, call initialize.
  const handleSmartContractAction = async () => {
    if (!wallet || !wallet.publicKey) {
      setUiMessage("Please connect your wallet first!");
      return;
    }
    
    setUiMessage("");
    try {
      const smartProgram = getSmartContractProgram(wallet);
      if (!smartProgram) {
        throw new Error("Failed to initialize smart contract program");
      }

      const [myAccount] = PublicKey.findProgramAddressSync(
        [Buffer.from("smart_contract"), wallet.publicKey.toBuffer()],
        smartProgram.programId
      );
      
      let tx;
      try {
        // Try fetching the account; if it exists, update it.
        await smartProgram.account.myData.fetch(myAccount);
        tx = await smartProgram.methods.update(new anchor.BN(42))
          .accounts({
            myAccount: myAccount,
          })
          .rpc();
        setUiMessage("Smart contract update was successful! Transaction: " + tx);
      } catch (fetchError) {
        // If fetching fails (account does not exist), initialize it.
        tx = await smartProgram.methods.initialize(new anchor.BN(42))
          .accounts({
            myAccount: myAccount,
            user: wallet.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .rpc();
        setUiMessage("Smart contract initialization was successful! Transaction: " + tx);
      }
    } catch (error) {
      console.error("Smart contract action failed:", error);
      setUiMessage("Smart contract action failed: " + error.message);
    }
  };

  const closePresaleAccount = async () => {
    if (!wallet) {
      setUiMessage("Please connect your wallet first!");
      return;
    }
    setUiMessage("");
    try {
      const presaleProgram = getPresaleProgram(wallet);
      const [existingPresalePDA] = PublicKey.findProgramAddressSync(
        [Buffer.from("presale"), Buffer.from("v6")],
        presaleProgram.programId
      );
      const tx = await presaleProgram.rpc.closePresale({
        accounts: {
          presale: existingPresalePDA,
          admin: wallet.publicKey,
          systemProgram: SystemProgram.programId,
        },
      });
      console.log("Presale account closed. Transaction:", tx);
      setUiMessage("Presale account closed successfully!");
    } catch (error) {
      console.error("Error closing presale account:", error);
      setUiMessage(`Error closing presale account: ${error.message}`);
    }
  };

  const handleWithdrawTokens = async () => {
    if (isLoading) {
      console.warn("Withdraw operation already in progress. Please wait.");
      return;
    }
    if (!wallet) {
        setUiMessage("Please connect your wallet first!");
        return;
    }
    if (!isInitialized) {
        setUiMessage("Presale isn’t initialized yet.");
        return;
    }

    // parse the UI input
    const uiAmt = parseFloat(withdrawInput);
    if (isNaN(uiAmt) || uiAmt <= 0) {
      setUiMessage("Enter a valid withdrawal amount.");
      return;
    }
    if (uiAmt > userUiBalance) {
      setUiMessage("Cannot withdraw more than you hold.");
      return;
    }

    setIsLoading(true);
    setUiMessage("");
    try {
      const presaleProgram = getPresaleProgram(wallet);

      // find PDAs exactly as in your contract
      const [presaleAccount] = PublicKey.findProgramAddressSync(
        [Buffer.from("presale"), Buffer.from("v6")],
        presaleProgram.programId
      );
      const [presaleAuthority] = PublicKey.findProgramAddressSync(
        [Buffer.from("presale_authority"), presaleAccount.toBuffer()],
        presaleProgram.programId
      );

      // ── DEFINE THE MINT PK ───────────────────────────────────────────
      const mintPubkey = new PublicKey(EXPECTED_MINT);

      // token accounts
      const vaultTokenAccount = await getAssociatedTokenAddress(
        mintPubkey,
        presaleAuthority,
        true
      );
      const destination = await getAssociatedTokenAddress(
        mintPubkey,
        wallet.publicKey,
        false
      );
      const platformFeeWallet = new PublicKey("6gC743hN33nDTjStodSA4e3oUK4Y2n2F3mMbnA822HqC");
      const platformFeeTokenAccount = await getAssociatedTokenAddress(
        mintPubkey,
        platformFeeWallet,
        true
      );

      // ── ENSURE DESTINATION ATA EXISTS ───────────────────────────────────
      if (!(await connection.getAccountInfo(destination))) {
        console.log("Destination ATA missing, creating it…");
        const createDestIx = createAssociatedTokenAccountInstruction(
          wallet.publicKey,          // payer
          destination,               // ata
          wallet.publicKey,          // owner
          mintPubkey,                // mint
          TOKEN_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );
        const destTx = new anchor.web3.Transaction().add(createDestIx);
        destTx.feePayer = wallet.publicKey;
        destTx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
        const signedDest = await wallet.signTransaction(destTx);
        const destSig = await connection.sendRawTransaction(signedDest.serialize());
        await connection.confirmTransaction(destSig, "confirmed");
        console.log("Created destination ATA:", destination.toBase58());
      }

      // ── ENSURE PLATFORM‑FEE ATA EXISTS ─────────────────────────────────
      if (!(await connection.getAccountInfo(platformFeeTokenAccount))) {
        console.log("Platform fee ATA missing, creating it…");
        const createFeeIx = createAssociatedTokenAccountInstruction(
          wallet.publicKey,          // payer
          platformFeeTokenAccount,   // ata
          platformFeeWallet,         // owner
          mintPubkey,                // mint
          TOKEN_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );
        const feeTx = new anchor.web3.Transaction().add(createFeeIx);
        feeTx.feePayer = wallet.publicKey;
        feeTx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
        const signedFee = await wallet.signTransaction(feeTx);
        const feeSig = await connection.sendRawTransaction(signedFee.serialize());
        await connection.confirmTransaction(feeSig, "confirmed");
        console.log("Created platform-fee ATA:", platformFeeTokenAccount.toBase58());
      }

      // ── ENSURE VAULT ATA EXISTS ───────────────────────────────────────────
      const vaultInfo = await connection.getAccountInfo(vaultTokenAccount);
      if (!vaultInfo) {
        console.log("Vault ATA missing, creating it…");
        const createVaultAtaIx = createAssociatedTokenAccountInstruction(
          /* payer: */      wallet.publicKey,
          /* ata: */        vaultTokenAccount,
          /* owner: */      presaleAuthority,
          /* mint: */       mintPubkey,
          TOKEN_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );

        // send a one‑off tx to create the ATA
        const ataTx = new anchor.web3.Transaction().add(createVaultAtaIx);
        ataTx.feePayer = wallet.publicKey;
        ataTx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
        const signedAta = await wallet.signTransaction(ataTx);
        const ataSig = await connection.sendRawTransaction(signedAta.serialize(), { preflightCommitment: "confirmed" });
        await connection.confirmTransaction(ataSig, "confirmed");
        console.log("Vault ATA created:", vaultTokenAccount.toBase58());
      }
      // ── ATA ready! ─────────────────────────────────────────────────────────

      // fetch mint info before withdrawal to get decimals & supply
      const mintInfo = await getMint(connection, mintPubkey);
      const decimals     = mintInfo.decimals;
      const supplyBefore = mintInfo.supply;
      // eslint-disable-next-line no-unused-vars
      const factor = new anchor.BN(10).pow(new anchor.BN(decimals));
      const rawAmount = new anchor.BN(
        Math.floor(uiAmt * Math.pow(10, decimals)).toString()
      );

      console.log(`→ Withdrawing ${uiAmt} SNV2 (${rawAmount.toString()} raw units)`);

      // call your withdrawTokens ix
      const tx = await presaleProgram.methods
        .withdrawTokens(rawAmount)
        .accounts({
          presale: presaleAccount,
          presaleAuthority,
          mint: mintPubkey,
          vaultTokenAccount,
          destination,
          platformFeeTokenAccount,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        })
        .rpc();

      console.log("⛓  Withdraw tx:", tx);

      // no on‐chain fee field—treat raw amount as net
      const netAmount = rawAmount;
      console.log(`🎁 Net received: ${netAmount.toNumber() / 10**decimals} SNV2`);

      // ── Confirm burn happened by comparing mint supply ────────────────
      const mintInfoAfter = await getMint(connection, mintPubkey);
      const supplyAfter   = mintInfoAfter.supply;
      const burnedRaw     = supplyBefore - supplyAfter;
      const burnedUi      = Number(burnedRaw) / (10 ** decimals);
      console.log(`🔥 Burned fee: ${burnedUi} SNV2`);
      console.log(`🔗 Burn “destination”: mint account ${mintPubkey.toBase58()}`);

      // ── Balance update ───────────────────────────────────────────────────
      await fetchUserBalance();
      console.log(`📊 New SNV2 balance:    ${userUiBalance} SNV2`);
      // Optionally: clear the input and/or optimistically update UI
      setWithdrawInput("");
      
      console.log("Withdraw successful:", tx);
      setUiMessage(`Withdrew ${netAmount.toNumber() / 10**decimals} SNV2 successfully!`);
    } catch (err) {
      console.error("Withdraw failed:", err);
      setUiMessage(`Withdraw failed: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const mintTokensToWallet = async () => {
    if (isLoading) {
      console.warn("Mint operation already in progress. Please wait.");
      return;
    }
    if (!wallet) {
      setUiMessage("Please connect your wallet first!");
      return;
    }
    setIsLoading(true);
    setUiMessage("");
    try {
      // FIX: Use NFT_MINT for NFT minting.
      const mintAddress = new PublicKey(NFT_MINT);
      const myTokenAccount = await getAssociatedTokenAddress(
        mintAddress,
        wallet.publicKey,
        false,
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID
      );
      const accountInfo = await connection.getAccountInfo(myTokenAccount);
      if (!accountInfo) {
        console.log("Token account does not exist, creating it...");
        const createATAIx = createAssociatedTokenAccountInstruction(
          wallet.publicKey,
          myTokenAccount,
          wallet.publicKey,
          mintAddress,
          TOKEN_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );
        const ataTx = new anchor.web3.Transaction().add(createATAIx);
        ataTx.feePayer = wallet.publicKey;
        const { blockhash } = await connection.getLatestBlockhash();
        ataTx.recentBlockhash = blockhash;
        const signedAtaTx = await wallet.signTransaction(ataTx);
        const ataTxid = await connection.sendRawTransaction(signedAtaTx.serialize());
        await connection.confirmTransaction(ataTxid, "confirmed");
        console.log("Created token account:", myTokenAccount.toString());
      }
      
      // Initialize the NFT mint program using the helper (injects metadata.address)
      const tokenMintProgram = getNFTMintProgram(wallet);
      
      try {
        const [mintAuthority, bump] = PublicKey.findProgramAddressSync(
          [Buffer.from("mint_authority"), mintAddress.toBuffer()],
          tokenMintProgram.programId
        );
        
        const txid = await tokenMintProgram.methods
          .mintNft()                         // ← zero args
          .accounts({
            mint:         mintAddress,
            tokenAccount: myTokenAccount,
            authority:    mintAuthority,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: SystemProgram.programId,
            rent:          SYSVAR_RENT_PUBKEY,
          })
          .rpc();
        
        console.log("Tokens minted:", txid);
        await connection.confirmTransaction(txid, "confirmed");
        const tokenAccountInfo = await connection.getTokenAccountBalance(myTokenAccount);
        console.log("Your new token balance:", tokenAccountInfo.value.uiAmount);
        setUiMessage(`Successfully minted tokens to your wallet! Transaction: ${txid}`);
      } catch (error) {
        if (error.message.includes("the total supply of this token is fixed")) {
          const shouldTransfer = window.confirm(
            "Cannot mint more tokens - the token supply is fixed and has reached its maximum.\n\n" +
            "Would you like to transfer tokens from the presale contract instead?"
          );
          if (shouldTransfer) {
            transferTokensToPresale(); // This function will set its own UI messages
          } else {
            setUiMessage("Minting cancelled. Token supply is fixed.");
          }
        } else {
          // ❗ Dump the full AnchorError object
          console.error("🚨 Full AnchorError:", error);
      
          // ❗ If Anchor attached raw logs, print them line by line
          if (error.logs) {
            console.error("🚨 Program / Anchor logs:");
            error.logs.forEach((line) => console.error("   ", line));
          }
      
          // Optional: if you want to inspect more metadata
          if (error.error) {
            console.error("🚨 Nested error info:", error.error);
          }
      
          setUiMessage(
            `Mint failed: ${error.message}\n\n(See console for full error & logs.)`
          );
        }
      }
    } catch (error) {
      console.error("Failed to mint tokens:", error);
      if (error.logs) {
        console.error("Transaction logs:", error.logs);
      }
      setUiMessage(`Failed to mint tokens: ${error.message}\n\nCheck console for detailed logs.`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMintNFT = async () => {
    if (!wallet) {
      setUiMessage("Please connect your wallet first!");
      return;
    }
    setIsLoading(true);
    setUiMessage("");
    try {
      const nftProgram = getNFTMintProgram(wallet);
      
      // 1) Create the mint account keypair
      const mintKeypair = Keypair.generate();
      const mintAddress = mintKeypair.publicKey;
      console.log("New NFT mint address:", mintAddress.toBase58());

      // Derive your PDA authority
      const [mintAuthorityPDA, bump] = PublicKey.findProgramAddressSync(
        [Buffer.from("mint_authority"), mintAddress.toBuffer()],
        nftProgram.programId
      );

      // 2) Allocate and fund it
      const lamports = await connection.getMinimumBalanceForRentExemption(MINT_SIZE);
      let txInit = new Transaction().add(
        SystemProgram.createAccount({
          fromPubkey: wallet.publicKey,
          newAccountPubkey: mintKeypair.publicKey,
          space: MINT_SIZE,
          lamports,
          programId: TOKEN_PROGRAM_ID,
        }),
        // 3) Initialize with 0 decimals, mintAuthority = PDA
        createInitializeMintInstruction(
          mintKeypair.publicKey,
          0,                   // decimals
          mintAuthorityPDA,    // mint authority
          null,                // freeze authority (optional)
          TOKEN_PROGRAM_ID
        )
      );
      txInit.feePayer = wallet.publicKey;
      txInit.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;

      // 4) Sign with both wallet and new mint
      const signed = await wallet.signTransaction(txInit);
      signed.partialSign(mintKeypair);

      const sig = await connection.sendRawTransaction(signed.serialize());
      await connection.confirmTransaction(sig, "confirmed");
      console.log("Initialized NFT mint:", mintKeypair.publicKey.toBase58());
  
      const buyerNFTTokenAccount = await getAssociatedTokenAddress(
        mintAddress,
        wallet.publicKey,
        false,
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID
      );
  
      const accountInfo = await connection.getAccountInfo(buyerNFTTokenAccount);
      if (!accountInfo) {
        console.log("NFT buyer token account does not exist, creating it...");
        const createATAIx = createAssociatedTokenAccountInstruction(
          wallet.publicKey,
          buyerNFTTokenAccount,
          wallet.publicKey,
          mintAddress,
          TOKEN_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );
        const ataTx = new anchor.web3.Transaction().add(createATAIx);
        ataTx.feePayer = wallet.publicKey;
        ataTx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
        const signedAtaTx = await wallet.signTransaction(ataTx);
        const ataTxid = await connection.sendRawTransaction(signedAtaTx.serialize());
        await connection.confirmTransaction(ataTxid, "confirmed");
        console.log("Created NFT associated token account:", buyerNFTTokenAccount.toString());
      } else {
        console.log("NFT buyer token account exists:", buyerNFTTokenAccount.toString());
      }
  
      const txid = await nftProgram.methods
        .mintNft(bump)                       // pass the bump
        .accounts({
          mint:                    mintAddress,
          tokenAccount:            buyerNFTTokenAccount,
          authority:               mintAuthorityPDA,   // the PDA, not your wallet
          payer:                   wallet.publicKey,   // matches the on-chain `payer: Signer`
          tokenProgram:            TOKEN_PROGRAM_ID,
          associatedTokenProgram:  ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram:           SystemProgram.programId,
          rent:                    SYSVAR_RENT_PUBKEY,
        })
        .rpc();
      
      console.log("🎉 NFT minted:", txid);
      setUiMessage(`NFT minted successfully! Transaction: ${txid}`);
    } catch (error) {
      console.error("NFT minting failed:", error);
      if (error.logs) {
        console.error("Transaction logs:", error.logs);
      }
      setUiMessage(`NFT minting failed: ${error.message}\n\nCheck console for detailed logs.`);
    } finally {
      setIsLoading(false);
    }
  };

  const checkNFTBalance = async () => {
    if (!wallet) {
      setUiMessage("Please connect your wallet first!");
      return;
    }
    setUiMessage("");
    try {
      const nftMintAddress = new PublicKey(NFT_MINT);
      const myNFTAccount = await getAssociatedTokenAddress(
        nftMintAddress,
        wallet.publicKey,
        false,
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID
      );
      
      console.log("Your NFT account address:", myNFTAccount.toString());
      
      try {
        const nftAccountInfo = await connection.getTokenAccountBalance(myNFTAccount);
        console.log("Your NFT balance:", nftAccountInfo.value.uiAmount);
        setUiMessage(`Your NFT balance: ${nftAccountInfo.value.uiAmount}\nNFT account: ${myNFTAccount.toString()}`);
      } catch (error) {
        if (error.message.includes("could not find account")) {
          setUiMessage(`You don't have an NFT account yet. NFT mint: ${NFT_MINT}`);
        } else {
          setUiMessage(`Error checking NFT balance: ${error.message}`);
        }
      }
    } catch (error) {
      console.error("Error checking NFT balance:", error);
      setUiMessage(`Error checking NFT balance: ${error.message}`);
    }
  };

  const checkCustomTokenAccount = async () => {
    const tokenAccountAddress = prompt("Enter the token account address to check:");
    if (!tokenAccountAddress) return;
    
    if (!wallet) {
      setUiMessage("Please connect your wallet first!");
      return;
    }
    setUiMessage("");
    try {
      const tokenAccount = new PublicKey(tokenAccountAddress);
      console.log("Checking token account:", tokenAccount.toString());
      
      try {
        const tokenAccountInfo = await connection.getTokenAccountBalance(tokenAccount);
        console.log("Token balance:", tokenAccountInfo.value.uiAmount);
        setUiMessage(`Token balance: ${tokenAccountInfo.value.uiAmount}\nToken account: ${tokenAccount.toString()}`);
      } catch (error) {
        if (error.message.includes("could not find account")) {
          setUiMessage(`Token account not found: ${tokenAccount.toString()}`);
        } else {
          setUiMessage(`Error checking token balance: ${error.message}`);
        }
      }
    } catch (error) {
      console.error("Invalid token account address:", error);
      setUiMessage("Please enter a valid token account address");
    }
  };

  const handleShareTwitter = () => {
    const tweetText = encodeURIComponent("Join the SNV2 Revolution – Limited Presale Live Now! Buy now: mysin.io");
    window.open(`https://twitter.com/intent/tweet?text=${tweetText}`, "_blank");
  };

  const close = () => navigate("/");

  // --- Derived Values ---
  const costSol = isNaN(parseInt(buyAmount))
    ? 0
    : (parseInt(buyAmount) * tokenPriceLamports) / lamportsPerSol;

  const costLabel = paymentMethod === "SOL"
    ? `${costSol} SOL`
    : `${costSol} USDT`;

  const presalePhases = [
    { phase: "Early Bird 1", price: "0.10 SOL", tokensPerPackage: "188K SNV2", total: "200M SNV2" },
    { phase: "Early Bird 2", price: "0.20 SOL", tokensPerPackage: "188K SNV2", total: "300M SNV2" },
    { phase: "Public Sale 1", price: "0.30 SOL", tokensPerPackage: "108K SNV2", total: "500M SNV2" },
    { phase: "Public Sale 2", price: "0.44 SOL", tokensPerPackage: "108K SNV2", total: "700M SNV2" },
  ];

  // --- JSX ---
  return (
    <div className="presale-page">
      <section className="hero-section">
      <span className="close-popup" onClick={close} style={{paddingTop: '10px', paddingRight: '10px'}}>
        <span role="img" aria-label="close icon">❌</span>
      </span>
        <h1>Join the SNV2 Revolution – Limited Presale Live Now!</h1>
        <p>Buy SNV2 tokens now and be part of the future of good deeds & crypto rewards.</p>
        {!walletConnected ? (
          <button onClick={handleConnectWallet} className="btn" disabled={isLoading}>
            {isLoading ? "Connecting..." : "Connect Phantom Wallet"}
          </button>
        ) : (
          <>
            <div className="wallet-info">
              <p>Connected: {walletAddress}</p>
              <button onClick={handleDisconnectWallet} className="btn small">
                Disconnect
              </button>
            </div>
            <div>
              <p>Wallet Connected: {walletAddress}</p>
              <p className="initialization-status">{initializationStatus}</p>
              {/* NEW: Display UI messages */}
              {uiMessage && <p className="ui-message" style={{ color: uiMessage.toLowerCase().includes("error") || uiMessage.toLowerCase().includes("failed") ? 'red' : 'green', whiteSpace: 'pre-line' }}>{uiMessage}</p>}
              {/* NEW: show user balance and presale progress */}
              <br />
              <p>Your SNV2 Balance: {userUiBalance}</p>
              <p>Your SNV2 Balance: {snv2Balance}</p>
              <p>
                Presale Progress: {tokensSold} / {totalTokens} SNV2 (
                {((tokensSold / totalTokens) * 100).toFixed(4)}%)
              </p>
              <progress value={tokensSold} max={totalTokens} style={{ width: "100%" }} />
            </div>

            {/* Always-visible presale controls */}
            {!isInitialized && (
              <button
                onClick={initializePresale}
                className="btn"
                disabled={isLoading || !walletConnected}
              >
                {isLoading ? "Initializing..." : "Initialize Presale"}
              </button>
            )}

            {isInitialized && (
              <button
                onClick={closePresaleAccount}
                className="btn"
                style={{ width: "100%" }}
                disabled={!walletConnected}
              >
                Close Presale Account
              </button>
            )}

            {/* admin-only buttons */}
            {isAdmin && isInitialized && (
              <div className="admin-controls">
                {/* Admin controls here */}
                <button onClick={handleInitiateAdminTransfer} className="btn" disabled={isLoading}>
                  {isLoading ? "Processing..." : (showAdminTransferInput ? "Cancel Funding" : "Fund Presale with Tokens")}
                </button>
                {adminVerified && isInitialized && showAdminTransferInput && (
                  <div style={{ margin: "1rem 0", padding: "1rem", border: "1px solid #ccc", borderRadius: "4px" }}>
                    <label htmlFor="adminTransferAmount" style={{ display: "block", marginBottom: "0.5rem" }}>
                      Amount of SNV2 to transfer from your (admin) wallet to presale:
                    </label>
                    <input
                      type="number"
                      id="adminTransferAmount"
                      value={adminTransferAmount}
                      onChange={(e) => setAdminTransferAmount(e.target.value)}
                      placeholder="e.g., 1000000"
                      disabled={isLoading}
                      style={{ marginRight: "0.5rem", padding: "0.5rem", width: "150px" }}
                    />
                    <button
                      onClick={transferTokensToPresale}
                      className="btn"
                      disabled={isLoading || !adminTransferAmount || parseFloat(adminTransferAmount) <= 0}
                    >
                      {isLoading ? "Transferring..." : "Confirm Transfer to Presale"}
                    </button>
                  </div>
                )}
                <button onClick={handleMintNFT} className="btn" disabled={!walletConnected || isLoading}>
                  {isLoading ? "Minting..." : "Mint NFT to Wallet"}
                </button>
                <button onClick={checkCustomTokenAccount} className="btn" disabled={!walletConnected}>
                  Check Any Token Account
                </button>
                <button onClick={checkNFTBalance} className="btn" disabled={!walletConnected}>
                  Check NFT Balance
                </button>
                <button onClick={handleSmartContractAction} className="btn" disabled={!walletConnected || isLoading}>
                  {isLoading ? "Processing..." : "Test Smart Contract Action"}
                </button>
              </div>
            )}
            <br></br>
            {/* always-visible buyer UI - MOVED UP */}
            {/* ——— NEW: Payment Method Selector ——— */}
            <div className="payment-method-selector">
              <label htmlFor="paymentMethod"><b>Payment Method:</b></label>
              <select
                id="paymentMethod"
                value={paymentMethod}
                style={{ borderBlockColor: '#ffeb3b', backgroundColor: 'transparent', color: '#ffeb3b' }}
                onChange={e => setPaymentMethod(e.target.value)}
              >
                <option value="SOL"><b>SOL</b></option>
                <option value="USDT"><b>USDT</b></option>
              </select>
            </div>
            {/* Buy SNV2 input field styled like Withdraw */}
            <div className="withdraw-section">
              <div className="withdraw-input-container">
                <label htmlFor="buyAmount">
                  Enter amount of SNV2 to buy:
                </label>
                <input
                  type="number"
                  id="buyAmount"
                  placeholder="e.g. 1 SOL = 1000 SNV2"
                  value={buyAmount}
                  onChange={(e) => setBuyAmount(e.target.value)}
                  min="1"
                  style={{ borderBlockColor: '#ffeb3b' }}
                />
              </div>
              <p>Estimated Cost: {costLabel}</p>
            </div>
            <button
              onClick={
                paymentMethod === "SOL"
                  ? handleBuyTokens
                  : handleBuyWithUsdt
              }
              className="btn"
              style={{ width: "100%", borderBlockColor: '#ffeb3b', color: '#ffeb3b' }}
              disabled={!isInitialized || isLoading || !buyAmount || parseFloat(buyAmount) <= 0}
            >
              {isLoading
                ? "Processing..."
                : paymentMethod === "SOL"
                  ? "Buy SNV2 with SOL"
                  : "Buy SNV2 with USDT"}
            </button>
            <br />
            <br />

            {/* Withdraw section - redesigned to be centered with more width */}
            {isInitialized && (
            <div className="withdraw-section">
              <h3>Withdraw Your SNV2</h3>
              <div className="withdraw-input-container">
                <label>
                  Amount:
                </label>
                <input
                  type="number"
                  step="any"
                  placeholder="e.g. 12.5"
                  value={withdrawInput}
                  onChange={e => setWithdrawInput(e.target.value)}
                  disabled={isLoading || !isInitialized}
                  style={{ width: '50%', borderBlockColor: '#ffeb3b' }}
                />
              </div>
              <p>
                <span>{userUiBalance}</span> SNV2 available for withdrawal
              </p>
              <button
                onClick={handleWithdrawTokens}
                disabled={!wallet || !isInitialized || isLoading || !withdrawInput || parseFloat(withdrawInput) <= 0 || parseFloat(withdrawInput) > userUiBalance}
                className="btn"
                style={{ width: "100%", borderBlockColor: '#ffeb3b', color: '#ffeb3b' }}
              >
                {isLoading ? "Processing..." : "Withdraw SNV2"}
              </button>
              <br />
              <br />
              {/* Move Share on Twitter button here, centered and 100% width */}
              <button onClick={handleShareTwitter} className="btn">
                Share on Twitter
              </button>
            </div>
            )}
            
          </>
        )}
      </section>
      <section className="presale-phases-section">
        <h2>Presale Phases & Structure</h2>
        <table className="phases-table">
          <thead>
            <tr>
              <th>Phase</th>
              <th>Price</th>
              <th>SNV2 per Package</th>
              <th>Total SNV2</th>
            </tr>
          </thead>
          <tbody>
            {presalePhases.map((phase, index) => (
              <tr key={index}>
                <td>{phase.phase}</td>
                <td>{phase.price}</td>
                <td>{phase.tokensPerPackage}</td>
                <td>{phase.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="investor-program-section">
        <h2>Investor Program</h2>
        <ul>
          <li>Investment Option 1: 1 SOL for 1M SNV2 – 10 Packages Available</li>
          <li>Investment Option 2: 5 SOL for 10M SNV2 – 5 Packages Available</li>
          <li>Vesting: 50% released at presale end, 25% after 1 month, 25% after 2 months.</li>
        </ul>
      </section>
      <section className="how-to-buy-section">
        <h2>How to Buy SNV2</h2>
        <ol>
          <li>Connect Phantom Wallet { !walletConnected && "(Click the button above)" }</li>
          <li>Enter the desired token quantity (e.g. 4000 for 4 SOL)</li>
          <li>Approve the transaction</li>
          <li>Receive SNV2 after presale ends</li>
        </ol>
      </section>
      <section className="security-section">
        <h2>Security & Anti-Fraud Measures</h2>
        <ul>
          <li><span role="img" aria-label="check mark">✅</span> Limit of 1 purchase per IP and per wallet.</li>
          <li><span role="img" aria-label="check mark">✅</span> Blacklist system for fraudulent activities.</li>
          <li><span role="img" aria-label="check mark">✅</span> LP Lock: Liquidity locked for 1 year after presale completion.</li>
          <li><span role="img" aria-label="check mark">✅</span> DDoS Protection: Rate limiting and IP blocking for excessive requests.</li>
          <li><span role="img" aria-label="check mark">✅</span> Wallet Purchase Limit enforced.</li>
          <li><span role="img" aria-label="check mark">✅</span> Anti-Fraud Logging System in place.</li>
          <li><span role="img" aria-label="check mark">✅</span> Buyback Fund: 5-10% of presale funds allocated to stabilize price.</li>
          <li><span role="img" aria-label="check mark">✅</span> Smart Contract Distribution for Public Sale; manual for Early Bird phases.</li>
        </ul>
      </section>
      <section className="referral-section">
        <h2>Social Media & Referral Program</h2>
        <ul>
          <li><span role="img" aria-label="check mark">✅</span> Live counter shows the percentage of SNV2 sold.</li>
          <li><span role="img" aria-label="check mark">✅</span> Early buyers gain Whitelist Access through our Referral System.</li>
          <li>
            <span role="img" aria-label="check mark">✅</span> Social Sharing Rewards:
            <ul>
              <li>1 Share on Twitter = 50 SNV2</li>
              <li>5 Shares = 250 SNV2</li>
              <li>Top 8 Investors Receive Exclusive NFT or Future Coin Rewards</li>
            </ul>
          </li>
        </ul>
        <button onClick={handleShareTwitter} className="btn">Share on Twitter</button>
      </section>
      <section className="roadmap-section">
        <h2>Roadmap & Future Developments</h2>
        <p>Stay tuned for a future secondary token designed for a separate survival metaverse game, which will be linked to SNV2 for NFT purchases and premium benefits.</p>
      </section>
      <footer className="presale-footer">
        <p><span role="img" aria-label="warning">⚠️</span> Always verify the official contract address before making any transaction. Crypto investments are high-risk.</p>
      </footer>
    </div>
  );
};

export default Presale;
