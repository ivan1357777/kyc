// src/SolanaContext.js
import React, { createContext, useContext, useState } from "react";
import { getPresaleProgram } from "./utils/solana";

const SolanaContext = createContext();

export const SolanaProvider = ({ children }) => {
  const [wallet, setWallet] = useState(null);
  const [program, setProgram] = useState(null);

  // Connect to the Phantom wallet
  const connectWallet = async () => {
    if (window.solana && window.solana.isPhantom) {
      try {
        const response = await window.solana.connect({ onlyIfTrusted: false });
        setWallet(window.solana);
        const programInstance = getPresaleProgram(window.solana);
        setProgram(programInstance);
        console.log("Wallet connected:", response.publicKey.toString());
      } catch (error) {
        console.error("Error connecting to Phantom Wallet:", error);
      }
    } else {
      alert("Phantom wallet not found. Please install the Phantom wallet extension.");
    }
  };

  return (
    <SolanaContext.Provider value={{ wallet, program, connectWallet }}>
      {children}
    </SolanaContext.Provider>
  );
};

export const useSolana = () => useContext(SolanaContext);
