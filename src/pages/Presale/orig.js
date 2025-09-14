import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./presale.css";
import * as anchor from "@project-serum/anchor";
import { getPresaleProgram, getProvider } from "../../utils/solana.js"; // Removed unused 'connection'
import { TOKEN_PROGRAM_ID } from "@solana/spl-token";
// eslint-disable-next-line no-unused-vars
import { PublicKey } from "@solana/web3.js";

const Presale = () => {
  const [timeLeft, setTimeLeft] = useState({});
  const [tokensSold, setTokensSold] = useState(350000);
  const totalTokens = 1700000000;
  const presaleEnd = new Date("2024-12-31T23:59:59").getTime();

  // State for wallet connection and wallet object
  const [walletConnected, setWalletConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState("");
  const [wallet, setWallet] = useState(null);

  const navigate = useNavigate();

  // Check for Phantom wallet on load (client side)
  useEffect(() => {
    if (typeof window !== "undefined" && window.solana && window.solana.isPhantom) {
      console.log("Phantom wallet detected:", window.solana);
    } else {
      console.log("Phantom wallet not detected.");
    }
  }, []);

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date().getTime();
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

  // Function to handle wallet connection
  const handleConnectWallet = async () => {
    console.log("Attempting to connect to Phantom Wallet...");
    if (typeof window !== "undefined" && window.solana && window.solana.isPhantom) {
      try {
        const response = await window.solana.connect({ onlyIfTrusted: false });
        setWalletConnected(true);
        setWalletAddress(response.publicKey.toString());
        setWallet(window.solana);
        console.log("Connected with public key:", response.publicKey.toString());
      } catch (error) {
        console.error("User rejected connection or an error occurred:", error);
      }
    } else {
      alert("Phantom wallet not found. Please install the Phantom wallet extension.");
    }
  };

  // Function to handle on-chain token purchase
  const handleBuyTokens = async () => {
    if (!wallet) {
      alert("Please connect your wallet first!");
      return;
    }

    try {
      console.log("Initiating on-chain token purchase...");
      // Example: Buy 10,000 tokens (adjust amount as needed)
      const amount = new anchor.BN(10000);
      console.log("Token amount to buy:", amount.toString());

      // Create an Anchor provider using the connected wallet
      const provider = getProvider(wallet);
      anchor.setProvider(provider);
      console.log("Provider set with wallet:", wallet.publicKey.toString());

      // Get the presale program instance
      const presaleProgram = getPresaleProgram(wallet);
      console.log("Presale program instance acquired.");

      // Compute the PDA for the presale account using seed "presale"
      // eslint-disable-next-line no-unused-vars
      const [presaleAccount, presaleBump] = await anchor.web3.PublicKey.findProgramAddress(
        [Buffer.from("presale")],
        presaleProgram.programId
      );

      // Compute the PDA for the presale authority using seeds ["presale_authority", presaleAccount]
      // eslint-disable-next-line no-unused-vars
      const [presaleAuthority, presaleAuthorityBump] = await anchor.web3.PublicKey.findProgramAddress(
        [Buffer.from("presale_authority"), presaleAccount.toBuffer()],
        presaleProgram.programId
      );

      // Compute the PDA for the buyer state account using seeds ["buyer", presaleAccount, buyerWallet]
      // eslint-disable-next-line no-unused-vars
      const [buyerStateAccount, buyerStateBump] = await anchor.web3.PublicKey.findProgramAddress(
        [Buffer.from("buyer"), presaleAccount.toBuffer(), wallet.publicKey.toBuffer()],
        presaleProgram.programId
      );

      // For mintAddress and vaultAddress, replace placeholders with actual on-chain account addresses.
      const mintAddress = new PublicKey("GRxmgQysaqMAfeUMXYN2NaqDrG22PhfUPfkRXr7NfYNF"); // <-- Replace with a valid mint address
      const buyerTokenAccount = new PublicKey("YOUR_BUYER_TOKEN_ACCOUNT_ADDRESS"); // <-- Replace with a valid token account address
      const vaultAddress = new PublicKey("YOUR_VAULT_ADDRESS"); // <-- Replace with a valid vault address

      console.log("Sending transaction with accounts:", {
        presaleAccount: presaleAccount.toString(),
        mintAddress: mintAddress.toString(),
        buyerTokenAccount: buyerTokenAccount.toString(),
        presaleAuthority: presaleAuthority.toString(),
        vaultAddress: vaultAddress.toString(),
        buyerStateAccount: buyerStateAccount.toString(),
        buyer: wallet.publicKey.toString(),
      });

      // Call the on-chain buy_tokens instruction
      const tx = await presaleProgram.rpc.buyTokens(amount, {
        accounts: {
          presale: presaleAccount,
          buyer: wallet.publicKey,
          mint: mintAddress,
          buyerTokenAccount: buyerTokenAccount,
          presaleAuthority: presaleAuthority,
          vault: vaultAddress,
          buyerState: buyerStateAccount,
          tokenProgram: TOKEN_PROGRAM_ID, // Use TOKEN_PROGRAM_ID from @solana/spl-token
          systemProgram: anchor.web3.SystemProgram.programId,
        },
      });
      console.log("Transaction successful. TX ID:", tx);
      alert("Transaction successful!\nTX ID: " + tx);
      setTokensSold((prev) => prev + 10000);
    } catch (error) {
      console.error("Transaction failed:", error);
      alert("Transaction failed. Check the console for details.");
    }
  };

  // Function to handle Twitter sharing
  const handleShareTwitter = () => {
    const tweetText = encodeURIComponent(
      "Join the SNV2 Revolution – Limited Presale Live Now! Buy now: mysin.io"
    );
    window.open(`https://twitter.com/intent/tweet?text=${tweetText}`, "_blank");
  };

  const close = () => navigate("/");

  // Data for Presale Phases & Structure
  const presalePhases = [
    { phase: "Early Bird 1", price: "0.10 SOL", tokensPerPackage: "188K SNV2", total: "200M SNV2" },
    { phase: "Early Bird 2", price: "0.20 SOL", tokensPerPackage: "188K SNV2", total: "300M SNV2" },
    { phase: "Public Sale 1", price: "0.30 SOL", tokensPerPackage: "108K SNV2", total: "500M SNV2" },
    { phase: "Public Sale 2", price: "0.44 SOL", tokensPerPackage: "108K SNV2", total: "700M SNV2" },
  ];

  return (
    <div className="presale-page">
      <span className="close-btn-presale" onClick={close}>
        <span role="img" aria-label="close icon">❌</span>
      </span>
      <section className="hero-section">
        <h1>Join the SNV2 Revolution – Limited Presale Live Now!</h1>
        <p>
          Buy SNV2 tokens now and be part of the future of good deeds & crypto rewards.
        </p>
        {/* Wallet connection */}
        {!walletConnected && (
          <button onClick={handleConnectWallet} className="btn">
            Connect Phantom Wallet
          </button>
        )}
        {walletConnected && (
          <div>
            <p>Wallet Connected: {walletAddress}</p>
          </div>
        )}
        <div className="countdown">
          <h2>Presale Ends In:</h2>
          <p>
            {timeLeft.days || 0}d {timeLeft.hours || 0}h {timeLeft.minutes || 0}m {timeLeft.seconds || 0}s
          </p>
        </div>
        <div className="progress-container">
          <label>
            Presale Progress: {tokensSold} / {totalTokens} Tokens Sold
          </label>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${(tokensSold / totalTokens) * 100}%` }}
            ></div>
          </div>
        </div>
        <button onClick={handleBuyTokens} className="btn">
          Buy SNV2 Now
        </button>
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
          <li>Choose your desired amount</li>
          <li>Approve the transaction</li>
          <li>Receive SNV2 after presale ends</li>
        </ol>
      </section>

      <section className="security-section">
        <h2>Security & Anti-Fraud Measures</h2>
        <ul>
          <li>
            <span role="img" aria-label="check mark">✅</span> Limit of 1 purchase per IP and per wallet.
          </li>
          <li>
            <span role="img" aria-label="check mark">✅</span> Blacklist system for fraudulent activities.
          </li>
          <li>
            <span role="img" aria-label="check mark">✅</span> LP Lock: Liquidity locked for 1 year after presale completion.
          </li>
          <li>
            <span role="img" aria-label="check mark">✅</span> DDoS Protection: Rate limiting and IP blocking for excessive requests.
          </li>
          <li>
            <span role="img" aria-label="check mark">✅</span> Wallet Purchase Limit enforced.
          </li>
          <li>
            <span role="img" aria-label="check mark">✅</span> Anti-Fraud Logging System in place.
          </li>
          <li>
            <span role="img" aria-label="check mark">✅</span> Admin Panel Security with multi-factor authentication.
          </li>
          <li>
            <span role="img" aria-label="check mark">✅</span> Buyback Fund: 5-10% of presale funds allocated to stabilize price.
          </li>
          <li>
            <span role="img" aria-label="check mark">✅</span> Smart Contract Distribution for Public Sale; manual for Early Bird phases.
          </li>
        </ul>
      </section>

      <section className="referral-section">
        <h2>Social Media & Referral Program</h2>
        <ul>
          <li>
            <span role="img" aria-label="check mark">✅</span> Live counter shows the percentage of SNV2 sold.
          </li>
          <li>
            <span role="img" aria-label="check mark">✅</span> Early buyers gain Whitelist Access through our Referral System.
          </li>
          <li>
            <span role="img" aria-label="check mark">✅</span> Social Sharing Rewards:
            <ul>
              <li>1 Share on Twitter = 50 SNV2</li>
              <li>5 Shares = 250 SNV2</li>
              <li>Top 8 Investors Receive Exclusive NFT or Future Coin Rewards</li>
            </ul>
          </li>
        </ul>
        <button onClick={handleShareTwitter} className="share-button btn">
          Share on Twitter
        </button>
      </section>

      <section className="roadmap-section">
        <h2>Roadmap & Future Developments</h2>
        <p>
          Stay tuned for a future secondary token designed for a separate survival metaverse game, which will be linked to SNV2 for NFT purchases and premium benefits.
        </p>
      </section>

      <footer className="presale-footer">
        <p>
          <span role="img" aria-label="warning">⚠️</span> Always verify the official contract address before making any transaction. Crypto investments are high-risk.
        </p>
      </footer>
    </div>
  );
};

export default Presale;
