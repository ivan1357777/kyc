import './setupBuffer';
import React, { useState, useEffect, createContext } from 'react';
import { Routes, Route, useNavigate, Navigate, useLocation } from 'react-router-dom';
import './App.css';
import Home from './pages/Home';
import Lock from './pages/Lock';
import Presale from './pages/Presale';
import Game from './pages/Game';
import Profile from './pages/Profile';
import AboutUs from './pages/AboutUs';
import Stats from './pages/Stats';
import Help from './pages/Help';
import Whitepaper from './pages/Whitepaper';
import RoadMap from './pages/RoadMap';
import ConfessAndEarn from './pages/ConfessAndEarn';
import Good from './pages/Good';
import Login from './pages/Login';
import SignUp from './pages/SignUp';
import Skey from './pages/Skey';
import AdminPanel from './pages/AdminPanel';
import WheelOfFortune from './WheelOfFortune';
import HelpPage from './pages/HelpPage';

import SafeImg from './utils/SafeImg';

import GoodDeeds, { easyQuests, mediumQuests, hardQuests } from './pages/Good';

// Import all images from your src/Images folder including portrait
import home1 from "./Images/home1.png";
import home1Portrait from "./Images/home1-portrait.png";
import signIn from "./Images/sign-in.png";
import signInPortrait from "./Images/sign-in-portrait.png";
import presale from "./Images/presale.png";
import presalePortrait from "./Images/presale-portrait.png";
import game from "./Images/game.png";
import gamePortrait from "./Images/game-portrait.png";
import profile from "./Images/profile.png";
import profilePortrait from "./Images/profile-portrait.png";
import aboutUs from "./Images/about-us.png";
import aboutUsPortrait from "./Images/about-us-portrait.png";
import stats from "./Images/stats.png";
import statsPortrait from "./Images/stats-portrait.png";
import helpImg from "./Images/help.png";
import helpPortrait from "./Images/help-portrait.png";
import whitepaper from "./Images/whitepaper.png";
import whitepaperPortrait from "./Images/whitepaper-portrait.png";
import roadmap from "./Images/roadmap.png";
import roadmapPortrait from "./Images/roadmap-portrait.png";
import confeseAndEarn from "./Images/confese-and-earn.png";
import confeseAndEarnPortrait from "./Images/confese-and-earn-portrait.png";
import home2 from "./Images/home2.png";
import home2Portrait from "./Images/home2-portrait.png";
import loginImg from "./Images/login.png";
import loginPortrait from "./Images/login-portrait.png";
import logout from "./Images/logout.png";
import logoutPortrait from "./Images/logout-portrait.png";
import { GoogleOAuthProvider } from '@react-oauth/google';
import TwitterCallback from './pages/Login/TwitterCallback';

