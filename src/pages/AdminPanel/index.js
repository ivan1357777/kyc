import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './AdminPanel.css';
// eslint-disable-next-line
import SafeImg from '../../utils/SafeImg';

// —— helper to convert a UTC ISO into a datetime-local value ——
function toDateTimeLocal(utcIso) {
  if (!utcIso) return '';
  const d = new Date(utcIso);
  // shift into local so that “YYYY-MM-DDTHH:mm” lines up
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0,16);
}

const AdminPanel = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState('');
  const [xpAdjust, setXpAdjust] = useState(0);
  const [snv2Adjust, setSnv2Adjust] = useState(0);
  const [goodDeedsAdjust, setGoodDeedsAdjust]       = useState(0);
  const [confessionsAdjust, setConfessionsAdjust]   = useState(0);
  // Boost Event state
  const [boostActive, setBoostActive] = useState(false);
  const [boostMultiplier, setBoostMultiplier] = useState(1);
  const [boostStart, setBoostStart] = useState('');
  const [boostEnd, setBoostEnd] = useState('');
  const [leaderboard, setLeaderboard] = useState({ weekly: [], allTime: [] });
  const [tab, setTab] = useState('list');
  const [questHistory, setQuestHistory] = useState([]);
  // Countdown display
  const [countdown, setCountdown] = useState('');
  const [userBalances, setUserBalances] = useState(null);
  const [message, setMessage] = useState(''); // Add message state

  const [isAdmin, setIsAdmin] = useState(
    localStorage.getItem('adminVerified') === 'true'
  );

  useEffect(() => {
    setIsAdmin(localStorage.getItem('adminVerified') === 'true');
  }, []);

  const [adminUserList, setAdminUserList] = useState([]);  // populated elsewhere
  const [selectedAdminUser, setSelectedAdminUser] = useState('');
  const [selectedBadge, setSelectedBadge] = useState('');
  const [reason, setReason] = useState('');

  // a) Add state for current badges & dropdown selections
  const [currentBadges, setCurrentBadges] = useState([]);
  const [currentBadgeReasons, setCurrentBadgeReasons] = useState({});
  // one piece of state per dropdown
  const [selectedGoodDeed, setSelectedGoodDeed] = useState('');
  const [selectedConfession, setSelectedConfession] = useState('');
  const [selectedNFT, setSelectedNFT] = useState('');

  useEffect(() => {
    if (!isAdmin) return;  // don’t set anything up if not an admin
  
    let timerId;
  
    const resetTimer = () => {
      clearTimeout(timerId);
      timerId = setTimeout(() => {
        localStorage.removeItem('adminVerified');
        setIsAdmin(false);
        alert('Session expired. Please log in again.');
        navigate('/login');
      }, 15 * 60 * 1000);
    };
  
    // kick off the first timer
    resetTimer();
    // reset on any interaction
    window.addEventListener('mousemove', resetTimer);
    window.addEventListener('keypress', resetTimer);
  
    return () => {
      clearTimeout(timerId);
      window.removeEventListener('mousemove', resetTimer);
      window.removeEventListener('keypress', resetTimer);
    };
  }, [isAdmin, navigate]);

  // Helper to fetch all users
  const fetchUsers = () => {
    fetch('http://localhost:5000/api/users', { cache: 'no-store' })
      .then(res => res.json())
      .then(data => {
        setUsers(data);
        setFilteredUsers(data);
      })
      .catch(err => console.error('Could not fetch users:', err));
  };

  const fetchQuestHistory = (userId) => {
    if (!userId) {
      setQuestHistory([]);
      return;
    }
    fetch(`http://localhost:5000/api/users/${userId}/quests`)
      .then(res => res.ok ? res.json() : [])
      .then(data => setQuestHistory(data))
      .catch(err => console.error('Could not fetch quest history:', err));
  };

  const fetchBalances = () => {
    if (!selectedUser) return;
    fetch(`http://localhost:5000/api/users/${selectedUser._id}`)
      .then(r => r.json())
      .then(setUserBalances)
      .catch(err => console.error('Fetch balances failed:', err));
  };

  // b) Write a fetch + sync helper
  const GOOD_LIST = [
    "First Good Deed", "Kind Soul", "Ripple Maker", "Virtuous", "Deeds Champion",
    "Ally of Light", "The Peacewalker", "Angel of the Streets", "True Grit"
  ];
  const CONFESSION_LIST = [
    "Confession King", "Echo of Truth", "Mind Unlocked", "Speaker of Shadows",
    "Soul Stream", "Light Confessor", "Voice of Humanity", "Crown of Honesty"
  ];
  const NFT_LIST = [
    "Early Flame", "Steady Holder", "Faithful HODLer", "Resilient Rock",
    "Chain Contributor", "Ecosystem Guardian", "Whale Spirit", "Legacy Holder"
  ];

  // Helper to find category for a badge name (same as server)
  function findCategoryFor(name) {
    const map = { goodDeeds: GOOD_LIST, confession: CONFESSION_LIST, nft: NFT_LIST };
    return Object.entries(map).find(([k, arr]) => arr.includes(name))?.[0];
  }

  // Update fetchCurrentBadges to use suppressedCategories from server
  async function fetchCurrentBadges(userId) {
    if (!userId) {
      setCurrentBadges([]);
      setCurrentBadgeReasons({});
      return;
    }
    const res = await fetch(`http://localhost:5000/api/users/${userId}`);
    const data = await res.json();

    // --- Good Deeds (use accepted counter) ---
    const completedCount = Number(data.acceptedGoodDeedsCount || 0);
    const hasHard =
      Array.isArray(data.completedQuests) &&
      data.completedQuests.some(q => q.category === 'Hard Quest');

    const earnedGoodDeeds = GOOD_LIST.filter(name => {
      switch (name) {
        case 'First Good Deed':      return completedCount >= 1;
        case 'Kind Soul':            return completedCount >= 10;
        case 'Ripple Maker':         return completedCount >= 25;
        case 'Virtuous':             return completedCount >= 50;
        case 'Deeds Champion':       return completedCount >= 100;
        case 'Ally of Light':        return completedCount >= 250;
        case 'The Peacewalker':      return completedCount >= 500;
        case 'Angel of the Streets': return completedCount >= 1000;
        case 'True Grit':            return hasHard;
        default: return false;
      }
    });

    // Earned Confession badges (from acceptedConfessionsCount)
    const acceptedConfessionsCount = data.acceptedConfessionsCount || 0;
    const earnedConfessions = [];
    if (acceptedConfessionsCount >=    1) earnedConfessions.push("Confession King");
    if (acceptedConfessionsCount >=   10) earnedConfessions.push("Echo of Truth");
    if (acceptedConfessionsCount >=   25) earnedConfessions.push("Mind Unlocked");
    if (acceptedConfessionsCount >=   50) earnedConfessions.push("Speaker of Shadows");
    if (acceptedConfessionsCount >=  100) earnedConfessions.push("Soul Stream");
    if (acceptedConfessionsCount >=  250) earnedConfessions.push("Light Confessor");
    if (acceptedConfessionsCount >=  500) earnedConfessions.push("Voice of Humanity");
    if (acceptedConfessionsCount >= 1000) earnedConfessions.push("Crown of Honesty");

    // Earned Crypto badges (from SNV2 balance)
    const snv2Balance = data.SNV2 || 0;
    const earnedCrypto = [];
    if (snv2Balance > 0) earnedCrypto.push("Early Flame");
    if (snv2Balance >= 10000) earnedCrypto.push("Steady Holder");
    if (snv2Balance >= 50000) earnedCrypto.push("Faithful HODLer");
    if (snv2Balance >= 100000) earnedCrypto.push("Resilient Rock");
    if (snv2Balance >= 500000) earnedCrypto.push("Whale Spirit");
    if (snv2Balance >= 1000000) earnedCrypto.push("Legacy Holder");

    // 1) Split admin-assigned by category
    const adminBadges      = data.badges || [];
    const adminGoodDeeds   = adminBadges.filter(b => GOOD_LIST.includes(b));
    const adminConfessions = adminBadges.filter(b => CONFESSION_LIST.includes(b));
    const adminCrypto      = adminBadges.filter(b => NFT_LIST.includes(b));

    // 2) Use suppressedCategories from server
    const suppressed = data.suppressedCategories || [];

    // MERGE earned + admin for Good-Deeds
    const displayGoodDeeds = suppressed.includes('goodDeeds')
      ? []
      : Array.from(new Set([...earnedGoodDeeds, ...adminGoodDeeds]));

    const displayConfessions = suppressed.includes('confession')
      ? []
      : (adminConfessions.length ? adminConfessions : earnedConfessions);

    const displayCrypto = suppressed.includes('nft')
      ? []
      : (adminCrypto.length ? adminCrypto : earnedCrypto);

    const allBadges = [
      ...displayGoodDeeds,
      ...displayConfessions,
      ...displayCrypto
    ];

    setCurrentBadges(allBadges);
    setCurrentBadgeReasons(data.badgeReasons || {});

    setSelectedGoodDeed(allBadges.find(b => GOOD_LIST.includes(b)) || '');
    setSelectedConfession(allBadges.find(b => CONFESSION_LIST.includes(b)) || '');
    setSelectedNFT(allBadges.find(b => NFT_LIST.includes(b)) || '');
  }

  // Initial data load
  useEffect(() => {
    fetchUsers();
    // Optional: fetch leaderboards if route exists
    fetch('http://localhost:5000/api/admin/leaderboard?scope=weekly')
      .then(res => res.ok ? res.json() : [])
      .then(data => setLeaderboard(lb => ({ ...lb, weekly: data })))
      .catch(() => {});
    fetch('http://localhost:5000/api/admin/leaderboard?scope=allTime')
      .then(res => res.ok ? res.json() : [])
      .then(data => setLeaderboard(lb => ({ ...lb, allTime: data })))
      .catch(() => {});
  }, []);

  // Optionally, sync adminUserList with users if needed
  useEffect(() => {
    setAdminUserList(users);
  }, [users]);

  // Filter logic
  useEffect(() => {
    const q = searchQuery.toLowerCase();
    setFilteredUsers(
      users.filter(u =>
        u.username?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.walletAddress?.toLowerCase().includes(q) ||
        String(u.accountVerified).toLowerCase().includes(q)
      )
    );
  }, [searchQuery, users]);

  useEffect(() => {
    if (tab === 'history' && selectedUser) {
      fetchQuestHistory(selectedUser._id);
    } else {
      setQuestHistory([]);
    }
  }, [tab, selectedUser]);

  useEffect(() => {
    if (tab === 'boost') {
      // load the single, global boost event
      fetch('http://localhost:5000/api/admin/boost-event')
        .then(r => r.json())
        .then(data => {
          setBoostActive(data.active);
          setBoostMultiplier(data.multiplier);
          setBoostStart(toDateTimeLocal(data.startDate));
          setBoostEnd(toDateTimeLocal(data.endDate));
        })
        .catch(console.error);
    }
  }, [tab]);

  useEffect(() => {
    if (!boostActive || !boostEnd) {
      setCountdown('');
      return;
    }

    function tick() {
      const now = new Date();
      const end = new Date(boostEnd);
      if (isNaN(end.getTime())) {
        setCountdown('');
        return;
      }
      const diff = Math.max(0, end - now);
      const hrs  = String(Math.floor(diff / 3_600_000)).padStart(2,'0');
      const mins = String(Math.floor((diff % 3_600_000) /   60_000)).padStart(2,'0');
      const secs = String(Math.floor((diff %   60_000) /    1_000)).padStart(2,'0');
      setCountdown(`${hrs}:${mins}:${secs}`);
    }

    tick();                         // do one right away
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, [boostActive, boostEnd]);

  // c) Fetch on user-change (and after assign/revoke)
  useEffect(() => {
    fetchCurrentBadges(selectedAdminUser);
  }, [selectedAdminUser]);

  // Add this useEffect to scroll to top when user is selected or tab changes
  useEffect(() => {
    // Only scroll for badge tab and when a user is selected
    if (tab === 'badge' && selectedAdminUser) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selectedAdminUser, tab]);

  // Add this useEffect to always scroll to top when the badge tab is opened or user is selected
  useEffect(() => {
    if (tab === 'badge') {
      // Scroll to top whenever badge tab is opened or user is selected
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [tab, selectedAdminUser]);

  // Adjust balances API
  const handleAdjust = async () => {
    if (!selectedUser) return;
    try {
      const res = await fetch(
        `http://localhost:5000/api/users/${selectedUser._id}/adjust-balances`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            xp: xpAdjust,
            snv2: snv2Adjust,
            goodDeeds: goodDeedsAdjust,
            confessions: confessionsAdjust,
          }),
        }
      );
      const result = await res.json();
      if (result.success) {
        setMessage('Balances adjusted successfully');
        setSelectedUser(null);
        setXpAdjust(0);
        setSnv2Adjust(0);
        setGoodDeedsAdjust(0);
        setConfessionsAdjust(0);
        fetchUsers();
        setTab('list');
      } else {
        setMessage('Adjustment failed: ' + (result.error || 'Unknown error'));
      }
    } catch (err) {
      console.error('Adjust failed:', err);
      setMessage('Error adjusting balances');
    }
  };

  // Boost event API
  const handleBoost = () => {
    fetch('http://localhost:5000/api/admin/boost-event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        active: boostActive,
        multiplier: boostMultiplier,
        startDate: new Date(boostStart).toISOString(),
        endDate: new Date(boostEnd).toISOString(),
      }),
    })
      .then(res => res.json())
      .then(ev => {
        setBoostActive(ev.active);
        setBoostMultiplier(ev.multiplier);
        setBoostStart(toDateTimeLocal(ev.startDate));
        setBoostEnd(toDateTimeLocal(ev.endDate));
        setMessage('Boost event saved!');
      })
      .catch(err => {
        console.error('Save boost event failed:', err);
        setMessage('Failed to save boost event');
      });
  };

  async function handleBadgeAction(action) {
    // pick exactly the one dropdown where the user actually selected a badge
    let badgeName = null;
    if (selectedGoodDeed && selectedGoodDeed !== '— select badge —')
      badgeName = selectedGoodDeed;
    else if (selectedConfession && selectedConfession !== '— select badge —')
      badgeName = selectedConfession;
    else if (selectedNFT && selectedNFT !== '— select badge —')
      badgeName = selectedNFT;

    if (!badgeName) {
      return alert('Please select exactly one badge dropdown to revoke.');
    }

    const token = localStorage.getItem('token');
    if (!token) {
      setMessage('You must be logged in to assign badges.');
      return;
    }

    try {
      // For revoke, send only userId and badgeName (reason not needed)
      const body = {
        userId: selectedAdminUser,
        badgeName,
        adminVerified: true
      };
      if (action === 'assign') body.reason = reason;

      const res = await fetch(`http://localhost:5000/api/admin/badge/${action}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });

      // If token is invalid/expired, force logout and show message
      if (res.status === 403) {
        setMessage('Session expired or invalid token. Please log in again.');
        localStorage.removeItem('token');
        localStorage.removeItem('adminVerified');
        setIsAdmin(false);
        navigate('/login');
        return;
      }

      // Show error message if not ok
      if (!res.ok) {
        let errMsg = await res.text();
        try {
          const errObj = JSON.parse(errMsg);
          errMsg = errObj.error || errMsg;
        } catch {}
        setMessage(`Failed to ${action} badge: ${errMsg}`);
        return;
      }

      const { success, badges } = await res.json();
      if (!success) {
        setMessage(`Failed to ${action} badge: Unknown error`);
        return;
      }

      setMessage(`Badge ${action}ed successfully`);

      setUsers(us =>
        us.map(u => u._id === selectedAdminUser
          ? { ...u, badges }
          : u
        )
      );

      if (selectedUser && selectedUser._id === selectedAdminUser) {
        setSelectedUser(s => ({ ...s, badges }));
      }

      // Always refetch user profile after assign/revoke so profile page updates
      await fetchCurrentBadges(selectedAdminUser);

      setReason('');

      // Notify profile page to update
      window.dispatchEvent(
        new CustomEvent('badgeUpdated', { detail: { userId: selectedAdminUser } })
      );
    } catch (err) {
      setMessage(`Failed to ${action} badge: ${err.message}`);
      console.error(err);
    }
  }

  // Badge lists for filtering
  const goodDeedsList = [
    "First Good Deed", "Kind Soul", "Ripple Maker", "Virtuous", "Deeds Champion", "Ally of Light", "The Peacewalker", "Angel of the Streets", "True Grit"
  ];
  const confessionList = [
    "Confession King", "Echo of Truth", "Mind Unlocked", "Speaker of Shadows", "Soul Stream", "Light Confessor", "Voice of Humanity", "Crown of Honesty"
  ];
  const nftList = [
    "Early Flame", "Steady Holder", "Faithful HODLer", "Resilient Rock", "Chain Contributor", "Ecosystem Guardian", "Whale Spirit", "Legacy Holder"
  ];

  if (!isAdmin) {
    return (
      <div className="adminPanel-page">
        <p>You’ve been logged out. <button onClick={() => navigate('/login')}>Log In</button></p>
      </div>
    );
  }

  return (
    <div className="adminPanel-page">
      <div className="adminPanel-container relative">
        {/* Close button */}
        <button
          className="close-btn absolute top-4 right-4 text-2xl font-bold"
          onClick={() => navigate('/profile')}
          aria-label="Close Admin Panel"
        >
          &times;
        </button>

        <h1>Admin Panel</h1>

        {/* Message section below title */}
        {message && (
          <div className="admin-message-section" style={{ margin: '1rem 0', color: '#4fc3f7', fontWeight: 500 }}>
            {message}
          </div>
        )}

        <nav className="flex space-x-4 mb-4">
          <button
            className={tab === 'list' ? 'font-semibold' : ''}
            onClick={() => setTab('list')}
            style={{ color: '#ffeb3b' }}
          >
            User List
          </button>
          <button
            className={tab === 'adjust' ? 'font-semibold' : ''}
            onClick={() => setTab('adjust')}
            style={{ color: '#ffeb3b' }}
          >
            Adjust Balances
          </button>
          <button
            className={tab === 'boost' ? 'font-semibold' : ''}
            onClick={() => setTab('boost')}
            style={{ color: '#ffeb3b' }}
          >
            Boost Events
          </button>
          <button
            className={tab === 'leaderboard' ? 'font-semibold' : ''}
            onClick={() => setTab('leaderboard')}
            style={{ color: '#ffeb3b' }}
          >
            Leaderboards
          </button>
          <button
            className={tab === 'history' ? 'font-semibold' : ''}
            onClick={() => setTab('history')}
            style={{ color: '#ffeb3b' }}
          >
            View Quest History
          </button>
          <button
            className={tab === 'badge' ? 'font-semibold' : ''}
            onClick={() => setTab('badge')}
            style={{ color: '#ffeb3b' }}
          >
            Badge Control
          </button>
        </nav>

        {tab === 'list' && (
          <div style={{ maxHeight: '500px', overflowY: 'auto', width: '100%' }}>
            <input
              type="text"
              placeholder="Search by username, email, wallet or status"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="border p-2 w-full mb-4"
            />

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#1f1f1f', color: '#ffeb3b' }}>
                <thead style={{ backgroundColor: '#333', color: 'white' }}>
                  <tr>
                    <th style={{ border: '1px solid #555', padding: '8px' }}>Username</th>
                    <th style={{ border: '1px solid #555', padding: '8px' }}>Email</th>
                    <th style={{ border: '1px solid #555', padding: '8px' }}>Wallet</th>
                    <th style={{ border: '1px solid #555', padding: '8px' }}>Verified</th>
                    <th style={{ border: '1px solid #555', padding: '8px' }}>Level</th>
                    <th style={{ border: '1px solid #555', padding: '8px' }}>XP</th>
                    <th style={{ border: '1px solid #555', padding: '8px' }}>SNV2</th>
                    <th style={{ border: '1px solid #555', padding: '8px' }}>Select</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map(user => (
                    <tr key={user._id} style={{ textAlign: 'center' }}>
                      <td style={{ border: '1px solid #444', padding: '8px' }}>{user.username}</td>
                      <td style={{ border: '1px solid #444', padding: '8px' }}>{user.email}</td>
                      <td style={{ border: '1px solid #444', padding: '8px' }}>{user.walletAddress || '—'}</td>
                      <td style={{ border: '1px solid #444', padding: '8px' }}>{String(user.accountVerified)}</td>
                      <td style={{ border: '1px solid #444', padding: '8px', fontWeight: 'bold', color: '#8bc34a' }}>
                        {user.level || 1}
                      </td>
                      <td style={{ border: '1px solid #444', padding: '8px' }}>{user.exp}</td>
                      <td style={{ border: '1px solid #444', padding: '8px' }}>{user.SNV2}</td>
                      <td style={{ border: '1px solid #444', padding: '8px' }}>
                        <button
                          onClick={() => setSelectedUser(user)}
                          className="underline"
                          style={{
                            color: selectedUser && selectedUser._id === user._id ? '#fff' : '#4fc3f7',
                            background: selectedUser && selectedUser._id === user._id ? '#4caf50' : 'transparent',
                            borderRadius: '4px',
                            border: selectedUser && selectedUser._id === user._id ? '1px solid #388e3c' : 'none',
                            fontWeight: selectedUser && selectedUser._id === user._id ? 'bold' : 'normal',
                            padding: '4px 10px',
                            cursor: 'pointer'
                          }}
                        >
                          Select
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'adjust' && (
          <>
            {!selectedUser ? (
              <div className="p-4 italic">
                <h3>Please select a user from the list to adjust balances.</h3>
              </div>
            ) : (
              <div className="space-y-4">
                <h2>Adjust for {selectedUser.username}</h2>
                <div>
                  <label>XP:</label>
                  <input
                    type="number"
                    value={xpAdjust}
                    onChange={e => setXpAdjust(Number(e.target.value))}
                    className="border p-1 w-24 ml-2"
                  />
                </div>
                <div>
                  <label>SNV2:</label>
                  <input
                    type="number"
                    value={snv2Adjust}
                    onChange={e => setSnv2Adjust(Number(e.target.value))}
                    className="border p-1 w-24 ml-2"
                  />
                </div>
                <div>
                  <label>Good Deeds:</label>
                  <input
                    type="number"
                    value={goodDeedsAdjust}
                    onChange={e => setGoodDeedsAdjust(Number(e.target.value))}
                    className="border p-1 w-24 ml-2"
                  />
                </div>
                <div>
                  <label>Confessions:</label>
                  <input
                    type="number"
                    value={confessionsAdjust}
                    onChange={e => setConfessionsAdjust(Number(e.target.value))}
                    className="border p-1 w-24 ml-2"
                  />
                </div>
                <button onClick={handleAdjust} className="btn">
                  Submit Adjustment
                </button>
              </div>
            )}
          </>
        )}

        {tab === 'boost' && (
          <div className="space-y-4">
            <h2>Boost Event</h2>

            {boostActive && (
              <span style={{ color: 'white', fontWeight: 'bold' }}>
                Boost Active!
              </span>
            )}

            <div className="mt-2">
              <label>
                <input
                  type="checkbox"
                  checked={boostActive}
                  onChange={() => setBoostActive(!boostActive)}
                />
                Active
              </label>
            </div>
            <br />
            <br />
            <div>
              <label>Multiplier:</label>
              <input
                type="number"
                step="0.1"
                value={boostMultiplier}
                onChange={e => setBoostMultiplier(parseFloat(e.target.value))}
                className="border p-1 w-20 ml-2"
              />
            </div>

            <div>
              <label>Start Date:</label>
              <input
                type="datetime-local"
                value={boostStart}
                onChange={e => setBoostStart(e.target.value)}
                className="border p-1 ml-2"
              />
            </div>

            <div>
              <label>End Date:</label>
              <input
                type="datetime-local"
                value={boostEnd}
                onChange={e => setBoostEnd(e.target.value)}
                className="border p-1 ml-2"
              />
            </div>

            {/* live countdown */}
            {boostActive && boostEnd && (
              <p className="text-sm">
                Ends in: <strong>{countdown}</strong>
              </p>
            )}

            <button onClick={handleBoost} className="btn">
              Save Boost Event
            </button>
          </div>
        )}

        {tab === 'leaderboard' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg">Weekly Leaderboard</h3>
              <ol className="list-decimal ml-6">
                {leaderboard.weekly.map(u => (
                  <li key={u._id}>{u.username}: {u.exp} XP</li>
                ))}
              </ol>
            </div>
            <div>
              <h3 className="text-lg">All-Time Leaderboard</h3>
              <ol className="list-decimal ml-6">
                {leaderboard.allTime.map(u => (
                  <li key={u._id}>{u.username}: {u.exp} XP</li>
                ))}
              </ol>
            </div>
          </div>
        )}

        {tab === 'history' && (
          <div style={{ maxHeight: '500px', overflowY: 'auto', width: '100%' }}>
            {!selectedUser ? (
              <div className="p-4 italic">
                <h3 style={{ color: 'white' }}>Please select a user from the list to view their quest history.</h3>
              </div>
            ) : (
              <div style={{ paddingBottom: '1rem' }}>
                <h2 style={{ color: 'white', fontSize: '1.125rem', fontWeight: '600', marginBottom: '1rem' }}>
                  Quest History for <span style={{ color: '#ffeb3b' }}>{selectedUser.username}</span>
                </h2>

                {selectedUser.goodDeeds && selectedUser.goodDeeds.length > 0 ? (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#1f1f1f', color: '#ffeb3b' }}>
                      <thead style={{ backgroundColor: '#333', color: 'white' }}>
                        <tr>
                          <th style={{ border: '1px solid #555', padding: '8px', textAlign: 'center' }}>Title</th>
                          <th style={{ border: '1px solid #555', padding: '8px' }}>Status</th>
                          <th style={{ border: '1px solid #555', padding: '8px' }}>Claimed</th>
                          <th style={{ border: '1px solid #555', padding: '8px' }}>XP</th>
                          <th style={{ border: '1px solid #555', padding: '8px' }}>SNV2</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedUser.goodDeeds.map((deed, index) => (
                          <tr key={index} style={{ textAlign: 'center' }}>
                            <td style={{ border: '1px solid #444', padding: '8px' }}>{deed.title || 'Untitled'}</td>
                            <td style={{ border: '1px solid #444', padding: '8px' }}>{deed.accepted ? 'Accepted' : 'Pending'}</td>
                            <td style={{ border: '1px solid #444', padding: '8px' }}>{deed.claimed ? 'Yes' : 'No'}</td>
                            <td style={{ border: '1px solid #444', padding: '8px' }}>{deed.reward?.XP || 0}</td>
                            <td style={{ border: '1px solid #444', padding: '8px' }}>{deed.reward?.SNV2 || 0}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p style={{ color: 'gray' }}>No quests found for this user.</p>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'badge' && (
          <div className="admin-badge-controls" style={{ background: '#1f1f1f', color: '#ffeb3b', padding: '1.5rem', borderRadius: '8px', marginTop: '1.5rem', maxWidth: 500, marginLeft: 'auto', marginRight: 'auto', boxShadow: '0 2px 8px #0006' }}>
            <h3 style={{ color: '#fff', fontSize: '1.25rem', marginBottom: '1rem', fontWeight: 600 }}>Badge Controls</h3>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: 4 }}>User:</label>
              <select
                value={selectedAdminUser}
                onChange={e => setSelectedAdminUser(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px',
                  borderRadius: '4px',
                  border: '1px solid #555',
                  background: '#222',
                  color: '#ffeb3b'
                }}
              >
                <option value="">— select user —</option>
                {adminUserList.map(u => (
                  <option key={u._id} value={u._id}>{u.username}</option>
                ))}
              </select>
            </div>

            {/* d) Wire up your <select>s to that state */}
            <div style={{ marginBottom: '1rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              {/* Good Deeds Badges */}
              <div style={{ flex: 1, minWidth: 120 }}>
                <label style={{ display: 'block', marginBottom: 4, color: '#8bc34a' }}>Good Deeds</label>
                <select
                  value={selectedGoodDeed}
                  onChange={e => {
                    setSelectedGoodDeed(e.target.value);
                    setSelectedConfession('');
                    setSelectedNFT('');
                  }}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '4px',
                    border: '1px solid #555',
                    background: '#222',
                    color: '#ffeb3b'
                  }}
                >
                  <option value="">— select badge —</option>
                  {GOOD_LIST.map(name => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>
              {/* Confession Badges */}
              <div style={{ flex: 1, minWidth: 120 }}>
                <label style={{ display: 'block', marginBottom: 4, color: '#4fc3f7' }}>Confession</label>
                <select
                  value={selectedConfession}
                  onChange={e => {
                    setSelectedConfession(e.target.value);
                    setSelectedGoodDeed('');
                    setSelectedNFT('');
                  }}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '4px',
                    border: '1px solid #555',
                    background: '#222',
                    color: '#ffeb3b'
                  }}
                >
                  <option value="">— select badge —</option>
                  {CONFESSION_LIST.map(name => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>
              {/* NFT Badges */}
              <div style={{ flex: 1, minWidth: 120 }}>
                <label style={{ display: 'block', marginBottom: 4, color: '#ff9800' }}>NFT</label>
                <select
                  value={selectedNFT}
                  onChange={e => {
                    setSelectedNFT(e.target.value);
                    setSelectedGoodDeed('');
                    setSelectedConfession('');
                  }}
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '4px',
                    border: '1px solid #555',
                    background: '#222',
                    color: '#ffeb3b'
                  }}
                >
                  <option value="">— select badge —</option>
                  {NFT_LIST.map(name => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: 4 }}>Reason:</label>
              <input
                type="text"
                value={reason}
                onChange={e => setReason(e.target.value)}
                placeholder="Why are you assigning/revoking?"
                style={{
                  width: '100%',
                  padding: '8px',
                  borderRadius: '4px',
                  border: '1px solid #555',
                  background: '#222',
                  color: '#ffeb3b'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
              <button
                onClick={() => handleBadgeAction('assign')}
                disabled={!selectedAdminUser || (!selectedGoodDeed && !selectedConfession && !selectedNFT)}
                style={{
                  background: !selectedAdminUser || (!selectedGoodDeed && !selectedConfession && !selectedNFT) ? '#444' : '#4caf50',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '4px',
                  padding: '8px 18px',
                  fontWeight: 600,
                  cursor: !selectedAdminUser || (!selectedGoodDeed && !selectedConfession && !selectedNFT) ? 'not-allowed' : 'pointer',
                  transition: 'background 0.2s'
                }}
              >
                Assign Badge
              </button>
              <button
                onClick={() => handleBadgeAction('revoke')}
                disabled={!selectedAdminUser || (!selectedGoodDeed && !selectedConfession && !selectedNFT)}
                style={{
                  background: !selectedAdminUser || (!selectedGoodDeed && !selectedConfession && !selectedNFT) ? '#444' : '#e53935',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '4px',
                  padding: '8px 18px',
                  fontWeight: 600,
                  cursor: !selectedAdminUser || (!selectedGoodDeed && !selectedConfession && !selectedNFT) ? 'not-allowed' : 'pointer',
                  transition: 'background 0.2s'
                }}
              >
                Revoke Badge
              </button>
            </div>

            {/* Current badges display */}
            <div className="current-badges" style={{ marginTop: '2rem', background: '#222', padding: '1rem', borderRadius: '6px' }}>
              <h3 style={{ color: '#ffeb3b' }}>Current Badges for {selectedAdminUser}:</h3>
              <p style={{ color: '#8bc34a', marginBottom: 0 }}>Good Deeds:</p>
              {currentBadges
                .filter(b => GOOD_LIST.includes(b))
                .map((b, i) => (
                  <div key={i}>
                    {b} <em><br /> Reason:</em> {currentBadgeReasons[b] || '—'}
                    <em> ___________________________________________ </em>
                  </div>
                ))
              }
              <p style={{ color: '#4fc3f7', marginBottom: 0, marginTop: 8 }}>Confession:</p>
              {currentBadges
                .filter(b => CONFESSION_LIST.includes(b))
                .map((b, i) => (
                  <div key={i}>
                    {b} <em> <br /> Reason:</em> {currentBadgeReasons[b] || '—'}
                    <em> ___________________________________________ </em>
                  </div>
                ))
              }
              <p style={{ color: '#ff9800', marginBottom: 0, marginTop: 8 }}>NFT Badge:</p>
              {currentBadges
                .filter(b => NFT_LIST.includes(b))
                .map((b, i) => (
                  <div key={i}>
                    {b} <em> <br />Reason:</em> {currentBadgeReasons[b] || '—'}
                    <em> ___________________________________________ </em>
                  </div>
                ))
              }
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPanel;
