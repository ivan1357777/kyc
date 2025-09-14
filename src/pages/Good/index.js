import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import './good.css';
// eslint-disable-next-line
import SafeImg from '../../utils/SafeImg';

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
const EXTRA_PHRASES = (typeof window !== 'undefined' && Array.isArray(window.__EXTRA_PHRASES__)) ? window.__EXTRA_PHRASES__ : [];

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

// fallback data-URI so we don't depend on external hosts
const FALLBACK =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='200'>
       <rect width='100%' height='100%' fill='#222'/>
       <text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle'
         fill='#bbb' font-family='Arial' font-size='14'>image unavailable</text>
     </svg>`
  );

// ── Local like storage (per user) ─────────────────────────────
const GOOD_LIKES_KEY = 'goodLikes_v1';                   // url -> count
const GOOD_LIKED_SET_KEY = (uid) => `goodLiked_${uid}_v1`; // per-user set of liked urls

function loadGoodLikes() {
  try { return JSON.parse(localStorage.getItem(GOOD_LIKES_KEY)) || {}; }
  catch { return {}; }
}
function saveGoodLikes(map) {
  try { localStorage.setItem(GOOD_LIKES_KEY, JSON.stringify(map)); } catch {}
}
function loadUserLikedSet(userId) {
  if (!userId) return new Set();
  try {
    const arr = JSON.parse(localStorage.getItem(GOOD_LIKED_SET_KEY(userId))) || [];
    return new Set(arr);
  } catch { return new Set(); }
}
function saveUserLikedSet(userId, set) {
  if (!userId) return;
  try { localStorage.setItem(GOOD_LIKED_SET_KEY(userId), JSON.stringify(Array.from(set))); } catch {}
}

// === Pagination helper for CompletedQuests ===
const CompletedQuestsPagination = ({ completedQuests }) => {
  const [page, setPage] = useState(1);
  const perPage = 10;
  const total = completedQuests.length;
  const totalPages = Math.ceil(total / perPage);
  const start = (page - 1) * perPage;
  const current = completedQuests.slice(start, start + perPage);

  const goToNextPage = () => {
    if (page < totalPages) setPage(page + 1);
  };
  const goToPrevPage = () => {
    if (page > 1) setPage(page - 1);
  };
  const handlePageSelect = (p) => setPage(p);

  return (
    <div className="completed-quests-pagination">
      <ul>
        {current.map((q, i) => (
          <li key={start + i}>
            {q.category}: {q.description} — Earned {q.reward.SNV2} SNV2 + {q.reward.XP} XP
          </li>
        ))}
      </ul>
      {totalPages > 1 && (
        <div className="pagination">
          <button onClick={goToPrevPage} disabled={page === 1}>Prev</button>
          {[...Array(totalPages)].map((_, idx) => (
            <button
              key={idx}
              onClick={() => handlePageSelect(idx + 1)}
              className={page === idx + 1 ? 'active' : ''}
            >
              {idx + 1}
            </button>
          ))}
          <button onClick={goToNextPage} disabled={page === totalPages}>Next</button>
        </div>
      )}
    </div>
  );
};
// === end CompletedQuestsPagination ===

// ── REPLACE your old questTemplates with these three arrays ──
const easyQuests = [
  {
    id: 1,
    category: 'Easy Quest',
    title: 'Smile Chain',
    description: 'Make 3 strangers smile today',
    proofType: 'Text / Photo / Video',
    tags: ['Kindness', 'Positivity'],
    reward: { SNV2: 100, XP: 20 }
  },
  {
    id: 2,
    category: 'Easy Quest',
    title: 'Thank You Note',
    description: 'Leave a note of appreciation for someone',
    proofType: 'Photo / Text / Video',
    tags: ['Gratitude', 'Humanity'],
    reward: { SNV2: 100, XP: 20 }
  },
  {
    id: 3,
    category: 'Easy Quest',
    title: 'Hydration Help',
    description: 'Offer water to a delivery person or worker',
    proofType: 'Photo / Text / Video',
    tags: ['Street Help', 'Kindness'],
    reward: { SNV2: 100, XP: 20 }
  },
  {
    id: 4,
    category: 'Easy Quest',
    title: 'Plant Hugger',
    description: 'Water a plant or clean a green space',
    proofType: 'Photo / Video / Text',
    tags: ['Environment', 'Local Impact'],
    reward: { SNV2: 100, XP: 20 }
  },
  {
    id: 5,
    category: 'Easy Quest',
    title: 'Compliment Drop',
    description: 'Compliment 3 people sincerely today',
    proofType: 'Text / Video',
    tags: ['Kindness', 'Positivity'],
    reward: { SNV2: 100, XP: 20 }
  },
  {
    id: 6,
    category: 'Easy Quest',
    title: 'Feed a Street Dog',
    description: 'Feed a stray dog in your neighborhood',
    proofType: 'Photo / Video / Text',
    tags: ['Animals', 'Street Help'],
    reward: { SNV2: 100, XP: 20 }
  },
  {
    id: 7,
    category: 'Easy Quest',
    title: 'Feed a Street Cat',
    description: 'Feed a stray cat and provide fresh water',
    proofType: 'Photo / Video / Text',
    tags: ['Animals', 'Street Help'],
    reward: { SNV2: 100, XP: 20 }
  },
  {
    id: 8,
    category: 'Easy Quest',
    title: 'Small Donation',
    description: 'Donate a small amount to a cause online',
    proofType: 'Text / Screenshot',
    tags: ['Charity', 'Online Action'],
    reward: { SNV2: 100, XP: 20 }
  },
  {
    id: 9,
    category: 'Easy Quest',
    title: 'Help Carry Groceries',
    description: 'Assist someone with their shopping bags',
    proofType: 'Photo / Text / Video',
    tags: ['Community', 'Kindness'],
    reward: { SNV2: 100, XP: 20 }
  },
  {
    id: 10,
    category: 'Easy Quest',
    title: 'Bus Stop Respect',
    description: 'Offer your seat to someone in need',
    proofType: 'Text / Video',
    tags: ['Public Kindness'],
    reward: { SNV2: 100, XP: 20 }
  },
  {
    id: 11,
    category: 'Easy Quest',
    title: 'Trash Toss',
    description: 'Pick up 3 pieces of litter around you',
    proofType: 'Photo / Text / Video',
    tags: ['Environment', 'Daily Help'],
    reward: { SNV2: 100, XP: 20 }
  },
  {
    id: 12,
    category: 'Easy Quest',
    title: 'Lift Someone’s Day',
    description: 'Send an encouraging message to a stranger',
    proofType: 'Screenshot / Text',
    tags: ['Mental Health', 'Positivity'],
    reward: { SNV2: 100, XP: 20 }
  },
  {
    id: 13,
    category: 'Easy Quest',
    title: 'Teach Something',
    description: 'Share one educational fact with someone',
    proofType: 'Text / Video',
    tags: ['Education', 'Share Knowledge'],
    reward: { SNV2: 100, XP: 20 }
  },
  {
    id: 14,
    category: 'Easy Quest',
    title: 'Local Boost',
    description: 'Leave a good review for a local business',
    proofType: 'Screenshot / Text',
    tags: ['Community', 'Support Local'],
    reward: { SNV2: 100, XP: 20 }
  },
  {
    id: 15,
    category: 'Easy Quest',
    title: 'Trash Sort',
    description: 'Properly sort your recycling at home',
    proofType: 'Photo / Text',
    tags: ['Environment', 'Green Habit'],
    reward: { SNV2: 100, XP: 20 }
  }
];

const mediumQuests = [
  {
    id: 16,
    category: 'Medium Quest',
    title: 'Feed a Stray',
    description: 'Feed or help a stray animal today',
    proofType: 'Photo / Video / Text',
    tags: ['Street Help', 'Animals'],
    reward: { SNV2: 125, XP: 40 }
  },
  {
    id: 17,
    category: 'Medium Quest',
    title: 'Local Cleanup',
    description: 'Pick up trash from a park or sidewalk',
    proofType: 'Photo / Video / Text',
    tags: ['Environment', 'Public Space'],
    reward: { SNV2: 125, XP: 40 }
  },
  {
    id: 18,
    category: 'Medium Quest',
    title: 'Help a Senior',
    description: 'Assist an elder with shopping or daily task',
    proofType: 'Text / Photo / Video',
    tags: ['Community', 'Respect'],
    reward: { SNV2: 125, XP: 40 }
  },
  {
    id: 19,
    category: 'Medium Quest',
    title: 'Book Giver',
    description: 'Donate a book to a local box or school',
    proofType: 'Photo / Text / Video',
    tags: ['Education', 'Charity'],
    reward: { SNV2: 125, XP: 40 }
  },
  {
    id: 20,
    category: 'Medium Quest',
    title: 'Public Thank You',
    description: 'Record yourself thanking a public worker',
    proofType: 'Video / Text',
    tags: ['Appreciation', 'Humanity'],
    reward: { SNV2: 125, XP: 40 }
  },
  {
    id: 21,
    category: 'Medium Quest',
    title: 'Community Garden Help',
    description: 'Spend time helping a community garden',
    proofType: 'Photo / Video',
    tags: ['Environment', 'Volunteering'],
    reward: { SNV2: 125, XP: 40 }
  },
  {
    id: 22,
    category: 'Medium Quest',
    title: 'Share a Meal',
    description: 'Share food with someone who needs it',
    proofType: 'Photo / Video / Text',
    tags: ['Kindness', 'Humanity'],
    reward: { SNV2: 125, XP: 40 }
  },
  {
    id: 23,
    category: 'Medium Quest',
    title: 'First Aid Kit',
    description: 'Donate or prepare a basic first aid kit',
    proofType: 'Photo / Text',
    tags: ['Safety', 'Preparedness'],
    reward: { SNV2: 125, XP: 40 }
  },
  {
    id: 24,
    category: 'Medium Quest',
    title: 'Comfort Someone',
    description: 'Spend 15+ min talking to someone who needs support',
    proofType: 'Text / Video',
    tags: ['Mental Health', 'Empathy'],
    reward: { SNV2: 125, XP: 40 }
  },
  {
    id: 25,
    category: 'Medium Quest',
    title: 'Local Shelter Donation',
    description: 'Deliver supplies to a shelter',
    proofType: 'Photo / Video / Text',
    tags: ['NGO', 'Community'],
    reward: { SNV2: 125, XP: 40 }
  },
  {
    id: 26,
    category: 'Medium Quest',
    title: 'Translate for Help',
    description: 'Help someone who doesn’t speak local language',
    proofType: 'Text / Video',
    tags: ['Inclusion', 'Assistance'],
    reward: { SNV2: 125, XP: 40 }
  },
  {
    id: 27,
    category: 'Medium Quest',
    title: 'Promote Awareness',
    description: 'Share an educational message online',
    proofType: 'Screenshot / Text',
    tags: ['Mental Health', 'Awareness'],
    reward: { SNV2: 125, XP: 40 }
  },
  {
    id: 28,
    category: 'Medium Quest',
    title: 'Repair Something',
    description: 'Fix or repurpose a small object instead of discarding it',
    proofType: 'Photo / Video',
    tags: ['Environment', 'Sustainability'],
    reward: { SNV2: 125, XP: 40 }
  },
  {
    id: 29,
    category: 'Medium Quest',
    title: 'Raise a Flag',
    description: 'Report an unsafe condition in public space',
    proofType: 'Text / Photo',
    tags: ['Safety', 'Community'],
    reward: { SNV2: 125, XP: 40 }
  },
  {
    id: 30,
    category: 'Medium Quest',
    title: 'Road Safety',
    description: 'Help someone cross the street safely',
    proofType: 'Photo / Video / Text',
    tags: ['Elderly', 'Public Help'],
    reward: { SNV2: 125, XP: 40 }
  }
];

const hardQuests = [
  {
    id: 31,
    category: 'Hard Quest',
    title: 'Tree Planter',
    description: 'Plant a tree or green object and care for it',
    proofType: 'Photo / Video / Text',
    tags: ['Environment', 'Legacy'],
    reward: { SNV2: 150, XP: 75 }
  },
  {
    id: 32,
    category: 'Hard Quest',
    title: 'Night Shelter Aid',
    description: 'Help or donate to someone sleeping rough',
    proofType: 'Photo / Text / Video',
    tags: ['Street Help', 'Emergency Aid'],
    reward: { SNV2: 150, XP: 75 }
  },
  {
    id: 33,
    category: 'Hard Quest',
    title: '1-Hour Volunteer',
    description: 'Volunteer for at least 1 hour today',
    proofType: 'Photo / Text / Video',
    tags: ['Volunteering', 'NGO'],
    reward: { SNV2: 150, XP: 75 }
  },
  {
    id: 34,
    category: 'Hard Quest',
    title: 'Kindness Campaign',
    description: 'Organize a mini kindness event (any scale)',
    proofType: 'Video / Text / Photo',
    tags: ['Leadership', 'Kindness'],
    reward: { SNV2: 150, XP: 75 }
  },
  {
    id: 35,
    category: 'Hard Quest',
    title: 'Shadow Listener',
    description: 'Listen actively to someone struggling mentally',
    proofType: 'Text / Photo / Video',
    tags: ['Empathy', 'Mental Health'],
    reward: { SNV2: 150, XP: 75 }
  },
  {
    id: 36,
    category: 'Hard Quest',
    title: 'Group Cleanup Leader',
    description: 'Gather at least 2 people and clean a space',
    proofType: 'Photo / Video',
    tags: ['Environment', 'Social Action'],
    reward: { SNV2: 150, XP: 75 }
  },
  {
    id: 37,
    category: 'Hard Quest',
    title: 'Blood Donor',
    description: 'Donate blood or organize donation help',
    proofType: 'Photo / Text / Video',
    tags: ['Health', 'Community'],
    reward: { SNV2: 150, XP: 75 }
  },
  {
    id: 38,
    category: 'Hard Quest',
    title: 'Public Art Support',
    description: 'Contribute or promote local art or culture',
    proofType: 'Photo / Video / Text',
    tags: ['Culture', 'Community'],
    reward: { SNV2: 150, XP: 75 }
  },
  {
    id: 39,
    category: 'Hard Quest',
    title: 'Community Workshop',
    description: 'Host or assist a learning session',
    proofType: 'Photo / Video / Text',
    tags: ['Education', 'Empowerment'],
    reward: { SNV2: 150, XP: 75 }
  },
  {
    id: 40,
    category: 'Hard Quest',
    title: 'Fundraiser Starter',
    description: 'Start a small online or local fundraiser',
    proofType: 'Screenshot / Text / Video',
    tags: ['Charity', 'Action'],
    reward: { SNV2: 150, XP: 75 }
  },
  {
    id: 41,
    category: 'Hard Quest',
    title: 'Long-Term Care',
    description: 'Commit and report weekly action for one month',
    proofType: 'Text / Video',
    tags: ['Responsibility', 'Empathy'],
    reward: { SNV2: 150, XP: 75 }
  },
  {
    id: 42,
    category: 'Hard Quest',
    title: 'Document a Day',
    description: 'Create a photo diary of your impact day',
    proofType: 'Video / Photo',
    tags: ['Awareness', 'Reflection'],
    reward: { SNV2: 150, XP: 75 }
  },
  {
    id: 43,
    category: 'Hard Quest',
    title: 'Join a Drive',
    description: 'Participate in a verified donation campaign',
    proofType: 'Screenshot / Video',
    tags: ['NGO', 'Campaign'],
    reward: { SNV2: 150, XP: 75 }
  },
  {
    id: 44,
    category: 'Hard Quest',
    title: 'Community Planting',
    description: 'Join or lead a park cleaning and planting event',
    proofType: 'Photo / Video / Text',
    tags: ['Community', 'Hard Effort'],
    reward: { SNV2: 150, XP: 75 }
  },
  {
    id: 45,
    category: 'Hard Quest',
    title: 'Major Deed Challenge',
    description: 'Do something unique and large-scale (admin confirms)',
    proofType: 'Video / Text / Photo',
    tags: ['All Tags'],
    reward: { SNV2: 150, XP: 75 }
  }
];

// Optional master array if you need it elsewhere:
// eslint-disable-next-line no-unused-vars
const questTemplates = [...easyQuests, ...mediumQuests, ...hardQuests];

// ── 1) Define your badge milestones ─────────────────────────────
const badgeCatalog = [
  { milestone: 1,   name: 'First Good Deed',      description: 'First step in spreading kindness',         nft: false },
  { milestone: 10,  name: 'Kind Soul',            description: 'Your actions create waves',                nft: false },
  { milestone: 25,  name: 'Ripple Maker',         description: 'A growing force of good',                  nft: false },
  { milestone: 50,  name: 'Virtuous',             description: 'A known presence in your community',       nft: false },
  { milestone: 100, name: 'Deeds Champion',       description: 'Your help is constant and strong',         nft: false },
  { milestone: 250, name: 'Ally of Light',        description: 'A role model for the platform',            nft: false },
  { milestone: 500, name: 'The Peacewalker',      description: 'Nearly a legend',                          nft: false },
  { milestone: 1000,name: 'Angel of the Streets', description: 'A true force of good',                     nft: true  },
  // special “Hard Quest” badge:
  { milestone: 'hard', name: 'True Grit',         description: 'Completed a hard quest challenge',         nft: true  },
];

// ── After your badgeCatalog definition ─────────────────────────
const GOOD_LIST = badgeCatalog.map(b => b.name);
// ── Now GOOD_LIST is an array of all the Good Deeds badge names ──

// Dummy user data simulating a logged-in user (fallback)
const dummyUser = {
  id: 1,
  username: 'Loading...', // This will be updated from backend
  SNV2: 500,
  XP: 30,
  completedQuests: [],
  badges: [],
  badgeReasons: {}, // New field for badge reasons
  // New fields for progress tracking – if not already present, they default here:
  exp: 0,
  level: 1,
  goodDeeds: [],
  isAdmin: false,   // Toggle this to true to simulate admin access
  hasVoted: false,  // Track whether the user has voted for this week
};

// [PATCH G1] Helper to calculate earned Good-Deeds badges
function calculateEarnedGoodDeeds(completedQuests = [], acceptedGoodDeedsCount = 0) {
  const count =
    Number.isFinite(acceptedGoodDeedsCount) && acceptedGoodDeedsCount > 0
      ? acceptedGoodDeedsCount
      : (Array.isArray(completedQuests) ? completedQuests.length : 0);

  const hasHard =
    Array.isArray(completedQuests) &&
    completedQuests.some(q => q.category === 'Hard Quest');

  const milestones = [
    { name: 'First Good Deed', milestone: 1 },
    { name: 'Kind Soul', milestone: 10 },
    { name: 'Ripple Maker', milestone: 25 },
    { name: 'Virtuous', milestone: 50 },
    { name: 'Deeds Champion', milestone: 100 },
    { name: 'Ally of Light', milestone: 250 },
    { name: 'The Peacewalker', milestone: 500 },
    { name: 'Angel of the Streets', milestone: 1000 },
    { name: 'True Grit', milestone: 'hard' },
  ];

  return milestones
    .filter(b =>
      (typeof b.milestone === 'number' && count >= b.milestone) ||
      (b.milestone === 'hard' && hasHard)
    )
    .map(b => b.name);
}

// ── 1) Time-zone helpers ────────────────────────────────────────────────────

// Pulls apart “now” in Europe/Bucharest into year, month, day, hour, min, sec.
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
  const parts = dtf.formatToParts(new Date());
  const obj = {};
  parts.forEach(({ type, value }) => {
    if (type !== 'literal') obj[type] = value;
  });
  return {
    year:   parseInt(obj.year,   10),
    month:  parseInt(obj.month,  10),
    day:    parseInt(obj.day,    10),
    hour:   parseInt(obj.hour,   10),
    minute: parseInt(obj.minute, 10),
    second: parseInt(obj.second, 10)
  };
};

// “YYYY-MM-DD” string in Romania local date
// eslint-disable-next-line no-unused-vars
const getRomaniaDate = () => {
  const { year, month, day } = getRomaniaParts();
  return `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
};

