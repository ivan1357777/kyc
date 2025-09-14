import React, { useState, useEffect } from 'react';
import './WheelOfFortune.css';

// Helper: get current date in Romania (YYYY-MM-DD)
const getRomaniaDate = () => {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Bucharest',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  const [{ value: m }, , { value: d }, , { value: y }] = dtf.formatToParts(new Date());
  return `${y}-${m}-${d}`;
};

export default function WheelOfFortune({ userId, token }) {
  // Fallback to localStorage if props are undefined
  const [uid, setUid] = useState(userId);
  const [tk, setTk] = useState(token);

  // original prize segments
  const originalSegments = [10, 50, 100, 150, 200, 300, 400, 500];
  const [segments, setSegments] = useState(originalSegments);
  const count = segments.length;
  const anglePer = 360 / count;

  const [show, setShow] = useState(true);
  const [spun, setSpun] = useState(false);
  const [prize, setPrize] = useState(null);
  const [spinning, setSpinSt] = useState(false);
  const [rotation, setRot] = useState(0);

  // fetch global prize counts and apply limits
  useEffect(() => {
    if (!tk || !uid) return;
    const fetchLimits = async () => {
      try {
        const res = await fetch(
          `http://localhost:5000/api/spin-wheel/limits`,
          {
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${tk}`
            }
          }
        );
        const data = await res.json();
        // data.prizeCounts should be an object like { '300': count, '400': count, '500': count }
        const updated = originalSegments.filter(val => {
          if (val === 500 && data.prizeCounts['500'] >= 2) return false;
          if (val === 400 && data.prizeCounts['400'] >= 1) return false;
          if (val === 300 && data.prizeCounts['300'] >= 3) return false;
          return true;
        });
        setSegments(updated);
      } catch (err) {
        console.error('Failed to fetch spin limits', err);
      }
    };
    fetchLimits();
  }, [tk, uid]);

  // On mount: initialize spun state per-user
  useEffect(() => {
    if (!uid) return;                              // wait until we know who “uid” is
    const today = getRomaniaDate();
    const key   = `lastSpinDate_${uid}`;           // per-user key
    const last  = localStorage.getItem(key);
    setSpun(last === today);
  }, [uid]);                                       // re-run whenever the user changes

  // If props are missing, grab from localStorage
  useEffect(() => {
    if (!uid) setUid(localStorage.getItem('userId'));
    if (!tk) setTk(localStorage.getItem('token') || localStorage.getItem('jwtToken'));
  }, [uid, tk]);

  // Countdown until next spin (Romania midnight)
  const getTimeUntilNextSpin = () => {
    const now = Date.now();
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Europe/Bucharest',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric'
    })
      .formatToParts(now)
      .reduce((acc, part) => {
        if (part.type !== 'literal') acc[part.type] = parseInt(part.value, 10);
        return acc;
      }, {});
    const nextMidnightUTC = Date.UTC(parts.year, parts.month - 1, parts.day + 1, -3, 0, 0);
    const diff = nextMidnightUTC - now;
    return diff > 0 ? diff : 0;
  };

  const [timeLeft, setTimeLeft] = useState(getTimeUntilNextSpin());

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(getTimeUntilNextSpin());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = ms => {
    const total = Math.floor(ms / 1000);
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins
      .toString()
      .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSpin = async () => {
    if (spun) return;             // ▷ no-op if user already spun today
    setSpinSt(true);
    console.log('🎯 Spin request for', { userId: uid, token: tk });
    if (!uid || !tk) {
      alert('Please log in to spin the wheel.');
      setSpinSt(false);
      return;
    }

    const idx = Math.floor(Math.random() * count);
    const val = segments[idx];
    const offset = anglePer * idx + anglePer / 2;
    const deg = 5 * 360 + (360 - offset);
    setRot(deg);

    setTimeout(async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/users/${uid}/spin-wheel`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tk}`
          },
          body: JSON.stringify({ prize: val })
        });
        const data = await res.json();
        if (data.success) {
          setPrize(val);
          setSpun(true);
          localStorage.setItem(`lastSpinDate_${uid}`, getRomaniaDate());
        } else {
          // If user already spun today, mark spun and update storage
          const err = (data.error || '').toLowerCase();
          if (err.includes('already spun')) {
            localStorage.setItem(`lastSpinDate_${uid}`, getRomaniaDate());
            setSpun(true);
            setSpinSt(false);   // stop the spinner
            return;             // skip the alert
          }
          // all other errors still show an alert
          alert(data.error || 'Spin failed');
        }
      } catch (err) {
        console.error(err);
        alert('Network error');
      } finally {
        setSpinSt(false);
      }
    }, 4000);
  };

  if (!show) return null;

  // Build wheel gradient
  const colors = ['#ff7043', '#ffa726', '#ffd54f', '#4db6ac', '#81c784', '#aed581', '#9575cd', '#7986cb'];
  const gradient = `conic-gradient(${colors
    .map((c, i) => `${c} ${i * anglePer}deg ${(i + 1) * anglePer}deg`)
    .join(',')})`;

  return (
    <div className="popup-overlay">
      <div className="wheel-popup">
        <button className="close-popup" onClick={() => setShow(false)} style={{backgroundColor: 'transparent'}}>
          ❌
        </button>
        <h2>Wheel of Fortune</h2>
        {spun && <p className="countdown">Next spin in: {formatTime(timeLeft)}</p>}

        <div className="wheel-container">
          <div className="pointer" />
          <div
            className="wheel"
            style={{
              background: gradient,
              transform: `rotate(${rotation}deg)`,
              transition: 'transform 4s ease-out'
            }}
          >
            {segments.map((num, i) => {
              const ang = i * anglePer + anglePer / 2 - 90;
              const rad = (ang * Math.PI) / 180;
              const r = 100;
              const x = Math.cos(rad) * r;
              const y = Math.sin(rad) * r;
              return (
                <span
                  key={i}
                  className="segment-label"
                  style={{
                    position: 'absolute',
                    left: `calc(50% + ${x}px)`,
                    top: `calc(50% + ${y}px)`,
                    transform: 'translate(-50%, -50%)'
                  }}
                >
                  {num}
                </span>
              );
            })}
          </div>
        </div>

        {!spun ? (
          <button
            className="spin-btn"
            onClick={handleSpin}
            disabled={spun}            // ▷ extra safety
          >
            {spinning ? 'Spinning...' : 'Spin'}
          </button>
        ) : (
          <p className="result-msg">
            {prize != null ? `🎉 You won ${prize} SNV2!` : "You've already spun today."}
          </p>
        )}
      </div>
    </div>
  );
}
