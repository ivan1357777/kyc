// HelpPage.jsx
import React from 'react';
import './help.css';
import { Link } from 'react-router-dom';
// eslint-disable-next-line
import SafeImg from '../../utils/SafeImg';

const HelpPage = () => {
  const goBack = () => window.history.back();
  return (
    <div className="help-page">
      <div className="help-container">
        <button className="close-popup" onClick={goBack} aria-label="Close Help" style={{paddingTop: '10px', paddingRight: '10px'}}>
          ❌
        </button>
        <h1>SNV2 Token Policy</h1>
        <div className="effective-date">Effective Date: [To be confirmed before launch]</div>

        <div className="policy-section">
          <h2>1. Token Overview</h2>
          <ul>
            <li><strong>Token Name:</strong> SNV2</li>
            <li><strong>Blockchain:</strong> Solana (SPL standard)</li>
            <li><strong>Total Supply:</strong> 808,000,000,000 SNV2</li>
            <li><strong>Token Type:</strong> Utility token for platform access, rewards, governance, and ecosystem integration.</li>
          </ul>
        </div>
<br />
        <div className="policy-section">
          <h2>2. Utility and Function</h2>
          <ul>
            <li>Reward users for verified good deeds and community confessions ("Confess & Earn").</li>
            <li>Unlock features, levels, and gamified elements of the platform.</li>
            <li>Purchase NFTs, badges, and game items in the integrated marketplace.</li>
            <li>Access metaverse-based environments and features.</li>
            <li>Participate in donation mechanisms via verified NGOs.</li>
          </ul>
          <p>Future utility may include:</p>
          <ul>
            <li>Voting rights on platform decisions (e.g., mission themes, NGO selection, feature suggestions).</li>
            <li>Staking to unlock exclusive perks or rewards.</li>
          </ul>
        </div>
<br />
        <div className="policy-section">
          <h2>3. Distribution and Rewards</h2>
          <ul>
            <li>Tokens are pre-minted and distributed based on a fixed allocation:</li>
            <ul>
              <li>Game Development (gamereward): 2.7B SNV2</li>
              <li>Team: 500M SNV2</li>
              <li>Platform Rewards: 2B SNV2</li>
              <li>Presale: tiered packages via smart contract</li>
              <li>Locked Supply: gradual unlocking tied to roadmap milestones</li>
            </ul>
            <li>Reward Distribution:</li>
            <ul>
              <li>Users earn SNV2 by completing daily missions and verified tasks.</li>
              <li>XP system increases user level and reward potential.</li>
              <li>Referral rewards: 10 SNV2 per verified referral.</li>
              <li>All token rewards are manually verified by moderators or AI-assisted systems.</li>
            </ul>
          </ul>
        </div>
<br />
        <div className="policy-section">
          <h2>4. Burn Mechanism and Fees</h2>
          <ul>
            <li>Every on-chain SNV2 transaction incurs a 1.8% fee (deflationary mechanism).</li>
            <li>Withdrawal Fee:</li>
            <ul>
              <li>5% for amounts under 10,000 SNV2</li>
              <li>2% for amounts over 100,000 SNV2</li>
              <li>0.8% for amounts over 1,000,000 SNV2</li>
            </ul>
          </ul>
        </div>
<br />
        <div className="policy-section">
          <h2>5. Presale Terms</h2>
          <ul>
            <li>Presale access is offered through predefined packages (e.g., 0.1 SOL = 188,000 SNV2).</li>
            <li>Payments accepted: SOL, USDT, other SPL-compatible tokens.</li>
            <li>Smart contract handles token allocation and vesting:</li>
            <ul>
              <li>50% unlocked at presale end</li>
              <li>25% after 1 month</li>
              <li>25% after 2 months</li>
            </ul>
            <li>Funds raised will be used for:</li>
            <ul>
              <li>Platform development</li>
              <li>Pool DEX</li>
              <li>NGO collaboration & donation transparency (Future)</li>
            </ul>
          </ul>
        </div>
<br />
        <div className="policy-section">
          <h2>6. Governance Rights</h2>
          <ul>
            <li>SNV2 holders will have non-equity-based voting rights in the future.</li>
            <li>Voting will be limited to community-impact decisions, such as:</li>
            <ul>
              <li>Selecting NGOs for funding</li>
              <li>Suggesting platform upgrades</li>
              <li>Participating in “Hard Weekly Missions”</li>
            </ul>
            <li>Voting eligibility may require holding or staking a minimum balance.</li>
          </ul>
        </div>
<br />
        <div className="policy-section">
          <h2>7. Risks and Limitations</h2>
          <ul>
            <li>SNV2 is not a security and does not represent equity or ownership.</li>
            <li>Holding SNV2 does not entitle users to dividends or guaranteed profits.</li>
            <li>All investments and rewards involve risk due to market volatility and external factors.</li>
            <li>mysin.io is not responsible for token use outside the official platform.</li>
          </ul>
        </div>
<br />
        <div className="policy-section">
          <h2>8. Legal & Compliance</h2>
          <ul>
            <li>SNV2 smart contracts will be audited prior to mainnet deployment.</li>
            <li>Token operations comply with applicable laws within the EU and GDPR standards.</li>
            <li>Users are solely responsible for understanding local regulations regarding token holding and reporting.</li>
          </ul>
        </div>
<br />
        <div className="policy-section">
          <h2>9. Amendments</h2>
          <p>
            mysin.io reserves the right to update this policy to reflect technical, legal, or functional changes. Major changes will be communicated via platform notices and email notifications.
          </p>
        </div>
<br /> 
        <div className="policy-section">
          <h2>10. Further Information</h2>
          <ul>
            <li>For full tokenomics and future roadmap, please refer to our upcoming whitepaper.</li>
            <li>Contact: <a href="mailto:support@mysin.io">support@mysin.io</a></li>
            <li>Website: <a href="https://mysin.io" target="_blank" rel="noopener noreferrer">https://mysin.io</a></li>
          </ul>
          <br />
        </div>
        <Link to="/legal/token-policy" className='btn' style={{textAlign: 'center'}}>Token Policy</Link>
      </div>
    </div>
  );
};

export default HelpPage;
