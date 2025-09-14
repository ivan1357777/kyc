import React, { useState, useEffect, useRef } from 'react';
import './confess.css';
import { useNavigate } from 'react-router-dom';
// eslint-disable-next-line
import SafeImg from '../../utils/SafeImg';

// Helper function to get the current date string in Romania time
const getRomaniaDateString = () => {
  return new Date().toLocaleDateString('en-US', { timeZone: 'Europe/Bucharest' });
};

// Helper: Get Romania time parts (hour, minute, second)
const getRomaniaParts = () => {
  const dtf = new Intl.DateTimeFormat('en', {
    timeZone: 'Europe/Bucharest',
    hour:   '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  const parts = dtf.formatToParts(new Date());
  const obj = {};
  parts.forEach(({ type, value }) => {
    if (type !== 'literal') obj[type] = value;
  });
  return {
    hour:   parseInt(obj.hour,   10),
    minute: parseInt(obj.minute, 10),
    second: parseInt(obj.second, 10)
  };
};

// ── Confession badges ─────────────────────────────────────────
const CONFESSION_LIST = [
  'Confession King',
  'Echo of Truth',
  'Mind Unlocked',
  'Speaker of Shadows',
  'Soul Stream',
  'Light Confessor',
  'Voice of Humanity',
  'Crown of Honesty'
];

const CONFESSION_MILESTONES = [
  { count:   1, name: 'Confession King'      },
  { count:  10, name: 'Echo of Truth'        },
  { count:  25, name: 'Mind Unlocked'        },
  { count:  50, name: 'Speaker of Shadows'   },
  { count: 100, name: 'Soul Stream'          },
  { count: 250, name: 'Light Confessor'      },
  { count: 500, name: 'Voice of Humanity'    },
  { count:1000, name: 'Crown of Honesty'     }
];

// Helper to find category for a badge name (same as server)
function findCategory(name) {
  const GOOD_LIST = [
    "First Good Deed", "Kind Soul", "Ripple Maker", "Virtuous", "Deeds Champion",
    "Ally of Light", "The Peacewalker", "Angel of the Streets", "True Grit"
  ];
  // Use the same five-item CONFESSION_LIST
  const NFT_LIST = [
    "Early Flame", "Steady Holder", "Faithful HODLer", "Resilient Rock",
    "Chain Contributor", "Ecosystem Guardian", "Whale Spirit", "Legacy Holder"
  ];
  const map = { goodDeeds: GOOD_LIST, confession: CONFESSION_LIST, nft: NFT_LIST };
  return Object.entries(map).find(([k, arr]) => arr.includes(name))?.[0];
}

// ─── ABUSE FILTER v2 (extensive) ───────────────────────────────────────────────
// Notes:
// - Matches slurs/profanity/harassment/threats in English + common Filipino insults
// - Handles leetspeak (@->a, 0->o, 1/!->i, 3->e, 4->a, 5/$->s, 7->t, 8->b, 9->g, 2->z)
// - Ignores accents, strips punctuation, tolerates repeated letters (e.g., fuuuuuck)
// - Catches spaced-out obfuscations: "f u c k", "s u c k   m y   d i c k"
// - Built to minimize Scunthorpe-style false positives via word boundaries + exceptions
// - You can add more terms at runtime via window.__EXTRA_ABUSE_TERMS__ / __EXTRA_ABUSE_PHRASES__

const EXCEPTIONS = [
  // words/phrases that would otherwise false-positive
  'assistant','assign','assigned','assignment','classic','passage','Scunthorpe','cum laude','Dickinson','cocktail'
];

const ABUSE_WORDS = [
  // Profanity / sexual insults
  'fuck','fucker','fucking','mf','mofo','shit','shits','shitty','bullshit','crap','piss','pissed',
  'bitch','bitches','bastard','asshole','arsehole','dumbass','jackass','douche','douchebag',
  'prick','twat','cunt','cunts','wanker','tosser','bollocks','bugger',
  'dick','dicks','dickhead','cock','cocks','cockhead','pussy','pussies','cum','cumming','jizz','skeet',
  'slut','sluts','whore','whores','skank','slag','hoe','ho',
  // Harassment / ableist
  'idiot','moron','stupid','dumb','imbecile','loser','retard','retarded','spaz',
  // Acronyms / shorthand
  'stfu','gtfo','kys','kms','smd','sfg','lmfao' /* ok word but often co-occurs */,
  // Threat / violence keywords (single-word roots)
  'rape','rapist','lynch',
  // Common English slurs (for moderation)
  'nigger','nigga','faggot','dyke','tranny','homo','kike','yid','chink','gook','spic','wetback','beaner','paki','coon','raghead','sandnigger',
  // Filipino / Tagalog insults & profanity
  'gago','bobo','ulol','tarantado','pakyu','punyeta','hinayupak','bwisit','lintik','pokpok'
];

const ABUSE_PHRASES = [
  // multi-word English
  'mother fucker','motherfucker','son of a bitch','screw you','suck my dick','eat shit','piece of shit',
  'kill yourself','go kill yourself','go die','i will kill you','hang yourself','gas yourself','shoot yourself',
  'i will rape you','rape you','i will hurt you',
  // slur phrases
  'porch monkey','sand nigger',
  // multi-word Filipino
  'putang ina','putang ina mo','tang ina','tang ina mo','hayop ka'
];

// OPTIONAL: allow runtime extension without code changes
const EXTRA_TERMS   = (typeof window !== 'undefined' && Array.isArray(window.__EXTRA_ABUSE_TERMS__)) ? window.__EXTRA_ABUSE_TERMS__ : [];
const EXTRA_PHRASES = (typeof window !== 'undefined' && Array.isArray(window.__EXTRA_ABUSE_PHRASES__)) ? window.__EXTRA_ABUSE_PHRASES__ : [];

// Normalize text aggressively for matching
function normalizeLeetAndPunct(s) {
  return s
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // strip accents
    .replace(/[\u200B-\u200D\uFEFF]/g, '')            // zero-width chars
    .replace(/[0]/g, 'o')
    .replace(/[1!|l]/g, 'i')
    .replace(/[3]/g, 'e')
    .replace(/[4@]/g, 'a')
    .replace(/[$5]/g, 's')
    .replace(/[7]/g, 't')
    .replace(/[8]/g, 'b')
    .replace(/[9]/g, 'g')
    .replace(/[2]/g, 'z')
    .replace(/[_.,;:~`^'"""''*+=\-\\/\\()[\]{}<>]/g, ' ') // punct -> space
    .replace(/\s+/g, ' ') // collapse spaces
    .trim();
}

// Limit letter stretching: fuuuuuck -> fuuck
function squeezeRepeats(s) {
  return s.replace(/([a-z])\1{2,}/g, '$1$1');
}

// Build a regex that tolerates inner spacing for obfuscation.
// For "fuck" -> /\bf\s*u\s*c\s*k\b/i
function spacedWordRegex(word) {
  const esc = word.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
  const letters = esc.split('').join('\\s*');
  return new RegExp(`\\b${letters}\\b`, 'i');
}

// For phrases, allow flexible whitespace between tokens.
function spacedPhraseRegex(phrase) {
  const tokens = phrase
    .split(/\s+/)
    .map(t => t.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&'))
    .join('\\s+');
  return new RegExp(`\\b${tokens}\\b`, 'i');
}

const WORD_PATTERNS   = [...new Set([...ABUSE_WORDS, ...EXTRA_TERMS])].map(spacedWordRegex);
const PHRASE_PATTERNS = [...new Set([...ABUSE_PHRASES, ...EXTRA_PHRASES])].map(spacedPhraseRegex);
const EXCEPTION_PATTERNS = EXCEPTIONS.map(spacedPhraseRegex);

// Returns { ok: boolean, hits: string[] }
function hasAbusiveLanguage(input) {
  if (!input || !input.trim()) return { ok: true, hits: [] };

  let text = squeezeRepeats(normalizeLeetAndPunct(input));

  // Short-circuit: if an exception phrase is present, mask it to avoid false hits (e.g., "cum laude")
  for (const ex of EXCEPTION_PATTERNS) {
    text = text.replace(ex, ' ');
  }

  const hits = new Set();

  // Check phrases first (higher severity, fewer false positives)
  PHRASE_PATTERNS.forEach((rx, i) => {
    if (rx.test(text)) hits.add((ABUSE_PHRASES[i] ?? EXTRA_PHRASES[i - ABUSE_PHRASES.length]) || 'phrase');
  });

  // Then single words
  WORD_PATTERNS.forEach((rx, i) => {
    if (rx.test(text)) hits.add((ABUSE_WORDS[i] ?? EXTRA_TERMS[i - ABUSE_WORDS.length]) || 'word');
  });

  return { ok: hits.size === 0, hits: Array.from(hits) };
}

const ConfessAndEarn = () => {
  const navigate = useNavigate();

  // Helper: Calculate seconds remaining in Romania's current day
  const calculateTimeLeft = () => {
    const { hour, minute, second } = getRomaniaParts();
    const secondsToday  = hour * 3600 + minute * 60 + second;
    const secondsInDay  = 24 * 3600;
    const remainingSecs = secondsInDay - secondsToday;
    return {
      hours:   Math.floor(remainingSecs / 3600),
      minutes: Math.floor((remainingSecs % 3600) / 60),
      seconds: remainingSecs % 60
    };
  };

  // Hold time left in state and tick every second
  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft());

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // ─── ADMIN VERIFICATION ─────────────────────────────
  const [adminVerified, setAdminVerified] = useState(false);
  useEffect(() => {
    const storedAdminVerified = localStorage.getItem('adminVerified');
    if (storedAdminVerified === 'true') {
      setAdminVerified(true);
    }
  }, []);

  // ─── USER PROFILE STATE ─────────────────────────────
  const [username, setUsername] = useState('');
  const [userProfile, setUserProfile] = useState(() => {
    const saved = sessionStorage.getItem('userProfile');
    if (saved) {
      const profile = JSON.parse(saved);
      return profile;
    } else {
      return {
        tokenBalance: 0,
        badges: [],
        username: '',
        referralCode: '',
      };
    }
  });

  useEffect(() => {
    sessionStorage.setItem('userProfile', JSON.stringify(userProfile));
  }, [userProfile]);

  // ─── STATE FOR IMAGE/VIDEO PREVIEWS ─────────────────────────────
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null);

  // ─── FETCH CURRENT USER DATA ─────────────────────────────
  useEffect(() => {
    const fetchUserData = async () => {
      const storedUserId = localStorage.getItem('userId');
      if (!storedUserId) {
        console.warn('No user logged in. Please log in.');
        setUsername('');
        return;
      }
      try {
        const response = await fetch(`http://localhost:5000/api/users/${storedUserId}`);
        const userData = await response.json();

        // ─── NEW: apply suppression filter ───────────────────────
        const suppressed = userData.suppressedCategories || [];
        const filteredBadges = (userData.badges || []).filter(name => {
          const cat = findCategory(name);
          return !suppressed.includes(cat);
        });

        setUsername(userData.username);
        setUserProfile((prev) => ({
          ...prev,
          username: userData.username,
          referralCode: userData.referralCode || '',
          tokenBalance: prev.tokenBalance,
          badges: filteredBadges,
          badgeReasons: userData.badgeReasons || {},
          suppressedCategories: userData.suppressedCategories || []
        }));

        // ── SYNC CONFESSION COUNT ─────────────────────────────
        if (typeof userData.acceptedConfessionsCount === 'number') {
          setConfessionsCount(userData.acceptedConfessionsCount);
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      }
    };

    fetchUserData();
  }, []);

  // ─── CONFESSIONS & RELATED STATES ─────────────────────────────
  const [freeDeletionsToday, setFreeDeletionsToday] = useState(0);
  const [confessions, setConfessions] = useState([]);
  const [pendingConfessions, setPendingConfessions] = useState([]);
  const [newConfession, setNewConfession] = useState({
    text: '',
    type: 'public',
    file: null,
    video: null,
  });
  const [systemMessage, setSystemMessage] = useState('');
  const [rewardInfo, setRewardInfo] = useState({
    dailyRewards: 50,
    weeklyRewards: 150,
    dailyTop: 3,
    weeklyTop: 3,
  });
  const [voteErrors, setVoteErrors] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const confessionsPerPage = 10;

  // ─── NEW: State for selected video modal ─────────────────────────────
  const [selectedVideo, setSelectedVideo] = useState(null);

  // ─── NEW: State for total approved confessions count ─────────────────────────────
  const [confessionsCount, setConfessionsCount] = useState(0);

  // Add state for displayConfessionBadges
  const [displayConfessionBadges, setDisplayConfessionBadges] = useState([]);

  // Keep currentPage within bounds if the list shrinks/expands
  useEffect(() => {
    const pages = Math.max(1, Math.ceil(confessions.length / confessionsPerPage));
    if (currentPage > pages) setCurrentPage(pages);
  }, [confessions.length, confessionsPerPage]); 

  // ─── BroadcastChannel Setup ─────────────────────────────
  const channelRef = useRef(null);
  useEffect(() => {
    channelRef.current = new BroadcastChannel('confessions_channel');
    channelRef.current.onmessage = (event) => {
      if (event.data.type === 'update') {
        setConfessions(event.data.confessions);
      }
    };
    return () => {
      channelRef.current.close();
    };
  }, []);

  const fetchConfessions = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/confessions');
      const data = await response.json();
      setConfessions(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching confessions:', error);
    }
  };
  useEffect(() => {
    fetchConfessions();
  }, []);

  // If admin, fetch pending confessions from the server
  useEffect(() => {
    if (adminVerified) {
      fetch('http://localhost:5000/api/confessions/pending', { credentials: 'include' })
        .then(async (res) => {
          if (res.status === 401 || res.status === 403) {
            console.warn('Admin session missing/expired');
            setSystemMessage('Admin session expired. Please re-verify.');
            localStorage.removeItem('adminVerified'); // keep UI honest
            setAdminVerified(false);
            return null; // don’t overwrite pendingConfessions
          }
          if (!res.ok) {
            console.warn('Pending fetch failed:', res.status);
            return null;
          }
          return res.json();
        })
        .then((data) => {
          if (data) setPendingConfessions(Array.isArray(data) ? data : []);
        })
        .catch((err) => console.error('Error fetching pending confessions:', err));
    }
  }, [adminVerified]);

  // Derive my pending confessions locally when not admin
  useEffect(() => {
    if (!adminVerified && userProfile.referralCode) {
      const mine = (confessions || []).filter(
        (c) => c.user === userProfile.referralCode && c.status === 'pending'
      );
      setPendingConfessions(mine);
    }
  }, [adminVerified, userProfile.referralCode, confessions]);

  // ─── Set maximum confessions per day ─────────────────────────────
  const maxConfessionsPerDay = 3;

  const getTodayConfessionsCount = () => {
    const today = getRomaniaDateString();
    return confessions.filter(
      (conf) =>
        new Date(conf.timestamp).toLocaleDateString('en-US', { timeZone: 'Europe/Bucharest' }) === today &&
        conf.user === userProfile.referralCode
    ).length;
  };

  // ─── HANDLERS FOR CONFESSION INPUTS ─────────────────────────────
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewConfession({ ...newConfession, [name]: value });
  };

  const handleFileChange = async (e) => {
    if (e.target.files.length > 0) {
      const file = e.target.files[0];
      const validImageTypes = ['image/jpeg', 'image/png', 'image/gif'];
      if (!validImageTypes.includes(file.type)) {
        setSystemMessage('Only image files (JPEG, PNG, GIF) are allowed.');
        setNewConfession({ ...newConfession, file: null });
        setImagePreview(null);
        return;
      }
      const formData = new FormData();
      formData.append('image', file);
      formData.append('referralCode', userProfile.referralCode);
      try {
        const response = await fetch('http://localhost:5000/api/confessions/upload-temp-image', {
          method: 'POST',
          body: formData,
        });
        const data = await response.json();
        if (response.ok) {
          setImagePreview(data.url);
          setNewConfession((prev) => ({ ...prev, file: data.url }));
        } else {
          setSystemMessage(data.error || 'Error uploading image.');
        }
      } catch (error) {
        console.error(error);
        setSystemMessage('Error uploading image. Please try again.');
      }
    }
  };

  const handleVideoChange = (e) => {
    if (e.target.files.length > 0) {
      const file = e.target.files[0];
      const validVideoTypes = ['video/mp4', 'video/webm', 'video/ogg'];
      if (!validVideoTypes.includes(file.type)) {
        setSystemMessage('Only video files (MP4, WebM, Ogg) are allowed.');
        setNewConfession({ ...newConfession, video: null });
        setVideoPreview(null);
        return;
      }
      const videoURL = URL.createObjectURL(file);
      const videoElement = document.createElement('video');
      videoElement.preload = 'metadata';
      videoElement.src = videoURL;
      videoElement.onloadedmetadata = async () => {
        window.URL.revokeObjectURL(videoURL);
        if (videoElement.duration > 30) {
          setSystemMessage('Video must be at most 30 seconds.');
          setNewConfession({ ...newConfession, video: null });
          setVideoPreview(null);
        } else {
          const formData = new FormData();
          formData.append('video', file);
          formData.append('referralCode', userProfile.referralCode);
          try {
            const response = await fetch('http://localhost:5000/api/confessions/upload-temp-video', {
              method: 'POST',
              body: formData,
            });
            const data = await response.json();
            if (response.ok) {
              setVideoPreview(data.url);
              setNewConfession((prev) => ({ ...prev, video: data.url }));
              setSystemMessage('');
            } else {
              setSystemMessage(data.error || 'Error uploading video.');
              setNewConfession((prev) => ({ ...prev, video: null }));
              setVideoPreview(null);
            }
          } catch (error) {
            console.error('Upload error:', error);
            setSystemMessage('Error uploading video. Please try again.');
            setNewConfession((prev) => ({ ...prev, video: null }));
            setVideoPreview(null);
          }
        }
      };
    }
  };

  useEffect(() => {
    if (userProfile.referralCode) {
      fetch(`http://localhost:5000/api/confessions/temp-image?referralCode=${userProfile.referralCode}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.url) {
            setImagePreview(data.url);
            setNewConfession((prev) => ({ ...prev, file: data.url }));
          }
        })
        .catch((err) => console.error(err));
    }
  }, [userProfile.referralCode]);

  const submitConfession = async () => {
    const wordCount = newConfession.text.trim().split(/\s+/).length;
    if (wordCount < 50) {
      setSystemMessage('Confession must be at least 50 words.');
      return;
    }
    if (wordCount > 500) {
      setSystemMessage('Confession must be at most 500 words.');
      return;
    }
    
    const abuse = hasAbusiveLanguage(newConfession.text);
    if (!abuse.ok) {
      setSystemMessage('Your confession contains abusive or offensive language and cannot be submitted.');
      return;
    }
    
    if (getTodayConfessionsCount() >= maxConfessionsPerDay) {
      setSystemMessage(`You can only upload ${maxConfessionsPerDay} confessions per day.`);
      return;
    }
    if (
      (newConfession.file && typeof newConfession.file !== 'string') ||
      (newConfession.video && typeof newConfession.video !== 'string')
    ) {
      setSystemMessage('File conversion is in progress. Please wait a moment.');
      return;
    }
    if (newConfession.type === 'public' && !username) {
      setSystemMessage('Username not loaded yet. Please try again later.');
      return;
    }
    const confessionData = {
      text: newConfession.text,
      type: newConfession.type,
      user: userProfile.referralCode,
      status: 'pending',
    };
    if (newConfession.type === 'public') {
      confessionData.username = username;
    }
    if (newConfession.file) {
      confessionData.file = newConfession.file;
    }
    if (newConfession.video) {
      confessionData.video = newConfession.video;
    }
    try {
      const response = await fetch('http://localhost:5000/api/confessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(confessionData),
      });
      const result = await response.json();
      if (response.ok) {
        setSystemMessage('Confession submitted successfully! Awaiting admin approval.');
        setNewConfession({ text: '', type: 'public', file: null, video: null });
        setImagePreview(null);
        setVideoPreview(null);
        setPendingConfessions((prev) => [result.confession, ...(Array.isArray(prev) ? prev : [])]);
      } else {
        setSystemMessage(result.error || 'Error submitting confession.');
      }
    } catch (error) {
      console.error('Error submitting confession:', error);
      setSystemMessage('Error submitting confession. Please try again.');
    }
  };

  // ─── CONFESSION BADGE AWARDING LOGIC ─────────────────────────────
  useEffect(() => {
    // 1) if admin has suppressed all confession badges, show none
    const suppressed = userProfile.suppressedCategories || [];
    if (suppressed.includes('confession')) {
      setDisplayConfessionBadges([]);
      return;
    }

    // 2) otherwise fall back to your existing manual → earned logic
    const manual = (userProfile.badges || [])
      .filter(b => CONFESSION_LIST.includes(b));

    if (manual.length > 0) {
      setDisplayConfessionBadges(manual);
    } else {
      const earned = [];
      if (confessionsCount >=    1)   earned.push('Confession King');
      if (confessionsCount >=   10)   earned.push('Echo of Truth');
      if (confessionsCount >=   25)   earned.push('Mind Unlocked');
      if (confessionsCount >=   50)   earned.push('Speaker of Shadows');
      if (confessionsCount >=  100)   earned.push('Soul Stream');
      if (confessionsCount >=  250)   earned.push('Light Confessor');
      if (confessionsCount >=  500)   earned.push('Voice of Humanity');
      if (confessionsCount >= 1000)   earned.push('Crown of Honesty');
      setDisplayConfessionBadges(earned);
    }
  }, [confessionsCount, userProfile.badges, userProfile.suppressedCategories]);

  const upvoteConfession = (id) => {
    let error = '';
    const newConfessions = confessions.map((conf) => {
      const confId = conf._id || conf.id;
      if (confId === id) {
        if (!conf.upvotedBy) {
          conf.upvotedBy = [];
        }
        if (conf.upvotedBy.includes(userProfile.referralCode)) {
          error = 'You have already like this confession.';
          return conf;
        }
        const updatedUpvotedBy = [...conf.upvotedBy, userProfile.referralCode];
        return { ...conf, votes: conf.votes + 1, upvotedBy: updatedUpvotedBy };
      }
      return conf;
    });
    if (error) {
      setVoteErrors((prev) => ({ ...prev, [id]: error }));
      return;
    } else {
      setVoteErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[id];
        return newErrors;
      });
    }
    setConfessions(newConfessions);
    if (channelRef.current) {
      channelRef.current.postMessage({
        type: 'update',
        confessions: newConfessions,
      });
    }

    fetch(`http://localhost:5000/api/confessions/${id}/upvote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user: userProfile.referralCode }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          setVoteErrors((prev) => ({ ...prev, [id]: data.error }));
          console.error(data.error);
        } else {
          const updatedConfession = data.confession;
          setConfessions((prevConfessions) =>
            prevConfessions.map((conf) => (conf._id || conf.id) === id ? updatedConfession : conf)
          );
        }
      })
      .catch((err) => {
        console.error('Error updating vote on backend:', err);
      });
  };

  const deleteConfession = async (id) => {
    const conf = confessions.find((c) => (c._id || c.id) === id);
    if (!conf) return;
    if (!adminVerified && conf.user !== userProfile.referralCode) {
      setSystemMessage('You can only delete your own confessions.');
      return;
    }
    try {
      const response = await fetch(`http://localhost:5000/api/confessions/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: userProfile.referralCode, admin: adminVerified }),
      });
      const result = await response.json();
      if (response.ok) {
        if (freeDeletionsToday < 1) {
          setFreeDeletionsToday(freeDeletionsToday + 1);
          setUserProfile((prev) => ({
            ...prev,
            tokenBalance: prev.tokenBalance + 10,
          }));
          setSystemMessage('Confession deleted for free. You earned 10 SNV2.');
        } else {
          setSystemMessage('Confession deleted after payment.');
        }
        fetchConfessions();
        if (channelRef.current) {
          channelRef.current.postMessage({ type: 'update', confessions: [] });
        }
      } else {
        setSystemMessage(result.error || 'Error deleting confession.');
      }
    } catch (error) {
      console.error('Error deleting confession:', error);
      setSystemMessage('Error deleting confession. Please try again.');
    }
  };

  const handleDeleteAllConfessions = async () => {
    if (!window.confirm('Are you sure you want to delete ALL confessions?')) return;
    try {
      const response = await fetch('http://localhost:5000/api/confessions/all-delete', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ admin: true }),
        credentials: 'include',
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete all confessions.');
      }
      setSystemMessage(data.message);
      fetchConfessions();
    } catch (error) {
      setSystemMessage('Error deleting all confessions: ' + error.message);
    }
  };

  const handleApproveConfession = (index) => {
    const confession = pendingConfessions[index];
    fetch(`http://localhost:5000/api/confessions/approve/${confession._id || confession.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ admin: true }),
      credentials: 'include',
    })
      .then((res) => {
        if (!res.ok) {
          return res.text().then((text) => {
            throw new Error(text || `HTTP error ${res.status}`);
          });
        }
        return res.json();
      })
      .then((data) => {
        console.log('Confession approved:', data);
        let approvedConfession = data.confession;
        if (!approvedConfession.file && confession.file) {
          approvedConfession.file = confession.file;
        }
        setPendingConfessions((prev) => prev.filter((_, i) => i !== index));
        setConfessions((prev) => [
          approvedConfession,
          ...(Array.isArray(prev) ? prev : []),
        ]);
        setSystemMessage('Confession approved successfully.');
      })
      .catch((err) => {
        console.error('Error approving confession:', err);
        setSystemMessage('Error approving confession: ' + err.message);
      });
  };

  const handleDeclineConfession = (index) => {
    const confession = pendingConfessions[index];
    fetch(`http://localhost:5000/api/confessions/decline/${confession._id || confession.id}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ admin: true }),
      credentials: 'include',
    })
      .then((res) => res.json())
      .then(() => {
        setPendingConfessions((prev) => prev.filter((_, i) => i !== index));
        setSystemMessage('Confession declined.');
      })
      .catch((err) => {
        console.error('Error declining confession:', err);
        setSystemMessage('Error declining confession.');
      });
  };

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
      if (videoPreview) URL.revokeObjectURL(videoPreview);
    };
  }, [imagePreview, videoPreview]);

  const close = () => {
    navigate('/');
  };

  // Replace existing boostConfession with a safe stub
  const boostConfession = async (id) => {
    // If you later add an endpoint, call it here and update state like in reportConfession.
    setSystemMessage('Boost is not enabled on the server yet.');
  };

  // Replace existing reportConfession with guarded version
  const reportConfession = async (id) => {
    try {
      // prevent double-reporting client-side
      const target = confessions.find(c => (c._id || c.id) === id);
      if (target?.reportedBy?.includes(userProfile.referralCode)) {
        setSystemMessage('You already reported this confession.');
        return;
      }

      const res = await fetch(`http://localhost:5000/api/confessions/${id}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: userProfile.referralCode }),
      });
      const data = await res.json();

      if (!res.ok) {
        setSystemMessage(data?.error || 'Error reporting confession.');
        return;
      }

      // replace the updated confession returned by the server
      const updated = data.confession;
      setConfessions(prev =>
        (prev || []).map(c => ((c._id || c.id) === id ? updated : c))
      );
      setSystemMessage('Report submitted.');
    } catch (e) {
      console.error(e);
      setSystemMessage('Error reporting confession. Please try again.');
    }
  };

  // Per-confession comment inputs
  const [commentInputs, setCommentInputs] = useState({});

  // NEW: per-confession comment validation error
  const [commentErrors, setCommentErrors] = useState({});

  // Handlers to edit/submit a comment
  const handleCommentChange = (id, value) => {
    setCommentInputs(prev => ({ ...prev, [id]: value }));
    // reuse the SAME helper you use for Post Confess
    const res = hasAbusiveLanguage(value);
    const ok  = (typeof res === 'object') ? !!res.ok : !res; // supports either boolean or {ok,hits}
    const hits = (typeof res === 'object' && Array.isArray(res.hits)) ? res.hits : [];
    setCommentErrors(prev => ({
      ...prev,
      [id]: ok ? '' : `Offensive/abusive language detected${hits.length ? `: ${hits.slice(0,3).join(', ')}` : ''}`
    }));
  };

  const submitComment = async (id) => {
    const text = (commentInputs[id] || '').trim();
    if (!text) return;
    // reuse the SAME helper
    const res = hasAbusiveLanguage(text);
    const ok  = (typeof res === 'object') ? !!res.ok : !res;
    const hits = (typeof res === 'object' && Array.isArray(res.hits)) ? res.hits : [];
    if (!ok) {
      // keep your UX style — inline system message or alert
      setSystemMessage?.(`Your comment contains offensive/abusive language${hits.length ? `: ${hits.join(', ')}` : ''}`);
      return;
    }

    // Basic guard: ensure we have a plausible Mongo _id to avoid accidental 404s
    if (!/^[0-9a-fA-F]{24}$/.test(String(id))) {
      setSystemMessage('Invalid post id. Refresh and try again.');
      return;
    }

    try {
      const res = await fetch(
        `http://localhost:5000/api/confessions/${encodeURIComponent(id)}/comments`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: username || 'User', text }),
        }
      );

      // Read as text first to avoid JSON parse errors on 404/HTML responses
      const raw = await res.text();
      let data = null;
      try { data = JSON.parse(raw); } catch { /* non-JSON (e.g., HTML 404) */ }

      if (!res.ok) {
        setSystemMessage((data && data.error) || `Failed to add comment (HTTP ${res.status}).`);
        return;
      }

      const updated = data && data.confession;
      if (updated) {
        setConfessions(prev => (prev || []).map(c => (c._id || c.id) === id ? updated : c));
        setCommentInputs(prev => ({ ...prev, [id]: '' }));
        setCommentErrors(prev => ({ ...prev, [id]: '' }));
      } else {
        setSystemMessage('Comment added but server response was unexpected.');
      }
    } catch (e) {
      console.error('Error adding comment:', e);
      setSystemMessage('Error adding comment.');
    }
  };

  // Add: delete a user's own comment (try JWT, otherwise fall back to username)
  const deleteComment = async (confessionId, commentId) => {
    // Try to use JWT if available; otherwise send username (keeps current flow)
    const token = localStorage.getItem('jwtToken') || sessionStorage.getItem('jwtToken') || '';
    const headers = {};
    const body = {};

    if (token) headers['Authorization'] = `Bearer ${token}`;
    else {
      headers['Content-Type'] = 'application/json';
      body.username = username; // from state
    }

    try {
      const res = await fetch(
        `http://localhost:5000/api/confessions/${encodeURIComponent(confessionId)}/comments/${encodeURIComponent(commentId)}`,
        {
          method: 'DELETE',
          headers,
          // DELETE bodies are OK in Express; only send when no JWT
          body: token ? undefined : JSON.stringify(body),
        }
      );

      const raw = await res.text();
      let data = null; try { data = JSON.parse(raw); } catch {}

      if (!res.ok) {
        setSystemMessage((data && data.error) || `Failed to delete (HTTP ${res.status}).`);
        return;
      }

      const updated = data && data.confession;
      if (updated) {
        setConfessions(prev => (prev || []).map(c => (c._id || c.id) === confessionId ? updated : c));
      }
    } catch (e) {
      console.error('Error deleting comment:', e);
      setSystemMessage('Error deleting comment.');
    }
  };

  const renderConfessions = (list = confessions) => {
    const approvedConfessions = list.filter((conf) => conf.status !== 'pending');
    const sortedConfessions = [...approvedConfessions].sort((a, b) => {
      const aBoosted = a.boostedUntil && a.boostedUntil > Date.now() ? 1 : 0;
      const bBoosted = b.boostedUntil && b.boostedUntil > Date.now() ? 1 : 0;
      return bBoosted - aBoosted;
    });
    const totalPages = Math.ceil(sortedConfessions.length / confessionsPerPage);
    const startIndex = (currentPage - 1) * confessionsPerPage;
    const paginatedConfessions = sortedConfessions.slice(startIndex, startIndex + confessionsPerPage);
    return (
      <>
        {paginatedConfessions.map((conf) => (
          <div key={conf._id || conf.id} className="confession-card">
            {conf.hidden ? (
              <p>This confession is under review due to multiple reports.</p>
            ) : (
              <>
                <p>
                  <strong>
                    {conf.type === 'anonymous'
                      ? 'Anonymous Confession'
                      : `Confession by ${conf.username}`}
                  </strong>
                </p>
                <p>{conf.text}</p>
                {conf.file && (
                  <div className="confession-image centered-image">
                    <SafeImg
                      src={conf.file}
                      alt="Confession Attachment"
                      className="uploaded-image"
                      onClick={() => setSelectedImage(conf.file)}
                      onContextMenu={(e) => e.preventDefault()}
                      draggable="false"
                      style={{ cursor: 'pointer', maxWidth: '100%', maxHeight: '300px' }}
                    />
                  </div>
                )}
                {conf.video && (
                  <div className="confession-video">
                    <video
                      controls
                      width="250"
                      onContextMenu={(e) => e.preventDefault()}
                      onClick={() => setSelectedVideo(conf.video)}
                      style={{ cursor: 'pointer' }}
                      controlsList="nodownload"
                    >
                      <source src={conf.video} type="video/mp4" />
                      Your browser does not support the video tag.
                    </video>
                  </div>
                )}
                <div className="confession-actions">
                  {(() => {
                    const hasUpvoted =
                      Array.isArray(conf.upvotedBy) &&
                      userProfile.referralCode &&
                      conf.upvotedBy.includes(userProfile.referralCode);

                    return (
                      <button
                        className={`icon-btn heart-btn ${hasUpvoted ? 'is-active' : ''}`}
                        onClick={() => upvoteConfession(conf._id || conf.id)}
                        aria-label={hasUpvoted ? 'Upvoted' : 'Upvote'}
                        title={hasUpvoted ? 'You upvoted' : 'Upvote'}
                      >
                        {hasUpvoted ? (
                          <svg viewBox="0 0 24 24" className="heart-icon" width="24" height="24" aria-hidden="true">
                            <path
                              d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 6 3.99 4 6.5 4c1.74 0 3.41.81 4.5 2.09C12.59 4.81 14.26 4 16 4c2.51 0 4.5 2 4.5 4.5 0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                              fill="currentColor"
                              stroke="currentColor"
                            />
                          </svg>
                        ) : (
                          <svg viewBox="0 0 24 24" className="heart-icon" width="24" height="24" aria-hidden="true">
                            <path
                              d="M16.5 4c-1.74 0-3.41.81-4.5 2.09C10.91 4.81 9.24 4 7.5 4 5 4 3 6 3 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l.45-.41C17.6 15.36 21 12.28 21 8.5 21 6 19 4 16.5 4z"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                          </svg>
                        )}
                      </button>
                    );
                  })()}
                  <br />
                  <span>{conf.votes} like</span>
                  {voteErrors[conf._id || conf.id] && (
                    <p className="error-message">{voteErrors[conf._id || conf.id]}</p>
                  )}

                  {/* Comments (approved only) — now ABOVE the DELETE button */}
                  {conf.status === 'approved' && (
                    <div className="confession-comments" style={{ marginTop: 12 }}>
                      <h4 style={{ textAlign: 'center', marginBottom: 8 }}>Comments</h4>

                      {/* centered input */}
                      <input
                        type="text"
                        value={commentInputs[conf._id || conf.id] || ''}
                        onChange={(e) => handleCommentChange((conf._id || conf.id), e.target.value)}
                        placeholder="Write a comment…"
                        className="input-text"
                        style={{
                          color: 'white',
                          width: '100%',
                          maxWidth: '100%',
                          margin: '0 auto 8px',
                          display: 'block',
                          textAlign: 'center',
                          padding: '10px 12px',
                          borderRadius: 8,
                        }}
                      />

                      {commentErrors[conf._id || conf.id] && (
                        <div style={{ color:'#ff3b30', fontSize:12, textAlign:'center', margin:'4px 0 8px' }}>
                          {commentErrors[conf._id || conf.id]}
                        </div>
                      )}

                      {/* Post button BELOW input and centered */}
                      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
                        <button
                          className="btn"
                          onClick={() => submitComment(conf._id || conf.id)}
                          disabled={!username || !!commentErrors[conf._id || conf.id]}
                          title={!username ? 'Login to comment' : (commentErrors[conf._id || conf.id] ? 'Comment contains offensive/abusive language' : 'Post comment')}
                          style={{ width: '100%', maxWidth: '100%' }}
                        >
                          POST
                        </button>
                      </div>

                      {/* existing comments list */}
                      <div className="comments-list" style={{ display: 'grid', gap: 6 }}>
                        {(conf.comments || []).map((c, i) => (
                          <div
                            key={c._id || i}
                            className="comment-item"
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              background: 'rgba(255,255,255,0.05)',
                              padding: '6px 8px',
                              borderRadius: 6
                            }}
                          >
                            <span style={{ flex: 1, textAlign: 'center', marginRight: 8 }}>
                              <strong style={{color: '#ffeb3b'}}>{c.username}:</strong> <span>{c.text}</span>
                            </span>

                            {c.username === username && (
                              <button
                                className="comment-delete-btn"
                                onClick={() => deleteComment(conf._id || conf.id, c._id)}
                                aria-label="Delete my comment"
                                title="Delete"
                                style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 4 }}
                              >
                                {/* Red trash can icon */}
                                <svg viewBox="0 0 24 24" width="18" height="18" style={{ color: '#ff3b30' }} aria-hidden="true">
                                  <path fill="currentColor" d="M9 3h6a1 1 0 0 1 1 1v1h4v2h-1v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7H3V5h4V4a1 1 0 0 1 1-1Zm1 2v0h4V5h-4Zm-2 6h2v8H8v-8Zm6 0h2v8h-2v-8Z"/>
                                </svg>
                              </button>
                            )}
                          </div>
                        ))}

                        {(!conf.comments || conf.comments.length === 0) && (
                          <div className="comment-item" style={{ opacity: 0.7, textAlign: 'center' }}>
                            No comments yet.
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {(conf.user === userProfile.referralCode || adminVerified) && (
                    <button className="btn" onClick={() => deleteConfession(conf._id || conf.id)}>
                      Delete
                    </button>
                  )}
                  <button className="btn" onClick={() => boostConfession(conf._id || conf.id)}>
                    Boost
                  </button>
                  <button
                    className="btn"
                    onClick={() => reportConfession(conf._id || conf.id)}
                    disabled={conf.reportedBy && conf.reportedBy.includes(userProfile.referralCode)}
                  >
                    Report
                  </button>
                  {conf.reportedBy && conf.reportedBy.includes(userProfile.referralCode) ? (
                    <p className="report-status" style={{ color: 'green' }}>
                      Reported
                    </p>
                  ) : null}
                </div>
              </>
            )}
          </div>
        ))}
        {totalPages > 1 && (
          <div className="pagination">
            <button onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))} disabled={currentPage === 1}>
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button key={page} onClick={() => setCurrentPage(page)} className={currentPage === page ? 'active' : ''}>
                {page}
              </button>
            ))}
            <button onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))} disabled={currentPage === totalPages}>
              Next
            </button>
          </div>
        )}
      </>
    );
  };

  const renderPendingConfessions = () => {
    return (
      <div className="pending-confessions-container">
        <h2>Pending Confessions for Approval</h2>
        {pendingConfessions.map((conf, index) => (
          <div key={conf._id || conf.id} className="pending-confession-item">
            <p>
              <strong>
                {conf.type === 'anonymous'
                  ? 'Anonymous Confession'
                  : `Confession by ${conf.username}`}
              </strong>
            </p>
            <p>{conf.text}</p>
            {conf.file && (
              <div
                className="pending-confession-image"
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  maxWidth: '100%',
                }}
              >
                <SafeImg
                  src={conf.file}
                  alt="Attached"
                  onClick={() => setSelectedImage(conf.file)}
                  onContextMenu={(e) => e.preventDefault()}
                  draggable="false"
                  style={{ cursor: 'pointer', maxWidth: '100%' }}
                />
              </div>
            )}
            {conf.video && (
              <div className="pending-confession-video">
                <video
                  controls
                  width="250"
                  onContextMenu={(e) => e.preventDefault()}
                  controlsList="nodownload"
                  onClick={() => setSelectedVideo(conf.video)}
                  style={{ cursor: 'pointer' }}
                >
                  <source src={conf.video} type="video/mp4" />
                  Your browser does not support the video tag.
                </video>
              </div>
            )}
            <div className="pending-confession-actions">
              <button onClick={() => handleApproveConfession(index)} className="btn">
                Approve
              </button>
              <button onClick={() => handleDeclineConfession(index)} className="btn">
                Decline
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const SHOW_MEDIA_PREVIEWS = false; // turn off form previews

  return (
    <div className="ConfessAndEarn-page">
      <div className="ConfessAndEarn-container">
        <span className="close-popup" onClick={close} style={{paddingTop: '10px', paddingRight: '10px'}}>
          <span role="img" aria-label="cross mark">
            ❌
          </span>
        </span>
        <br />
        <h1>Confess & Earn</h1>
        <p>Share your confessions and earn SNV2 tokens based on community engagement!</p>
        <div className="countdown">
          Reset in{' '}
          {String(timeLeft.hours).padStart(2,'0')}:
          {String(timeLeft.minutes).padStart(2,'0')}:
          {String(timeLeft.seconds).padStart(2,'0')}
        </div>

        {/* USER PROFILE DISPLAY */}
        <div className="user-profile">
          <p>
            <strong>Username:</strong>
          </p>
          <p style={{ color: '#ffeb3b', fontSize: 'larger' }}>
            <strong>{username ? username : 'Not Logged In'}</strong>
          </p>
          <p>
            <strong>Token Balance:</strong> {userProfile.tokenBalance} SNV2
          </p>
          <p>
            <strong>Badges:</strong>{' '}
            {displayConfessionBadges.length > 0
              ? displayConfessionBadges.join(', ')
              : 'None'}
          </p>
          <p>
            <strong>Your ID:</strong> {userProfile.referralCode}
          </p>
          <div className="user-info">
            <label>Total Confessions Posted:</label>
            <p>{confessionsCount}</p>
          </div>
          {/* Render confession badges like Profile */}
          <section className="badges-section">
            <h2>Your Confession Badges</h2>
            <div className="badges-list" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              {CONFESSION_LIST.map(name => (
                <div
                  key={name}
                  className={`badge-item ${displayConfessionBadges.includes(name) ? 'earned' : 'locked'}`}
                  style={{
                    minWidth: 120,
                    maxWidth: 160,
                    flex: '1 1 120px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    background: 'rgba(30,30,30,0.8)',
                    borderRadius: 8,
                    padding: '0.5rem',
                    margin: '0.25rem',
                    boxShadow: '0 1px 4px #0004',
                    color: displayConfessionBadges.includes(name) ? '#ffeb3b' : '#888',
                    fontWeight: 600,
                    textAlign: 'center'
                  }}
                >
                  {name}
                </div>
              ))}
            </div>
          </section>
        </div>
        <div className="confession-form">
          <textarea
            name="text"
            placeholder="Write your confession here (50–500 words)"
            value={newConfession.text}
            onChange={handleInputChange}
            className="input-text"
          ></textarea>
          <p>{newConfession.text.trim().split(/\s+/).length} words (50–500 allowed)</p>
          <h5>Post Confession "Public" or "Anonymous"</h5>
          <select
            name="type"
            value={newConfession.type}
            onChange={handleInputChange}
            className="input-select btn"
            style={{ textAlign: 'center' }}
          >
            <option value="public">Public</option>
            <option value="anonymous">Anonymous</option>
          </select>
          <h4>Upload Image</h4>
          <input type="file" accept="image/*" onChange={handleFileChange} className="upload-file"style={{padding: '2px', height: '30px', justifyContent: 'center', textAlign: 'center', color: '#ffeb3b', backgroundColor: 'rgba(0,0,0,0.8)', borderRadius: '5px', borderBlockColor: '#ffeb3b'}} />
          {SHOW_MEDIA_PREVIEWS && imagePreview && (
            <div
              className="image-preview"
              style={{ display: 'flex', justifyContent: 'center', marginTop: '10px' }}
            >
              <SafeImg
                src={imagePreview}
                alt="Preview"
                onContextMenu={(e) => e.preventDefault()}
                draggable="false"
                style={{ maxWidth: '200px', maxHeight: '200px' }}
              />
            </div>
          )}
          <h4>Upload Video</h4>
          <input type="file" accept="video/*" onChange={handleVideoChange} className="upload-file" style={{padding: '2px', height: '30px', justifyContent: 'center', textAlign: 'center', color: '#ffeb3b', backgroundColor: 'rgba(0,0,0,0.8)', borderRadius: '5px', borderBlockColor: '#ffeb3b'}} />
          {SHOW_MEDIA_PREVIEWS && videoPreview && (
            <div className="video-preview">
              <video
                width="250"
                controls
                onContextMenu={(e) => e.preventDefault()}
                controlsList="nodownload"
              >
                <source src={videoPreview} type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            </div>
          )}
          <button onClick={submitConfession} className="btn">
            Submit Confession
          </button>
          {systemMessage && <p style={{color: 'red', fontSize: '20px', fontWeight: 'bolder'}}>{systemMessage}</p>}
        </div>

        {/* reward-info, referral-section, confession-feed, confession-status, modals ... */}
        <div className="reward-info">
          <h3 style={{ color: '#ffeb3b' }}>Reward Information</h3>
          <p>
            Top {rewardInfo.dailyTop} confessions daily earn {rewardInfo.dailyRewards} SNV2 each!
          </p>
          <p>
            Top {rewardInfo.weeklyTop} confessions weekly earn {rewardInfo.weeklyRewards} SNV2 each!
          </p>
        </div>
        <div className="referral-section">
          <h3 style={{ color: '#ffeb3b' }}>Referral Program</h3>
          <p>Your referral code: {userProfile.referralCode || 'Loading...'}</p>
          <button
            className="btn"
            onClick={() => {
              if (userProfile.referralCode) {
                navigator.clipboard.writeText(userProfile.referralCode);
                setSystemMessage('Referral code copied!');
              }
            }}
            disabled={!userProfile.referralCode}
          >
            Copy Referral Code
          </button>
        </div>
        <div className="confession-feed">
          <h3 style={{ color: '#ffeb3b' }}>Confession Feed</h3>
          {
            (() => {
              const totalPages = Math.max(1, Math.ceil(confessions.length / confessionsPerPage));
              const start = (currentPage - 1) * confessionsPerPage;
              const pageItems = confessions.slice(start, start + confessionsPerPage);

              return (
                <>
                  {pageItems.length > 0 ? (
                    renderConfessions(pageItems)
                  ) : (
                    <p>No confessions yet. Be the first to confess!</p>
                  )}

                  {totalPages > 1 && (
                    <div className="pagination" style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12 }}>
                      <button
                        className="btn"
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage <= 1}
                      >
                        Prev
                      </button>
                      <span style={{ color: '#ffeb3b' }}>
                        Page {currentPage} of {totalPages}
                      </span>
                      <button
                        className="btn"
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage >= totalPages}
                      >
                        Next
                      </button>
                    </div>
                  )}
                </>
              );
            })()
          }
        </div>
        <div className="confession-status">
          <h3 style={{ color: '#ffeb3b' }}>Status</h3>
          <p>
            You have submitted {getTodayConfessionsCount()} out of {maxConfessionsPerDay} allowed
            confessions today.
          </p>
          <p>
            Time left today: {timeLeft.hours} hours, {timeLeft.minutes} minutes, {timeLeft.seconds} seconds.
          </p>
        </div>

        {/* Image Modal */}
        {selectedImage && (
          <div className="image-modal" onClick={() => setSelectedImage(null)}>
            <div className="image-modal-content">
              <SafeImg
                src={selectedImage}
                alt="Full-size"
                onContextMenu={(e) => e.preventDefault()}
                draggable="false"
              />
            </div>
          </div>
        )}

        {/* Video Modal */}
        {selectedVideo && (
          <div
            className="video-modal"
            onClick={() => setSelectedVideo(null)}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              backgroundColor: 'rgba(0, 0, 0, 0.8)',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              zIndex: 1000,
            }}
          >
            <div
              className="video-modal-content"
              onClick={(e) => e.stopPropagation()}
              style={{
                maxWidth: '90%',
                maxHeight: '90%',
              }}
            >
              <video
                src={selectedVideo}
                controls
                autoPlay
                onContextMenu={(e) => e.preventDefault()}
                style={{ width: '100%', height: 'auto' }}
              />
            </div>
          </div>
        )}

        {/* Pending Confessions Panel (visible only to admin) */}
        {adminVerified && pendingConfessions.length > 0 && renderPendingConfessions()}
        <br />
        {/* ADMIN CONTROLS (visible only when admin is verified) */}
        {adminVerified && (
          <>
            <button onClick={handleDeleteAllConfessions} className="btn">
              Delete All Confessions
            </button>
            <div className="admin-access-granted">
              <h3>Welcome Admin!</h3>
              <p>Your are allowed to DELETE any "CONFESSION" and also to DELETE ALL CONFESSIONS</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ConfessAndEarn;