export const WalletContext = createContext(null);

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showWheel, setShowWheel] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [isPortrait, setIsPortrait] = useState(window.innerHeight > window.innerWidth);
  const [walletAddress, setWalletAddress] = useState(localStorage.getItem('walletAddress') || null);
  const [showPolicyPopup, setShowPolicyPopup] = useState(false);
  
  // Grab the exact keys your auth flow writes
  const userId = localStorage.getItem('userId');
  const token  = localStorage.getItem('jwtToken')
               || localStorage.getItem('token')
               || localStorage.getItem('expectedSecurityKey');

  // Single unified effect:
  useEffect(() => {
    // 1) Only proceed if we actually have both
    if (!userId || !token) return;

    // 2) If this user already agreed locally, bail out
    const policyKey = `policyAgreed_${userId}`;
    if (localStorage.getItem(policyKey) === 'true') return;

    // 3) Show the popup *immediately* for new users
    setShowPolicyPopup(true);

    // 4) In the background, check the server flag
    fetch(`/api/users/${userId}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.ok ? res.json() : Promise.reject(res))
      .then(data => {
        console.log('[Policy] server agreedToPolicy=', data.agreedToPolicy);
        if (data.agreedToPolicy) {
          // they’d already agreed—hide it and mark locally
          localStorage.setItem(policyKey, 'true');
          setShowPolicyPopup(false);
        }
      })
      .catch(err => {
        console.error('[Policy] background check failed', err);
        // silent: leave popup visible so they can still agree
      });
  }, [userId, token]);

  // when checkbox is clicked
  const handlePolicyAgree = async () => {
    const policyKey = `policyAgreed_${userId}`;
    try {
      await fetch(`/api/users/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ agreedToPolicy: true }),
      });
    } catch (e) {
      console.error('[Policy] failed to record agreement:', e);
    }
    // mark locally so it never reappears
    localStorage.setItem(policyKey, 'true');
    setShowPolicyPopup(false);
  };

  // Daily quest popup state
  const [dailyQuest, setDailyQuest] = useState(null);
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0 });
  const [showPopup, setShowPopup] = useState(true);

  // Romania time and quest logic
  const getRomaniaParts = () => {
    const dtf = new Intl.DateTimeFormat('en', {
      timeZone: 'Europe/Bucharest',
      year:   'numeric',
      month:  '2-digit',
      day:    '2-digit',
      hour:   '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    const parts = dtf.formatToParts(new Date()).filter(p => p.type !== 'literal');
    const obj = Object.fromEntries(parts.map(p => [p.type, p.value]));
    return {
      year:   +obj.year,
      month:  +obj.month,
      day:    +obj.day,
      hour:   +obj.hour,
      minute: +obj.minute,
      second: +obj.second
    };
  };

  const getRomaniaDate = () => {
    const { year, month, day } = getRomaniaParts();
    return `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
  };

  const calculateTimeLeft = () => {
    const { hour, minute, second } = getRomaniaParts();
    const secsElapsed = hour * 3600 + minute * 60 + second;
    const secsRemain = 24 * 3600 - secsElapsed;
    return {
      hours:   Math.floor(secsRemain / 3600),
      minutes: Math.floor((secsRemain % 3600) / 60),
      seconds: secsRemain % 60
    };
  };

  /**
   * Pick the same “random” quest for everyone on a given Romania date.
   */
  function pickQuestForRomaniaToday() {
    // 1) build pool by weekday
    const weekday = (() => {
      const { year, month, day, hour, minute, second } = getRomaniaParts();
      const utcTs = Date.UTC(year, month - 1, day, hour, minute, second);
      return new Date(utcTs).getUTCDay();
    })(); // 0 = Sun … 6 = Sat
    let pool;
    if (weekday === 3)           pool = mediumQuests;
    else if (weekday === 0 || weekday === 6) pool = hardQuests;
    else                         pool = easyQuests;

    // 2) compute days since UNIX epoch for Romania date
    const { year, month, day } = getRomaniaParts();
    const daysSinceEpoch = Math.floor(
      Date.UTC(year, month - 1, day) / 86400000
    );

    // 3) deterministic index
    const idx = daysSinceEpoch % pool.length;
    return pool[idx];
  }

  // On mount: always pick the same quest for “today” (Romania)
  useEffect(() => {
    const q = pickQuestForRomaniaToday();
    setDailyQuest(q);
    setTimeLeft(calculateTimeLeft());
    const iv = setInterval(() => setTimeLeft(calculateTimeLeft()), 1000);
    return () => clearInterval(iv);
  }, []);

  // Detect login status whenever the userId or token changes
  useEffect(() => {
    const userStatus = localStorage.getItem('isLoggedIn');
    const logged = userStatus === 'true';
    setIsLoggedIn(logged);
    if (logged) {
      setShowWheel(true);
    }
  }, [userId, token]);

  // Orientation change listener
  useEffect(() => {
    const handleResize = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (walletAddress) {
      localStorage.setItem('walletAddress', walletAddress);
    } else {
      localStorage.removeItem('walletAddress');
    }
  }, [walletAddress]);

  const handleNavigation = (path) => {
    if (!isLoggedIn && path !== '/login' && path !== '/signup') {
      navigate('/login');
    } else {
      navigate(path);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('policyAgreed');
    setIsLoggedIn(false);
    navigate('/login');
  };

  const handleLockToggle = () => {
    setIsLocked((prevState) => !prevState);
  };

  return (
    <GoogleOAuthProvider clientId={process.env.REACT_APP_GOOGLE_CLIENT_ID || 'your-client-id.apps.googleusercontent.com'}>
      <WalletContext.Provider value={{ walletAddress, setWalletAddress }}>
        <div className="App">
          {/* ── POPUP on the “home” route ── */}
          {location.pathname === '/' && showPopup && dailyQuest && isLoggedIn && (
            <div className="quest-popup-overlay">
              <div className="quest-popup">
                <button className="close-popup" onClick={() => setShowPopup(false)}>❌</button>
                <h2>Today's Quest</h2>
                <p>
                  <strong>{dailyQuest.category}</strong>: {dailyQuest.description}
                </p>
                <p>
                  Reward: {dailyQuest.reward.SNV2} SNV2 + {dailyQuest.reward.XP} XP
                </p>
                <p style={{ color: 'red' }}>
                  Resets in{' '}
                  {String(timeLeft.hours).padStart(2,'0')}:
                  {String(timeLeft.minutes).padStart(2,'0')}:
                  {String(timeLeft.seconds).padStart(2,'0')}
                </p>
                <button
                  className="btn"
                  onClick={() => {
                      setShowPopup(false);
                      handleNavigation('/good');
                  }}
                >
                  Go to Good Deed Page
                </button>
                <button
                  className="btn"
                  onClick={() => setShowPopup(false)}
                >
                  Close
                </button>
              </div>
            </div>
          )}
          {/* ── WHEEL OF FORTUNE POPUP ── */}
          {showWheel && isLoggedIn && (
            (location.pathname === '/home' || location.pathname === '/') && (
              <WheelOfFortune
                userId={localStorage.getItem('userId')}
                token={localStorage.getItem('expectedSecurityKey')}
              />
            )
          )}
          
          {/* ── SNV2 Token Policy POPUP ── */}
          {showPolicyPopup && (location.pathname === '/home' || location.pathname === '/') && (
            <div className="policy-popup-overlay">
              <div className="policy-popup">
                <h1>SNV2 Token Policy – mysin.io</h1>
                <div className="effective-date">
                  Effective Date: [To be confirmed before launch]
                </div>

                <div className="policy-content">
                  <p>
                    This Token Policy outlines the core principles, distribution rules,
                    usage rights, and legal disclaimers related to the SNV2 token, the
                    native utility token of the mysin.io platform. By engaging with SNV2,
                    users agree to the terms below.
                  </p>

                  <h2>1. Token Overview</h2>
                  <ul>
                    <li><strong>Token Name:</strong> SNV2</li>
                    <li><strong>Blockchain:</strong> Solana (SPL standard)</li>
                    <li><strong>Total Supply:</strong> 808,000,000,000 SNV2</li>
                    <li><strong>Token Type:</strong> Utility token for platform access, rewards, governance, and ecosystem integration.</li>
                  </ul>

                  <h2>2. Utility and Function</h2>
                  <p>SNV2 is used to:</p>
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

                  <h2>3. Distribution and Rewards</h2>
                  <p>Tokens are pre-minted and distributed based on a fixed allocation:</p>
                  <ul>
                    <li>Game Development (gamereward): 2.7B SNV2</li>
                    <li>Team: 500M SNV2</li>
                    <li>Platform Rewards: 2B SNV2</li>
                    <li>Presale: tiered packages via smart contract</li>
                    <li>Locked Supply: gradual unlocking tied to roadmap milestones</li>
                  </ul>
                  <p>Reward Distribution:</p>
                  <ul>
                    <li>Users earn SNV2 by completing daily missions and verified tasks</li>
                    <li>XP system increases user level and reward potential</li>
                    <li>Referral rewards: 10 SNV2 per verified referral</li>
                    <li>Token rewards are manually verified by moderators or AI-assisted systems.</li>
                  </ul>

                  <h2>4. Burn Mechanism and Fees</h2>
                  <ul>
                    <li>
                      Every on-chain SNV2 transaction incurs a 1.8% fee:
                      <ul>
                        <li>1.8% is burned permanently (deflationary mechanism)</li>
                      </ul>
                    </li>
                    <li>
                      Withdrawal Fee:
                      <ul>
                        <li>5% for amounts under 10,000 SNV2</li>
                        <li>2% for amounts over 100,000 SNV2</li>
                        <li>0.8% for amounts over 1,000,000 SNV2</li>
                      </ul>
                    </li>
                  </ul>

                  <h2>5. Presale Terms</h2>
                  <ul>
                    <li>Presale access is offered through predefined packages (e.g., 0.1 SOL = 188,000 SNV2)</li>
                    <li>Payments accepted: SOL, USDT, other SPL-compatible tokens</li>
                    <li>
                      Smart contract handles token allocation and vesting:
                      <ul>
                        <li>50% unlocked at presale end</li>
                        <li>25% after 1 month</li>
                        <li>25% after 2 months</li>
                      </ul>
                    </li>
                    <li>
                      Funds raised will be used for:
                      <ul>
                        <li>Platform development</li>
                        <li>Pool dex</li>
                        <li>NGO collaboration & donation transparency (Future)</li>
                      </ul>
                    </li>
                  </ul>

                  <h2>6. Governance Rights</h2>
                  <ul>
                    <li>SNV2 holders will have non-equity-based voting rights in the future.</li>
                    <li>Voting will be limited to community-impact decisions, such as selecting NGOs, suggesting upgrades, participating in "Hard Weekly Missions".</li>
                    <li>Voting eligibility may require holding or staking a minimum balance.</li>
                  </ul>

                  <h2>7. Risks and Limitations</h2>
                  <ul>
                    <li>SNV2 is not a security and does not represent equity or ownership.</li>
                    <li>Holding SNV2 does not entitle users to dividends or guaranteed profits.</li>
                    <li>All investments and rewards involve risk due to market volatility and external factors.</li>
                    <li>mysin.io is not responsible for token use outside the official platform.</li>
                  </ul>

                  <h2>8. Legal & Compliance</h2>
                  <ul>
                    <li>SNV2 smart contracts will be audited prior to mainnet deployment.</li>
                    <li>Token operations comply with applicable laws within the EU and GDPR standards.</li>
                    <li>Users are solely responsible for understanding local regulations regarding token holding and reporting.</li>
                  </ul>

                  <h2>9. Amendments</h2>
                  <p>
                    mysin.io reserves the right to update this policy to reflect technical,
                    legal, or functional changes. Major changes will be communicated via
                    platform notices and email notifications.
                  </p>

                  <h2>10. Further Information</h2>
                  <ul>
                    <li>For full tokenomics and future roadmap, please refer to our upcoming whitepaper.</li>
                    <li>Contact: support@mysin.io</li>
                    <li>
                      Website: <a href="https://mysin.io" target="_blank" rel="noopener">https://mysin.io</a>
                    </li>
                  </ul>
                </div>

                <label className="policy-agree">
                  <input
                    type="checkbox"
                    onChange={handlePolicyAgree}
                  />
                  I agree to the SNV2 Token Policy
                </label>
              </div>
            </div>
          )}

          <div className="circle-buttons-container">
            {/* Navigation Buttons */}
            <button
              className="circle-button-home"
              onClick={() => handleNavigation("/home")}
              disabled={isLocked}
            >
              <SafeImg
                src={isPortrait ? home1Portrait : home1}
                alt="Home"
                className="circle-icon"
              />
            </button>

            <button className="circle-button-lock" onClick={handleLockToggle}>
              <SafeImg
                src={isPortrait ? signInPortrait : signIn}
                alt={isLocked ? "Unlock" : "Lock"}
                className="circle-icon"
              />
            </button>

            <button
              className="circle-button-shopping-cart"
              onClick={() => handleNavigation("/presale")}
              disabled={isLocked}
            >
              <SafeImg
                src={isPortrait ? presalePortrait : presale}
                alt="Presale"
                className="circle-icon"
              />
            </button>

            <button
              className="circle-button-game"
              onClick={() => handleNavigation("/game")}
              disabled={isLocked}
            >
              <SafeImg
                src={isPortrait ? gamePortrait : game}
                alt="Game"
                className="circle-icon"
              />
            </button>

            <button
              className="circle-button-head"
              onClick={() => handleNavigation("/profile")}
              disabled={isLocked}
            >
              <SafeImg
                src={isPortrait ? profilePortrait : profile}
                alt="Profile"
                className="circle-icon"
              />
            </button>

            <button
              className="circle-button-dollar"
              onClick={() => handleNavigation("/about-us")}
              disabled={isLocked}
            >
              <SafeImg
                src={isPortrait ? aboutUsPortrait : aboutUs}
                alt="About Us"
                className="circle-icon"
              />
            </button>

            <button
              className="circle-button-check"
              onClick={() => handleNavigation("/stats")}
              disabled={isLocked}
            >
              <SafeImg
                src={isPortrait ? statsPortrait : stats}
                alt="Stats"
                className="circle-icon"
              />
            </button>

            <button
              className="circle-button-help"
              onClick={() => handleNavigation("/help")}
              disabled={isLocked}
            >
              <SafeImg
                src={isPortrait ? helpPortrait : helpImg}
                alt="Help"
                className="circle-icon"
              />
            </button>

            <button
              className="circle-button-file"
              onClick={() => handleNavigation("/whitepaper")}
              disabled={isLocked}
            >
              <SafeImg
                src={isPortrait ? whitepaperPortrait : whitepaper}
                alt="Whitepaper"
                className="circle-icon"
              />
            </button>

            <button
              className="circle-button-map"
              onClick={() => handleNavigation("/roadmap")}
              disabled={isLocked}
            >
              <SafeImg
                src={isPortrait ? roadmapPortrait : roadmap}
                alt="Roadmap"
                className="circle-icon"
              />
            </button>

            <button
              className="circle-button-rewards"
              onClick={() => handleNavigation("/confess-and-earn")}
              disabled={isLocked}
            >
              <SafeImg
                src={isPortrait ? confeseAndEarnPortrait : confeseAndEarn}
                alt="Rewards"
                className="circle-icon"
              />
            </button>

            <button
              className="circle-button-learn"
              onClick={() => handleNavigation("/good")}
              disabled={isLocked}
            >
              <SafeImg
                src={isPortrait ? home2Portrait : home2}
                alt="Good"
                className="circle-icon"
              />
            </button>

            {/* Login/Logout Button */}
            {!isLoggedIn ? (
              <button
                className="circle-button-login"
                onClick={() => navigate("/login")}
              >
                <SafeImg
                  src={isPortrait ? loginPortrait : loginImg}
                  alt="Login"
                  className="circle-icon"
                />
              </button>
            ) : (
              <button className="circle-button-logout" onClick={handleLogout}>
                <SafeImg
                  src={isPortrait ? logoutPortrait : logout}
                  alt="Logout"
                  className="circle-icon"
                />
              </button>
            )}
          </div>

          {/* Page Routes */}
          <Routes>
            <Route path="/home" element={<Navigate to="/home" replace />} />
            <Route path="/home" element={<Home />} />
            <Route path="/lock" element={<Lock />} />
            <Route path="/presale" element={<Presale />} />
            <Route path="/game" element={<Game />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/about-us" element={<AboutUs />} />
            <Route path="/stats" element={<Stats />} />
            <Route path="/help" element={<Help />} />
            <Route path="/whitepaper" element={<Whitepaper />} />
            <Route path="/roadmap" element={<RoadMap />} />
            <Route path="/confess-and-earn" element={<ConfessAndEarn />} />
            <Route path="/good" element={<Good />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/skey" element={<Skey />} />
            <Route path="/AdminPanel" element={<AdminPanel />} />
            <Route path="twitter-callback" element={<TwitterCallback />} />
            <Route path="/legal/token-policy" element={<HelpPage />} />
          </Routes>
        </div>
      </WalletContext.Provider>
    </GoogleOAuthProvider>
  );
}

export default App;
