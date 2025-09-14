import React from 'react';
import './wpaper.css';
// eslint-disable-next-line
import SafeImg from '../../utils/SafeImg';

const Wpaper = () => {
  const goBack = () => window.history.back();
  return (
    <div className="wpaper-page">
      <div className="wpaper-container">
      <button className="close-popup" onClick={goBack} aria-label="Close Help" style={{paddingTop: '10px', paddingRight: '10px'}}>
          ❌
        </button>
        <h1 style={{fontSize: '50px'}}>Whitepaper</h1>

        <section>
          <h2>1. Abstract</h2>
          <p>
            MYSIN is a blockchain-based platform designed to reward real-world good deeds through a decentralized, transparent mission system. Users complete daily socially impactful challenges, upload proof, and earn <strong>$SNV2</strong>, the native Solana-based utility token of the ecosystem. Moderators validate submissions, and AI-based systems (such as Google Vision API) will be integrated for scalable automation in the near future.
          </p>
          <p>
            The platform combines gamification, social value creation, and cryptocurrency rewards to build a global community focused on real change. A fixed 1.8% burn fee is applied on all transactions, ensuring deflationary tokenomics. In the future, the ecosystem will expand with a metaverse-based game powered by unique NFTs and exclusive access benefits for <strong>$SNV2</strong> holders. A future nonprofit structure will manage community-directed donations, selected through transparent voting mechanisms.
          </p>
        </section>

        <section>
          <h2>2. Problem Statement</h2>
          <p>
            Good deeds often go unnoticed or unrewarded in a system that rarely incentivizes ethical behavior. On the other hand, NGOs frequently face issues of trust, transparency, and difficulty in engaging younger, digitally native audiences. Meanwhile, Web3 has proven its ability to coordinate decentralized action—but it lacks real-world grounding.
          </p>
          <p>
            MYSIN aims to solve these gaps by creating a verifiable reward system for daily social missions, integrating blockchain transparency with real human impact. By combining decentralized governance, mission validation, and crypto incentives, MYSIN becomes a bridge between real-world altruism and the future of Web3.
          </p>
        </section>

        <section>
          <h2>3. The Solution</h2>
          <p>
            MYSIN introduces a unique ecosystem powered by <strong>$SNV2</strong> and built on the Solana blockchain. Users complete daily quests ("Good Deeds"), such as feeding stray animals or recycling. These tasks are verified through image/video uploads, with validation performed by moderators initially and later supported by AI systems (Google Vision API).
          </p>
          <p>
            Each user has a level and XP system that tracks their contributions. Higher levels unlock exclusive quests, badges, and governance rights. Top contributors receive limited edition NFTs, used for identity, collection, and access to a future metaverse game. The entire system is secured against fraud with 1-IP, 1-device rules, VPN detection, and AI-powered verification.
          </p>
        </section>

        <section>
          <h2>4. Platform Features</h2>
          <ul>
            <li><strong>Daily Quests:</strong> Users receive one mission per day based on level. Missions range from simple (e.g., "Pick up 3 bottles") to complex (e.g., "Organize a community cleanup").</li>
            <li><strong>Proof & Moderation:</strong> Users upload visual proof. Verified manually at launch, with hybrid AI/manual verification to follow.</li>
            <li><strong>Rewards:</strong> Verified missions reward <strong>$SNV2</strong>, XP, badges, and sometimes unique NFTs.</li>
            <li><strong>NFT Badges:</strong> Achievements are tokenized into NFTs that can be displayed or traded.</li>
            <li><strong>Referral System:</strong> To be finalized, but referral bonuses in <strong>$SNV2</strong> are being considered.</li>
            <li><strong>User Dashboard:</strong> Tracks wallet balance, missions, XP, badges, and rankings.</li>
            <li><strong>Confess & Earn:</strong> Users can anonymously share stories/confessions and earn based on community voting.</li>
            <li><strong>Governance:</strong> Higher-level users with <strong>$SNV2</strong> can vote on weekly hard missions, donation destinations, and potentially platform upgrades.</li>
          </ul>
        </section>

        <section>
          <h2>5. Tokenomics (<em>$SNV2</em>)</h2>
          <ul>
            <li><strong>Total Supply:</strong> 808,000,000,000 <strong>$SNV2</strong></li>
            <li><strong>Burn Mechanism:</strong> 1.8% total fee on all transfers
              <ul>
                <li>1% permanently burned</li>
                <li>0.8% allocated to platform development</li>
              </ul>
            </li>
            <li><strong>Presale:</strong> Launching 1-2 months after the metaverse game goes live
              <ul>
                <li>Accepted currencies: SOL, USDT</li>
                <li>Distribution handled via smart contract</li>
                <li>Funds used for development & real-world impact</li>
              </ul>
            </li>
            <li><strong>Token Allocation:</strong>
              <ul>
                <li>Game 1: 900M</li>
                <li>Game 2: 900M</li>
                <li>Game 3: 900M</li>
                <li>Platform & Rewards: 2B</li>
                <li>Team: 500M</li>
                <li>Locked Supply: Gradual monthly unlock (ex: 10% Year 1, rest tied to milestones)</li>
              </ul>
            </li>
            <li><strong>Withdrawal Fee:</strong>
              <ul>
                <li>5% (for &lt;10,000 <strong>$SNV2</strong>)</li>
                <li>2% (for &gt;100,000 <strong>$SNV2</strong>)</li>
                <li>0.8% (for &gt;1,000,000 <strong>$SNV2</strong>)</li>
              </ul>
            </li>
          </ul>
        </section>

        <section>
          <h2>6. Roadmap</h2>
          <ul>
            <li><strong>May - July 2025</strong>
              <ul>
                <li>Beta Launch (100 users)</li>
                <li>Profile Page, Quests, Wallet Integration</li>
                <li>Presale campaign planning</li>
              </ul>
            </li>
            <li><strong>August - October 2025</strong>
              <ul>
                <li>Full Website Launch</li>
                <li>NFT Marketplace Online</li>
                <li>Referral System Live</li>
              </ul>
            </li>
            <li><strong>November - December 2025</strong>
              <ul>
                <li>Metaverse Game Launch</li>
                <li>NFT Utility for Game Access</li>
                <li>AI Verification Phase 1</li>
              </ul>
            </li>
            <li><strong>January - March 2026</strong>
              <ul>
                <li>Launch of Staking Platform</li>
                <li>Governance Voting Enabled</li>
                <li>Listing on Raydium DEX</li>
              </ul>
            </li>
          </ul>
        </section>

        <section>
          <h2>7. Team, Vision & Governance</h2>
          <ul>
            <li><strong>Team:</strong> Currently 4 core members (undisclosed)</li>
            <li><strong>Vision:</strong> Empower real-world social action through blockchain; make kindness measurable and profitable.</li>
            <li><strong>Governance:</strong> Community will vote on:
              <ul>
                <li>NGO donation targets</li>
                <li>Weekly mission themes</li>
                <li>Ecosystem upgrades</li>
              </ul>
            </li>
          </ul>
        </section>

        <section>
          <h2>8. Legal & Disclaimer</h2>
          <ul>
            <li><strong>Smart Contract Audits:</strong> To be selected based on budget.</li>
            <li><strong>Legal Jurisdiction:</strong> Europa.</li>
            <li><strong>Disclaimer:</strong>
              <ul>
                <li>All investments carry risk.</li>
                <li><strong>SNV2</strong> price is not guaranteed.</li>
                <li>MYSIN does not promise returns.</li>
                <li>NFT value may fluctuate.</li>
                <li>This document is not financial advice.</li>
              </ul>
            </li>
          </ul>
        </section>

        <p>
          Website: <a href="https://mysin.io" target="_blank" rel="noopener noreferrer">https://mysin.io</a>
        </p>
      </div>
    </div>
  );
};

export default Wpaper;