// Day-of-week 0 (Sun) – 6 (Sat) for the Romania local time
const getRomaniaWeekday = () => {
  const { year, month, day, hour, minute, second } = getRomaniaParts();
  // Build a UTC timestamp matching that local time
  const utcTs = Date.UTC(year, month - 1, day, hour, minute, second);
  return new Date(utcTs).getUTCDay();
};

/**
 * Pick the same “random” quest for everyone on a given Romania date.
 */
function pickQuestForRomaniaToday() {
  // 1) build pool by weekday
  const weekday = getRomaniaWeekday(); // 0 = Sun … 6 = Sat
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

// Use a stable key for Approved Images regardless of field name
const getApprovedImgKey = (img) =>
  typeof img === 'string'
    ? img
    : ((img && (
        img.url ||
        img.imageUrl ||
        img.src ||
        img.path ||
        img.filePath ||
        img._id
      )) || '');

const API_BASE = 'http://localhost:5000/api';

const GoodDeeds = () => {
  const [user, setUser] = useState(dummyUser);
  const [suppressed, setSuppressed] = useState([]);
  // ── Load the actual user when the page loads ─────────────────────────
  useEffect(() => {
    const storedId = localStorage.getItem('userId');
    if (!storedId) return;
    fetch(`${API_BASE}/users/${storedId}`)
      .then(r => r.json())
      .then(data => {
        setUser(prev => ({
          ...prev,
          ...data,
          acceptedGoodDeedsCount: data.acceptedGoodDeedsCount || 0,
        }));
        setSuppressed(data.suppressedCategories || []);
      })
      .catch(console.error);
  }, []);
  const [currentQuest, setCurrentQuest] = useState(null);
  const [proof, setProof] = useState(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [approvedImages, setApprovedImages] = useState([]); // Global approved images
  const [pendingImages, setPendingImages] = useState([]);   // Images awaiting admin approval
  const [pendingModalImage, setPendingModalImage] = useState(null); // For full screen modal view

  const navigate = useNavigate();

  const [hasUnclaimedRewards, setHasUnclaimedRewards] = useState(false);

  // ── MISSING STATE HOOKS ──────────────────────────────────────
  // eslint-disable-next-line no-unused-vars
  const [isLoading, setIsLoading]             = useState(true);
  const [claimingRewards, setClaimingRewards] = useState(false);
  const [claimStatus, setClaimStatus]         = useState('');

  // Add state hooks for tracking likes
  const [goodLikes, setGoodLikes] = useState(loadGoodLikes()); // { url: count }
  const [likedSet, setLikedSet]   = useState(new Set());       // Set<url>

  // === gd* isolated comment state ===
  const [gdComments, setGdComments] = useState({});       // url -> [comments]
  const [gdCommentInputs, setGdCommentInputs] = useState({}); // url -> current input string
  // NEW: per-image comment validation error
  const [gdCommentErrors, setGdCommentErrors] = useState({});

  // === gd* handlers ===
  const fetchApprovedComments = useCallback(async (imageUrls = []) => {
    if (!imageUrls || imageUrls.length === 0) return;
    try {
      const responses = await Promise.all(
        imageUrls.map(url =>
          fetch(`${API_BASE}/approved-images/${encodeURIComponent(url)}/comments`).then(res => res.json())
        )
      );

      const newCommentMap = {};
      responses.forEach((data, index) => {
        if (data.comments) {
          newCommentMap[imageUrls[index]] = data.comments;
        }
      });

      setGdComments(prev => ({ ...prev, ...newCommentMap }));
    } catch (error) {
      console.error("Failed to fetch comments:", error);
    }
  }, []);

  const handleGdCommentChange = (imageKey, value) => {
    setGdCommentInputs(prev => ({ ...prev, [imageKey]: value }));
    const res = hasAbusiveLanguage(value);
    const ok  = (typeof res === 'object') ? !!res.ok : !res;
    const hits = (typeof res === 'object' && Array.isArray(res.hits)) ? res.hits : [];
    setGdCommentErrors(prev => ({
      ...prev,
      [imageKey]: ok ? '' : `Offensive/abusive language detected${hits.length ? `: ${hits.slice(0,3).join(', ')}` : ''}`
    }));
  };

  const submitGdComment = async (imageKey) => {
    if (!user || !user.username) {
      alert("You must be logged in to comment.");
      return;
    }
    const text = (gdCommentInputs[imageKey] || '').trim();
    if (!text) return;
    const res = hasAbusiveLanguage(text);
    const ok  = (typeof res === 'object') ? !!res.ok : !res;
    const hits = (typeof res === 'object' && Array.isArray(res.hits)) ? res.hits : [];
    if (!ok) {
      alert(`Your comment contains offensive/abusive language${hits.length ? `: ${hits.join(', ')}` : ''}`);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/approved-images/${encodeURIComponent(imageKey)}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: user.username, text }),
      });
      const data = await res.json();
      if (res.ok && data.comments) {
        setGdComments(prev => ({ ...prev, [imageKey]: data.comments }));
        setGdCommentInputs(prev => ({ ...prev, [imageKey]: '' })); // Clear input
        setGdCommentErrors(prev => ({ ...prev, [imageKey]: '' }));
      } else {
        throw new Error(data.error || 'Failed to post comment');
      }
    } catch (error) {
      console.error("Error posting comment:", error);
      alert(`Error: ${error.message}`);
    }
  };

  const deleteGdComment = async (imageUrl, comment) => {
    if (!user || !user.username || user.username !== comment.username) {
      alert("You can only delete your own comments.");
      return;
    }
    if (!window.confirm("Are you sure you want to delete this comment?")) return;

    try {
      const res = await fetch(`${API_BASE}/approved-images/${encodeURIComponent(imageUrl)}/comments/${comment._id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: user.username }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setGdComments(prev => ({ ...prev, [imageUrl]: data.comments }));
      } else {
        throw new Error(data.error || 'Failed to delete comment');
      }
    } catch (error) {
      console.error("Error deleting comment:", error);
      alert(`Error: ${error.message}`);
    }
  };

  // refresh the per-user liked set when we know the user id
  useEffect(() => {
    if (user._id) setLikedSet(loadUserLikedSet(user._id));
  }, [user._id]);

  // Harden fetchUnclaimedRewards() against errors
  const fetchUnclaimedRewards = async () => {
    if (!user._id) return; // don’t run until we have a real ID
    try {
      const res = await fetch(
        `${API_BASE}/users/${user._id}/check-good-deed-rewards`
      );
      if (!res.ok) {
        console.error('Unclaimed-rewards API returned', res.status);
        setHasUnclaimedRewards(false);
        return;
      }
      const { hasUnclaimedRewards } = await res.json();
      setHasUnclaimedRewards(!!hasUnclaimedRewards);
    } catch (err) {
      console.error('Network error:', err);
      setHasUnclaimedRewards(false);
    }
  };

  // Replace both effects with a single one tied to user._id and fetchUnclaimedRewards
  useEffect(() => {
    if (!user._id) return;
    fetchUnclaimedRewards();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user._id]);

  // >>> NEW: Add state variables for wallet connection
  const [walletConnected, setWalletConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [walletConnectionStatus, setWalletConnectionStatus] = useState('');

  // >>> NEW: Function to update user progress on backend
  // eslint-disable-next-line no-unused-vars
  const updateUserProgress = (newProgress) => {
    const userId = localStorage.getItem('userId');
    fetch(`http://localhost:5000/api/users/${userId}/update-progress`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newProgress)
    })
      .then(res => res.json())
      .then(data => {
        console.log('User progress updated:', data);
      })
      .catch(err => console.error('Error updating user progress:', err));
  };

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

  // NEW: Fetch the logged-in user data
  useEffect(() => {
    const fetchUserData = async () => {
      const userId = localStorage.getItem('userId');
      if (!userId) {
        navigate('/login');
        return;
      }

      try {
        const userRes = await fetch(`http://localhost:5000/api/users/${userId}`);
        if (!userRes.ok) throw new Error('Failed to fetch user data');
        
        const userData = await userRes.json();
        
        setUser(prev => ({
          ...prev,
          username:  userData.username,
          SNV2:      userData.SNV2 || 0,
          XP:        userData.XP   || 0,
          exp:       userData.exp  || 0,
          level:     userData.level|| 1,
          goodDeeds: userData.goodDeeds || [],
          badges:    userData.badges     || [],
          badgeReasons: userData.badgeReasons || {},
          completedQuests: userData.completedQuests || [],
          _id:       userData._id,
          isAdmin:   userData.isAdmin,     // ← add this
          acceptedGoodDeedsCount: userData.acceptedGoodDeedsCount || 0,
        }));
        
        // Also update wallet address if available
        if (userData.walletAddress) {
          setWalletAddress(userData.walletAddress);
          setWalletConnected(true);
          setWalletConnectionStatus(`Connected: ${userData.walletAddress.substring(0, 6)}...`);
        }
        
      } catch (err) {
        console.error("Error fetching user data:", err);
        setError('Could not load user data.');
      } finally {
        setIsLoading(false);
      }
    };

    // Unified init: fetch user, then check for unclaimed rewards
    const init = async () => {
      await fetchUserData();
      fetchUnclaimedRewards();
    };
    init();
  }, [navigate]);

  // ===== ADMIN AUTHENTICATION STATE & FUNCTIONS =====
  const [showAdminInput, setShowAdminInput] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminAccessText, setAdminAccessText] = useState('');
  const [adminCodeInput, setAdminCodeInput] = useState('');
  const [generatedAdminCode, setGeneratedAdminCode] = useState('');
  const [adminVerified, setAdminVerified] = useState(false);

  // Helper function to get the current date string in Romania time
  const getRomaniaDateString = () => {
    return new Date().toLocaleDateString('en-US', { timeZone: 'Europe/Bucharest' });
  };

  useEffect(() => {
    const storedAdminVerified = localStorage.getItem('adminVerified');
    if (storedAdminVerified === 'true') {
      setAdminVerified(true);
    }
  }, []);

  const generateAdminCode = () => {
    const randomString = Math.random().toString(36).substring(2, 8).toUpperCase();
    const today = getRomaniaDateString();
    return `${today}-${randomString}`;
  };

  const expectedAccessText = "try123";

  const handleSendAdminCode = async () => {
    if (!adminEmail) {
      setStatus('Please enter a valid email address for admin access.');
      return;
    }
    if (adminAccessText !== expectedAccessText) {
      setStatus('Access text is incorrect.');
      return;
    }
    const code = generateAdminCode();
    setGeneratedAdminCode(code);
    try {
      const response = await fetch('http://localhost:5000/api/send-admin-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: adminEmail, code: code }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to send admin code.');
      }
      setStatus('Admin code sent to your email.');
    } catch (error) {
      setStatus('Error sending admin code: ' + error.message);
    }
  };

  const handleVerifyAdminCode = () => {
    if (adminCodeInput === generatedAdminCode) {
      setAdminVerified(true);
      localStorage.setItem('adminVerified', 'true');
      setStatus('Admin verified! Access granted.');
      setShowAdminInput(false);
    } else {
      setStatus('Incorrect admin code. Please try again.');
    }
  };

  const openAdminPanel = () => {
    if (user.isAdmin) {
      setShowAdminInput(true); // ← actually show the login form
      setStatus('Enter the admin code sent to your email.');
    } else {
      setStatus('Access denied. Admins only.');
    }
  };

  // Global keydown listener to intercept PrintScreen (not foolproof)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "PrintScreen" || e.keyCode === 44) {
        e.preventDefault();
        alert("Screenshots are disabled!");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Replace the "Load approved images from the global store" effect with this:
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API_BASE}/approved-images?full=1`);
        const items = await res.json(); // [{ url, likes, likedBy, ... }]
        const urls = items.map(i => i.url);
        setApprovedImages(urls);

        // Build like counts from server (fallback to likedBy length if likes missing)
        const counts = {};
        for (const i of items) {
          counts[i.url] = typeof i.likes === 'number'
            ? i.likes
            : Array.isArray(i.likedBy) ? i.likedBy.length : 0;
        }
        setGoodLikes(counts);
        saveGoodLikes(counts);

        // Which of these have I liked?
        if (user._id) {
          const mine = new Set(
            items.filter(i => Array.isArray(i.likedBy) && i.likedBy.map(String).includes(String(user._id)))
                 .map(i => i.url)
          );
          setLikedSet(mine);
          saveUserLikedSet(user._id, mine);
        }

        // cache the urls list (existing behavior)
        localStorage.setItem('approvedImages', JSON.stringify(urls));
      } catch (err) {
        console.error('Error fetching approved images:', err);
        // Fallback to cached urls only (no like counts)
        const stored = localStorage.getItem('approvedImages');
        if (stored) {
          try { setApprovedImages(JSON.parse(stored)); } catch {}
        }
      }
    };
    load();
    // re-run when user id becomes available so likedSet is correct
  }, [user._id]);

  // Call fetchApprovedComments when approvedImages loads
  useEffect(() => {
    if (approvedImages && approvedImages.length > 0) {
      // preload comments using stable keys (not assuming img.url)
      fetchApprovedComments(approvedImages.map(getApprovedImgKey));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [approvedImages]);

  // Persist approved images array to localStorage as a cache
  useEffect(() => {
    const jsonString = JSON.stringify(approvedImages);
    console.log('Saving approvedImages to localStorage:', jsonString);
    const MAX_STORAGE_LENGTH = 5000000;
    if (jsonString.length > MAX_STORAGE_LENGTH) {
      console.warn("approvedImages data is too large, skipping save.");
      return;
    }
    try {
      localStorage.setItem('approvedImages', jsonString);
    } catch (e) {
      console.error('Error saving approvedImages to localStorage', e);
    }
  }, [approvedImages]);

  // Scheduled clearing of approved images at Romania midnight.
  useEffect(() => {
    let timerId;

    const getRomaniaTime = () => {
      return new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Bucharest" }));
    };

    const getTimeUntilRomaniaMidnight = () => {
      const nowRomania = getRomaniaTime();
      const nextMidnightRomania = new Date(nowRomania);
      nextMidnightRomania.setHours(24, 0, 0, 0);
      let delay = nextMidnightRomania.getTime() - nowRomania.getTime();
      if (delay <= 0) delay = 86400000;
      return delay;
    };

    const scheduleDeletion = () => {
      const delay = getTimeUntilRomaniaMidnight();
      console.log("Scheduling approved images deletion in", delay, "ms");
      timerId = setTimeout(() => {
        fetch('http://localhost:5000/api/approved-images', { method: 'DELETE' })
          .then(() => {
            console.log("Global approved images cleared at Romania midnight.");
            setApprovedImages([]);
            localStorage.removeItem('approvedImages');
          })
          .catch(err => console.error('Error clearing global approved images:', err));
        scheduleDeletion();
      }, delay);
    };

    scheduleDeletion();
    return () => clearTimeout(timerId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── 3) On component mount, load or roll ────────────────────────────────────
  useEffect(() => {
    // deterministic “today’s quest” for all users:
    const q = pickQuestForRomaniaToday();
    setCurrentQuest(q);
  }, []);  // ← only runs once, on mount

  // Validate file input
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const fileType = file.type;
      if (fileType.startsWith('image/') || fileType.startsWith('video/')) {
        setProof(file);
        setError('');
      } else {
        setError('Only images and videos are allowed.');
        setProof(null);
      }
    }
  };

  // Upload image file to the server
  const uploadImageToServer = async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('submittedBy', user.username);
    formData.append('goodDeedId', currentQuest.id);
    formData.append('userId', user._id);

    const response = await fetch('http://localhost:5000/api/upload-image', {
      method: 'POST',
      body: formData,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Upload failed');

    // now includes { url, pendingId }
    return { url: data.url, pendingId: data.pendingId || null };
  };

  // Handle proof submission with admin approval for images
  const handleProofSubmission = async () => {
    if (!currentQuest) {
      setStatus('No active quest assigned.');
      return;
    }
    if (!proof) {
      setStatus('Please upload proof before submitting.');
      return;
    }
    if (user.completedQuests.find(q => q.id === currentQuest.id)) {
      setStatus('You have already submitted proof for this quest.');
      return;
    }

    setIsSubmitting(true);
    setStatus('Proof submitted! Awaiting admin approval...');

    // 1) Record the new good-deed in backend (accepted: false, claimed: false)
    const newGoodDeed = { ...currentQuest, accepted: false, claimed: false, questId: currentQuest.id };
    try {
      await fetch(
        `http://localhost:5000/api/users/${user._id}/update-progress`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ goodDeeds: [...user.goodDeeds, newGoodDeed] })
        }
      );
    } catch (error) {
      console.error('Error updating good deeds:', error);
      setStatus('Error submitting proof. Please try again.');
      setIsSubmitting(false);
      return;
    }

    // 2) Upload proof image (if any) and send to pending queue
    if (proof && proof.type.startsWith('image/')) {
      try {
        const { url, pendingId } = await uploadImageToServer(proof);
        setPendingImages(prev => [
          ...prev,
          { id: pendingId, url, submittedBy: user.username, goodDeedId: currentQuest.id, userId: user._id }
        ]);
      } catch (error) {
        console.error('Error uploading image:', error);
        setStatus('Error uploading image. Please try again.');
        setIsSubmitting(false);
        return;
      }
    }

    // Done
    setIsSubmitting(false);
    setProof(null);
    setStatus('Proof submitted! Awaiting admin approval...');
  };

  // ====== NEW USEEFFECT: FETCH SERVER'S PENDING IMAGES IF ADMIN ======
  useEffect(() => {
    if (adminVerified) {
      fetch('http://localhost:5000/api/pending-images')
        .then(res => res.json())
        .then(data => {
          console.log('Fetched pending images from server:', data);
          // Now data should be an array of objects: [{ url, submittedBy }, ...]
          setPendingImages(data);
        })
        .catch(err => console.error('Error fetching pending images:', err));
    }
  }, [adminVerified]);
  // ================================================================

  // >>> NEW: Add a useEffect to check wallet connection on component mount
  useEffect(() => {
    // Reset wallet state on component mount
    setWalletConnected(false);
    setWalletAddress('');
    setWalletConnectionStatus('');
  }, []);

  // >>> NEW: Clean up localStorage on component unmount
  useEffect(() => {
    return () => {
      localStorage.removeItem('hasUnclaimedRewards');
    };
  }, []);

  // >>> NEW: Add the claim rewards function
  const handleClaimRewards = async () => {
    if (!walletAddress) {
      setClaimStatus('Error: Wallet not connected.');
      return;
    }
    setClaimingRewards(true);
    try {
      // PATCH: use correct endpoint for claiming good deed rewards
      const res = await fetch(`${API_BASE}/users/${user._id}/claim-good-deed-rewards`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ walletAddress })
      });
      const data = await res.json();
      if (res.ok) {
        setClaimStatus(`Success! Claimed ${data.rewardAmount} SNV2 and ${data.xpAmount} XP.`);
        setUser(prev => ({
          ...prev,
          SNV2:     (prev.SNV2 || 0) + data.rewardAmount,
          XP:       (prev.XP   || 0) + data.xpAmount,
          acceptedGoodDeedsCount: data.acceptedGoodDeedsCount,
          goodDeeds: prev.goodDeeds.map(d => 
            d.questId === data.questId
              ? { ...d, claimed: true }
              : d
          )
        }));
        // 1) locally hide the button immediately…
        setHasUnclaimedRewards(false);
        // 2) …then double-check with the server so we never get out of sync
        await fetchUnclaimedRewards();
      } else {
        setClaimStatus(data.error || 'Claim failed');
      }
    } catch (err) {
      setClaimStatus('Network error during claim');
    } finally {
      setClaimingRewards(false);
    }
  };

  // >>> NEW: Add a Phantom wallet connection function
  const connectWallet = async () => {
    if (window.solana && window.solana.isPhantom) {
      try {
        const response = await window.solana.connect();
        const publicKey = response.publicKey.toString();
        setWalletAddress(publicKey);
        setWalletConnected(true);
        setWalletConnectionStatus('Wallet connected: ' + publicKey.slice(0, 6) + '...' + publicKey.slice(-4));
        
        // Save wallet address to user's profile
        const updateWallet = async (newAddress) => {
          const res = await fetch(`http://localhost:5000/api/users/${user._id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ walletAddress: newAddress, _id: user._id })
          });
          if (!res.ok) {
            const err = await res.json();
            console.error('Update failed:', err);
            return;
          }
          const data = await res.json();
          console.log('Updated user:', data.user);
          setUser(prevUser => ({ ...prevUser, walletAddress: data.user.walletAddress }));
        };
        
        updateWallet(publicKey);
        localStorage.setItem('walletAddress', publicKey);
      } catch (error) {
        console.error('Error connecting wallet:', error);
        setWalletConnectionStatus('Error connecting wallet');
      }
    } else {
      setWalletConnectionStatus('Phantom Wallet not found. Please install it from https://phantom.app/');
    }
  };

  // Handle community voting
  const handleVote = () => {
    if (user.XP < 50) {
      setStatus('Insufficient XP to vote for the next hard quest.');
      return;
    }
    if (user.hasVoted) {
      setStatus('You have already voted for this week.');
      return;
    }
    setUser(prevUser => ({ ...prevUser, hasVoted: true }));
    setStatus('Thank you for voting for the next hard quest!');
  };

  // Handle admin approval of a pending image
  const handleApproveImage = async (index) => {
    const imageObj = pendingImages[index];
    try {
      // 1) Save the approved image (+ let server clean pending if it can)
      await fetch(`${API_BASE}/approved-images`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url:        imageObj.url,
          userId:     imageObj.userId,
          goodDeedId: imageObj.goodDeedId,
          pendingId:  imageObj.id || null
        })
      });

      // 2) Client-side cleanup: only call DELETE when we actually have a valid id.
      if (imageObj.id) {
        await fetch(`${API_BASE}/pending-images/${imageObj.id}`, { method: 'DELETE' });
      } else {
        // Fallback lookup for legacy rows without ids in state
        const list = await fetch(`${API_BASE}/pending-images`).then(r => r.json());
        const match = list.find(p =>
          p.url === imageObj.url &&
          p.userId === imageObj.userId &&
          p.goodDeedId === imageObj.goodDeedId
        );
        if (match?.id) {
          await fetch(`${API_BASE}/pending-images/${match.id}`, { method: 'DELETE' });
        }
      }

      // 3) Mark the deed accepted
      await fetch(`${API_BASE}/users/${imageObj.userId}/approve-good-deed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goodDeedId: imageObj.goodDeedId })
      });

      // 4) Refresh rewards
      fetchUnclaimedRewards();

      // 5) Local state
      setPendingImages(prev => prev.filter((_, i) => i !== index));
      setApprovedImages(prev => [...prev, imageObj.url]);
      setStatus(`Approved proof from ${imageObj.submittedBy}`);
    } catch (error) {
      console.error('Error approving image:', error);
      setStatus('Error approving image');
    }
  };

  // Handle admin declining a pending image
  const handleDeclineImage = async (index) => {
    const imageObj = pendingImages[index];
    const resp = await fetch(`${API_BASE}/pending-images/${imageObj.id}`, { method: 'DELETE' });
    if (!resp.ok) return;
    setPendingImages(prev => prev.filter((_, i) => i !== index));
  };

  // Add toggle function for liking approved images
  const toggleLikeApproved = async (imgUrl) => {
    if (!imgUrl || !user._id) return;

    const already = likedSet.has(imgUrl);
    const route = already ? '/approved-images/unlike' : '/approved-images/like';

    try {
      const res = await fetch(`${API_BASE}${route}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: imgUrl, userId: user._id }),
      });
      const data = await res.json();
      if (!res.ok) {
        console.error('Like toggle failed:', data?.error || res.status);
        return;
      }

      // Server is source of truth
      setGoodLikes(prev => ({ ...prev, [imgUrl]: data.likes }));
      saveGoodLikes({ ...goodLikes, [imgUrl]: data.likes });

      setLikedSet(prev => {
        const next = new Set(prev);
        if (data.liked) next.add(imgUrl);
        else next.delete(imgUrl);
        saveUserLikedSet(user._id, next);
        return next;
      });
    } catch (e) {
      console.error('Network error toggling like:', e);
    }
  };

  // Handle admin deletion of an approved image (individual delete)
  const handleDeleteApprovedImage = (index) => {
    fetch(`http://localhost:5000/api/approved-images/${index}`, {
      method: 'DELETE',
    })
      .then(res => res.json())
      .then(() => {
        setApprovedImages(prev => prev.filter((_, i) => i !== index));
      })
      .catch(err => console.error('Error deleting approved image:', err));
  };

  // Handle admin deletion of all approved images
  const handleDeleteAllApprovedImages = () => {
    fetch('http://localhost:5000/api/approved-images', {
      method: 'DELETE',
    })
      .then(() => {
        setApprovedImages([]);
        localStorage.removeItem('approvedImages');
      })
      .catch(err => console.error('Error deleting all approved images:', err));
  };

  // Close/navigate back to home page
  const closePage = () => {
    navigate('/');
  };

  const manualBadges = suppressed.includes('goodDeeds')
    ? []
    : (user.badges || []).filter(b => GOOD_LIST.includes(b));

  const earnedBadges = suppressed.includes('goodDeeds')
    ? []
    : calculateEarnedGoodDeeds(
        user.completedQuests,
        Number(user.acceptedGoodDeedsCount || 0)
      );

  const displayBadges = Array.from(new Set([...earnedBadges, ...manualBadges]));

  return (
    <div className="good-page">
      <div className="good-container">
        <span className="close-popup" onClick={closePage} style={{paddingTop: '10px', paddingRight: '10px'}}>
          <span role="img" aria-label="close">❌</span>
        </span>
        <br />

        {/* ADMIN AUTHENTICATION PANEL */}
        {showAdminInput && !adminVerified && (
          <div className="admin-auth">
            <h3>Admin Access</h3>
            <input
              type="email"
              placeholder="Enter admin email"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
            />
            <input
              type="text"
              placeholder="Enter access text"
              value={adminAccessText}
              onChange={(e) => setAdminAccessText(e.target.value)}
            />
            <button onClick={handleSendAdminCode}>Send Code</button>
            {generatedAdminCode && (
              <>
                <input
                  type="text"
                  placeholder="Enter the code you received"
                  value={adminCodeInput}
                  onChange={(e) => setAdminCodeInput(e.target.value)}
                />
                <button onClick={handleVerifyAdminCode}>Verify Code</button>
              </>
            )}
          </div>
        )}

        {adminVerified && (
          <div className="admin-access-granted">
            <h3>Welcome Admin!</h3>
            <p>You are allowed to accept "GOOD DEEDS" and also you are allowed to delete any "GOOD DEEDS"</p>
          </div>
        )}

        <h1>Good Deeds</h1>
        {/* Display the correct logged-in username below the heading */}
        <p style={{ fontWeight: 'bold' }}>Username:<br></br><strong style={{color: '#ffeb3b', fontSize: 'larger'}}>{user.username}</strong></p>
        <p>Complete daily quests to earn rewards and contribute to positive change!</p>
        
        {currentQuest ? (
          <div className="quest-display">
            <h3>Today's Quest: {currentQuest.category} - {currentQuest.description}</h3>
            <p>
              Reward: {currentQuest.reward.SNV2} SNV2 (1.8% burned on transaction) + {currentQuest.reward.XP} XP
              {currentQuest.category === 'Hard' && currentQuest.reward.badge ? ` + ${currentQuest.reward.badge}` : ''}
            </p>
            <div className="countdown">
                Reset in{' '}
                {String(timeLeft.hours).padStart(2,'0')}:
                {String(timeLeft.minutes).padStart(2,'0')}:
                {String(timeLeft.seconds).padStart(2,'0')}
              </div>

            <input 
              className="upload-file"
              type="file"
              accept="image/*,video/*"
              onChange={handleFileChange}
              style={{padding: '2px', height: '30px', justifyContent: 'center', textAlign: 'center', color: '#ffeb3b', backgroundColor: 'rgba(0,0,0,0.8)', borderRadius: '5px', borderBlockColor: '#ffeb3b'}}
            />
            {error && <p className="error-message" style={{ color: 'red' }}>{error}</p>}
            <button onClick={handleProofSubmission} className="btn" disabled={isSubmitting}>
              {isSubmitting ? 'Submitting...' : 'Submit Good Deed Proof'}
            </button>
            {claimStatus && (
              <p style={{ 
                color: claimStatus.includes('Success') ? 'green' : 'red',
                marginTop: '10px'
              }}>
                {claimStatus}
              </p>
            )}
          </div>
        ) : (
          <p>No quest assigned for today.</p>
        )}

        {/* ——— NOW OUTSIDE the currentQuest block: ——— */}
        {hasUnclaimedRewards && (
          <div className="claim-rewards-section">
            <h3 style={{ color: '#ffeb3b' }}>Unclaimed Rewards Available!</h3>
            <p>You have unclaimed rewards from previous good deeds.</p>
            <button
              onClick={handleClaimRewards}
              className="btn"
              disabled={claimingRewards}
            >
              {claimingRewards ? 'Processing...' : 'Claim Rewards'}
            </button>
          </div>
        )}

        <div className="quest-status">
          <h3 style={{ color: '#ffeb3b' }}>Status: {status}</h3>
        </div>

        {/* >>> NEW: Add the wallet connection section */}
        <div className="wallet-section">
          {!walletConnected ? (
            <button onClick={connectWallet} className="btn">
              Connect Phantom Wallet
            </button>
          ) : (
            <p className="wallet-status">{walletConnectionStatus}</p>
          )}
        </div>

        <div className="user-profile">
          <h3 style={{ color: '#ffeb3b' }}>User Dashboard</h3>
          <p style={{ fontSize: '18px', color: '#ffeb3b' }}>Total SNV2: <strong style={{color:'white'}}>{user.SNV2 ? user.SNV2 : "0 SNV2"}</strong></p>
          <p style={{ fontSize: '18px', color: '#ffeb3b' }}>Total XP: <strong style={{color:'white'}}>{user.exp}</strong></p>
          <p style={{ fontSize: '18px', color: '#ffeb3b' }}>Earn EXP: <strong style={{color:'white'}}>{user.exp !== undefined ? user.exp : "No EXP"}</strong></p>
          <p style={{ fontSize: '18px', color: '#ffeb3b' }}>Level: <strong style={{color:'white'}}>{user.level || 1}</strong></p>

          <h4 style={{ color: '#ffeb3b' }}>Achievements & Badges:</h4>
          {displayBadges.length > 0 ? (
            <ul className="badges-list">
              {displayBadges.map((badgeName, i) => {
                // look up full badge metadata so we can show description or NFT icon:
                const b = badgeCatalog.find(x => x.name === badgeName);
                return (
                  <li key={i} className="badge-item">
                    <strong>{b.name}</strong>
                    <em style={{ marginLeft: '8px', fontSize: '0.9em' }}>{b.description}</em>
                    {b.nft && <span style={{ marginLeft: '6px' }}>🎟️ NFT</span>}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p style={{ fontSize: '20px' }}>No badges earned yet.</p>
          )}
          <h4 style={{ color: '#ffeb3b' }}>Completed Quests:</h4>
          {user.completedQuests && Array.isArray(user.completedQuests) && user.completedQuests.length > 0 ? (
            <CompletedQuestsPagination completedQuests={user.completedQuests} />
          ) : (
            <p style={{ fontSize: '18px' }}>No quests completed yet.</p>
          )}
        </div>

        <div className="voting-section">
          <h3 style={{ color: '#ffeb3b' }}>Vote for Next Hard Quest</h3>
          <button onClick={handleVote} className="btn">
            Vote for Next Hard Quest
          </button>
        </div>

        {user.isAdmin && (
          <div className="admin-panel">
            <h3>Admin Control Panel</h3>
            <button onClick={openAdminPanel} className="btn">
              Show Admin Controls
            </button>
          </div>
        )}

        {/* Approved Images Section */}
        <div className="approved-images-container">
          <h2>Approved Images</h2>
          <ApprovedImagesPagination
            approvedImages={approvedImages}
            adminVerified={adminVerified}
            handleDeleteApprovedImage={handleDeleteApprovedImage}
            handleDeleteAllApprovedImages={handleDeleteAllApprovedImages}
            likeCounts={goodLikes}
            isLiked={(url) => likedSet.has(url)}
            onToggleLike={toggleLikeApproved}
            /* NEW, additive-only - comment props */
            commentMap={gdComments}
            commentInputs={gdCommentInputs}
            onCommentChange={handleGdCommentChange}
            onSubmitComment={submitGdComment}
            onDeleteComment={deleteGdComment}
            currentUsername={user?.username}
            commentErrors={gdCommentErrors}
          />
        </div>

        {adminVerified && (
          <div className="pending-images-container">
            <h2>Pending Images for Approval</h2>
            {pendingImages.length === 0 ? (
              <p>No pending proofs yet. Once users submit, their photos will appear here.</p>
            ) : (
              pendingImages.map((imgObj, index) => (
                <div key={index} className="pending-image-item">
                  {/* Use the submittedBy property from the pending image object */}
                  <p>
                    Submitted by: <strong>{imgObj.submittedBy}</strong>
                  </p>
                  <SafeImg
                    src={imgObj.url}
                    alt={`Pending ${index + 1}`}
                    className="thumbnail"
                    style={{ display: 'block', maxWidth: '100%', height: 'auto', borderRadius:'8px' }}
                    onClick={() => setPendingModalImage(imgObj.url)}
                    onContextMenu={(e) => e.preventDefault()}
                    onDragStart={(e) => e.preventDefault()}
                    onError={e => (e.currentTarget.src = FALLBACK)}
                  />
                  <button onClick={() => handleApproveImage(index)} className="btn">
                    Approve
                  </button>
                  <button onClick={() => handleDeclineImage(index)} className="btn">
                    Decline
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* Modal for Pending Images */}
        {pendingModalImage && (
          <div className="fullscreen-modal" onClick={() => setPendingModalImage(null)}>
            <SafeImg 
              src={pendingModalImage} 
              alt="Full screen pending view" 
              style={{ display: 'block', maxWidth: '100%', height: 'auto', borderRadius:'8px' }}
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              onError={e => (e.currentTarget.src = FALLBACK)}
            />
          </div>
        )}
      </div>
    </div>
  );
};

const ApprovedImagesPagination = ({
  approvedImages,
  adminVerified,
  handleDeleteApprovedImage,
  handleDeleteAllApprovedImages,
  likeCounts,
  isLiked,
  onToggleLike,
  /* NEW props (additive) */
  commentMap = {},
  commentInputs = {},
  onCommentChange = () => {},
  onSubmitComment = () => {},
  onDeleteComment = () => {},
  currentUsername = null,
  commentErrors = {},
}) => {
  console.log('ApprovedImagesPagination received:', approvedImages);
  const images = approvedImages || [];
  const imagesPerPage = 10;
  const totalPages = Math.ceil(images.length / imagesPerPage);
  const [currentPage, setCurrentPage] = useState(1);
  const [modalImage, setModalImage] = useState(null);

  if (images.length === 0) {
    return <p>No approved images yet.</p>;
  }

  const indexOfLastImage = currentPage * imagesPerPage;
  const indexOfFirstImage = indexOfLastImage - imagesPerPage;
  const currentImages = images.slice(indexOfFirstImage, indexOfLastImage);

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const goToPrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handlePageSelect = (page) => {
    setCurrentPage(page);
  };

  return (
    <div>
      <div className="images-grid">
        {currentImages.map((item, index) => {
          const url = typeof item === 'string' ? item : (item?.url || '');
          const key = getApprovedImgKey(item);

          const liked = isLiked ? isLiked(url) : false;
          const count = (likeCounts && likeCounts[url]) ? likeCounts[url] : 0;

          return (
            <div key={index} className="image-item">
              <SafeImg
                src={url}
                alt={`Approved ${index + indexOfFirstImage + 1}`}
                className="thumbnail"
                onClick={() => setModalImage(url)}
                onContextMenu={(e) => e.preventDefault()}
                onDragStart={(e) => e.preventDefault()}
                onError={e => (e.currentTarget.src = FALLBACK)}
                style={{ display:'block', maxWidth:'100%', height:'auto', borderRadius:'8px' }}
              />

              {/* Heart like row */}
              <div className="like-row" style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:'6px', marginTop:'6px' }}>
                <button
                  className={`icon-btn heart-btn ${liked ? 'is-active' : ''}`}
                  onClick={() => onToggleLike && onToggleLike(url)}
                  aria-label={liked ? 'Unlike' : 'Like'}
                  title={liked ? 'Unlike' : 'Like'}
                >
                  {liked ? (
                    // filled heart
                    <svg viewBox="0 0 24 24" className="heart-icon" width="24" height="24" aria-hidden="true">
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 6 3.99 4 6.5 4c1.74 0 3.41.81 4.5 2.09C12.59 4.81 14.26 4 16 4c2.51 0 4.5 2 4.5 4.5 0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                        fill="currentColor" stroke="currentColor"/>
                    </svg>
                  ) : (
                    // outline heart
                    <svg viewBox="0 0 24 24" className="heart-icon" width="24" height="24" aria-hidden="true">
                      <path d="M16.5 4c-1.74 0-3.41.81-4.5 2.09C10.91 4.81 9.24 4 7.5 4 5 4 3 6 3 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l.45-.41C17.6 15.36 21 12.28 21 8.5 21 6 19 4 16.5 4z"
                        fill="none" stroke="currentColor" strokeWidth="2"/>
                    </svg>
                  )}
                </button>
                <span className="like-count" style={{ fontSize:'12px', opacity:0.9 }}>
                  {count} {count === 1 ? 'like' : 'likes'}
                </span>
              </div>

              {/* === Comments (matches Confess & Earn) === */}
              <div className="confession-comments" style={{ marginTop: 12 }}>
                <h4 style={{ textAlign: 'center', marginBottom: 8 }}>Comments</h4>

                <input
                  type="text"
                  value={commentInputs[key] || ''}
                  onChange={(e) => onCommentChange(key, e.target.value)}
                  placeholder="Write a comment…"
                  className="input-text"
                  style={{ color: 'white', width: '100%', textAlign: 'center', padding: '10px 12px', borderRadius: 8 }}
                />

                {commentErrors[key] && (
                  <div style={{ color:'#ff3b30', fontSize:12, textAlign:'center', margin:'4px 0 8px' }}>
                    {commentErrors[key]}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'center', margin: '8px 0 10px' }}>
                  <button
                    className="btn"
                    onClick={() => onSubmitComment(key)}
                    disabled={!currentUsername || !!commentErrors[key]}
                    title={!currentUsername ? 'Login to comment' : (commentErrors[key] ? 'Comment contains offensive/abusive language' : 'Post comment')}
                    style={{ width: '100%' }}
                  >
                    POST
                  </button>
                </div>

                <div className="comments-list" style={{ display: 'grid', gap: 6 }}>
                  {(commentMap[key] || []).map((c, i) => (
                    <div key={c._id || `c-${i}`} className="comment-item" style={{ display:'flex', alignItems:'center', justifyContent:'space-between', background:'rgba(255,255,255,0.05)', padding:'6px 8px', borderRadius:6 }}>
                      <span style={{ flex:1, textAlign:'center', marginRight:8 }}>
                        <strong style={{color: '#ffeb3b'}}>{c.username}:</strong> <span style={{fontSize: '15px'}}>{c.text}</span>
                      </span>
                      {c.username === currentUsername && (
                        <button className="comment-delete-btn" onClick={() => onDeleteComment(key, c)} title="Delete">
                          <svg viewBox="0 0 24 24" width="18" height="18" style={{ color:'#ff3b30' }} aria-hidden="true">
                            <path fill="currentColor" d="M9 3h6a1 1 0 0 1 1 1v1h4v2h-1v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7H3V5h4V4a1 1 0 0 1 1-1Zm1 2h4V5h-4Zm-2 6h2v8H8v-8Zm6 0h2v8h-2v-8Z"/>
                          </svg>
                        </button>
                      )}
                    </div>
                  ))}
                  {(!commentMap[key] || commentMap[key].length === 0) && (
                    <div className="comment-item" style={{ opacity: 0.7, textAlign: 'center' }}>No comments yet.</div>
                  )}
                </div>
              </div>

              {adminVerified && (
                <button onClick={() => handleDeleteApprovedImage(index + indexOfFirstImage)} className="btn">
                  Delete Your Image
                </button>
              )}
            </div>
          );
        })}
      </div>
      <div className="pagination">
        <button onClick={goToPrevPage} disabled={currentPage === 1}>Prev</button>
        {[...Array(totalPages)].map((_, idx) => (
          <button
            key={idx}
            onClick={() => handlePageSelect(idx + 1)}
            className={currentPage === idx + 1 ? 'active' : ''}
          >
            {idx + 1}
          </button>
        ))}
        <button onClick={goToNextPage} disabled={currentPage === totalPages}>Next</button>
      </div>
      {adminVerified && (
        <div className="admin-approved-controls">
          <button onClick={handleDeleteAllApprovedImages} className="btn">
            Delete All Approved Images
          </button>
        </div>
      )}
      {modalImage && (
        <div className="fullscreen-modal" onClick={() => setModalImage(null)}>
          <SafeImg 
            src={modalImage} 
            alt="Full screen view" 
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            onError={e => (e.currentTarget.src = FALLBACK)}
            style={{ display:'block', maxWidth:'100%', height:'auto', borderRadius:'8px' }}
          />
        </div>
      )}
    </div>
  );
};

export { easyQuests, mediumQuests, hardQuests, CompletedQuestsPagination };
export default GoodDeeds;
