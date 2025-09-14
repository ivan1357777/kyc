import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './profile.css';
import {
  connection,
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
  getNFTMintProgram,
} from "../../utils/solana.js";
import { Keypair, Transaction, SystemProgram, SYSVAR_RENT_PUBKEY, PublicKey } from "@solana/web3.js";
import {
  getAssociatedTokenAddress,
  MINT_SIZE,
  createInitializeMintInstruction,
  createAssociatedTokenAccountInstruction,
} from "@solana/spl-token";
// eslint-disable-next-line no-unused-vars
import { fetchSNV2Balance } from "../../utils/tokenBalance";
// eslint-disable-next-line
import SafeImg from '../../utils/SafeImg';

// ─── Public URL base for loading /public assets ────────
const PUBLIC = process.env.PUBLIC_URL || '';

// SNV2 token mint address
const SNV2_MINT = "4nM4vQGczETsWZBPX6VhymkvKZKqNJZybjbGS7YqsLVb";
// eslint-disable-next-line no-unused-vars
const NFT_MINT = "7J5uSpYgMy7uYbUYgdEocd5Grc5TiBytDqgeFujPsrGc";

// eslint-disable-next-line no-unused-vars
const countries = [
  "Afghanistan",
  "Albania",
  "Algeria",
  "Andorra",
  "Angola",
  "Antigua and Barbuda",
  "Argentina",
  "Armenia",
  "Australia",
  "Austria",
  "Azerbaijan",
  "Bahamas",
  "Bahrain",
  "Bangladesh",
  "Barbados",
  "Belarus",
  "Belgium",
  "Belize",
  "Benin",
  "Bhutan",
  "Bolivia",
  "Bosnia and Herzegovina",
  "Botswana",
  "Brazil",
  "Brunei",
  "Bulgaria",
  "Burkina Faso",
  "Burundi",
  "Cabo Verde",
  "Cambodia",
  "Cameroon",
  "Canada",
  "Central African Republic",
  "Chad",
  "Chile",
  "China",
  "Colombia",
  "Comoros",
  "Congo (Congo-Brazzaville)",
  "Costa Rica",
  "Croatia",
  "Cuba",
  "Cyprus",
  "Czech Republic (Czechia)",
  "Democratic Republic of the Congo",
  "Denmark",
  "Djibouti",
  "Dominica",
  "Dominican Republic",
  "Ecuador",
  "Egypt",
  "El Salvador",
  "Equatorial Guinea",
  "Eritrea",
  "Estonia",
  "Eswatini (fmr. \"Swaziland\")",
  "Ethiopia",
  "Fiji",
  "Finland",
  "France",
  "Gabon",
  "Gambia",
  "Georgia",
  "Germany",
  "Ghana",
  "Greece",
  "Grenada",
  "Guatemala",
  "Guinea",
  "Guinea-Bissau",
  "Guyana",
  "Haiti",
  "Holy See",
  "Honduras",
  "Hungary",
  "Iceland",
  "India",
  "Indonesia",
  "Iran",
  "Iraq",
  "Ireland",
  "Israel",
  "Italy",
  "Jamaica",
  "Japan",
  "Jordan",
  "Kazakhstan",
  "Kenya",
  "Kiribati",
  "Kuwait",
  "Kyrgyzstan",
  "Laos",
  "Latvia",
  "Lebanon",
  "Lesotho",
  "Liberia",
  "Libya",
  "Liechtenstein",
  "Lithuania",
  "Luxembourg",
  "Madagascar",
  "Malawi",
  "Malaysia",
  "Maldives",
  "Mali",
  "Malta",
  "Marshall Islands",
  "Mauritania",
  "Mauritius",
  "Mexico",
  "Micronesia",
  "Moldova",
  "Monaco",
  "Mongolia",
  "Montenegro",
  "Morocco",
  "Mozambique",
  "Myanmar (formerly Burma)",
  "Namibia",
  "Nauru",
  "Nepal",
  "Netherlands",
  "New Zealand",
  "Nicaragua",
  "Niger",
  "Nigeria",
  "North Korea",
  "North Macedonia",
  "Norway",
  "Oman",
  "Pakistan",
  "Palau",
  "Palestine State",
  "Panama",
  "Papua New Guinea",
  "Paraguay",
  "Peru",
  "Philippines",
  "Poland",
  "Portugal",
  "Qatar",
  "Romania",
  "Russia",
  "Rwanda",
  "Saint Kitts and Nevis",
  "Saint Lucia",
  "Saint Vincent and the Grenadines",
  "Samoa",
  "San Marino",
  "Sao Tome and Principe",
  "Saudi Arabia",
  "Senegal",
  "Serbia",
  "Seychelles",
  "Sierra Leone",
  "Singapore",
  "Slovakia",
  "Slovenia",
  "Solomon Islands",
  "Somalia",
  "South Africa",
  "South Korea",
  "South Sudan",
  "Spain",
  "Sri Lanka",
  "Sudan",
  "Suriname",
  "Sweden",
  "Switzerland",
  "Syria",
  "Tajikistan",
  "Tanzania",
  "Thailand",
  "Timor-Leste",
  "Togo",
  "Tonga",
  "Trinidad and Tobago",
  "Tunisia",
  "Turkey",
  "Turkmenistan",
  "Tuvalu",
  "Uganda",
  "Ukraine",
  "United Arab Emirates",
  "United Kingdom",
  "United States of America",
  "Uruguay",
  "Uzbekistan",
  "Vanuatu",
  "Venezuela",
  "Vietnam",
  "Yemen",
  "Zambia",
  "Zimbabwe"
];

const countryCodes = [
  { name: "Afghanistan", dial_code: "+93", code: "AF" },
  { name: "Albania", dial_code: "+355", code: "AL" },
  { name: "Algeria", dial_code: "+213", code: "DZ" },
  { name: "Andorra", dial_code: "+376", code: "AD" },
  { name: "Angola", dial_code: "+244", code: "AO" },
  { name: "Antigua and Barbuda", dial_code: "+1-268", code: "AG" },
  { name: "Argentina", dial_code: "+54", code: "AR" },
  { name: "Armenia", dial_code: "+374", code: "AM" },
  { name: "Australia", dial_code: "+61", code: "AU" },
  { name: "Austria", dial_code: "+43", code: "AT" },
  { name: "Azerbaijan", dial_code: "+994", code: "AZ" },
  { name: "Bahamas", dial_code: "+1-242", code: "BS" },
  { name: "Bahrain", dial_code: "+973", code: "BH" },
  { name: "Bangladesh", dial_code: "+880", code: "BD" },
  { name: "Barbados", dial_code: "+1-246", code: "BB" },
  { name: "Belarus", dial_code: "+375", code: "BY" },
  { name: "Belgium", dial_code: "+32", code: "BE" },
  { name: "Belize", dial_code: "+501", code: "BZ" },
  { name: "Benin", dial_code: "+229", code: "BJ" },
  { name: "Bhutan", dial_code: "+975", code: "BT" },
  { name: "Bolivia", dial_code: "+591", code: "BO" },
  { name: "Bosnia and Herzegovina", dial_code: "+387", code: "BA" },
  { name: "Botswana", dial_code: "+267", code: "BW" },
  { name: "Brazil", dial_code: "+55", code: "BR" },
  { name: "Brunei", dial_code: "+673", code: "BN" },
  { name: "Bulgaria", dial_code: "+359", code: "BG" },
  { name: "Burkina Faso", dial_code: "+226", code: "BF" },
  { name: "Burundi", dial_code: "+257", code: "BI" },
  { name: "Cabo Verde", dial_code: "+238", code: "CV" },
  { name: "Cambodia", dial_code: "+855", code: "KH" },
  { name: "Cameroon", dial_code: "+237", code: "CM" },
  { name: "Canada", dial_code: "+1", code: "CA" },
  { name: "Central African Republic", dial_code: "+236", code: "CF" },
  { name: "Chad", dial_code: "+235", code: "TD" },
  { name: "Chile", dial_code: "+56", code: "CL" },
  { name: "China", dial_code: "+86", code: "CN" },
  { name: "Colombia", dial_code: "+57", code: "CO" },
  { name: "Comoros", dial_code: "+269", code: "KM" },
  { name: "Congo (Congo-Brazzaville)", dial_code: "+242", code: "CG" },
  { name: "Costa Rica", dial_code: "+506", code: "CR" },
  { name: "Croatia", dial_code: "+385", code: "HR" },
  { name: "Cuba", dial_code: "+53", code: "CU" },
  { name: "Cyprus", dial_code: "+357", code: "CY" },
  { name: "Czech Republic (Czechia)", dial_code: "+420", code: "CZ" },
  { name: "Democratic Republic of the Congo", dial_code: "+243", code: "CD" },
  { name: "Denmark", dial_code: "+45", code: "DK" },
  { name: "Djibouti", dial_code: "+253", code: "DJ" },
  { name: "Dominica", dial_code: "+1-767", code: "DM" },
  { name: "Dominican Republic", dial_code: "+1-809", code: "DO" },
  { name: "Ecuador", dial_code: "+593", code: "EC" },
  { name: "Egypt", dial_code: "+20", code: "EG" },
  { name: "El Salvador", dial_code: "+503", code: "SV" },
  { name: "Equatorial Guinea", dial_code: "+240", code: "GQ" },
  { name: "Eritrea", dial_code: "+291", code: "ER" },
  { name: "Estonia", dial_code: "+372", code: "EE" },
  { name: "Eswatini (Swaziland)", dial_code: "+268", code: "SZ" },
  { name: "Ethiopia", dial_code: "+251", code: "ET" },
  { name: "Fiji", dial_code: "+679", code: "FJ" },
  { name: "Finland", dial_code: "+358", code: "FI" },
  { name: "France", dial_code: "+33", code: "FR" },
  { name: "Gabon", dial_code: "+241", code: "GA" },
  { name: "Gambia", dial_code: "+220", code: "GM" },
  { name: "Georgia", dial_code: "+995", code: "GE" },
  { name: "Germany", dial_code: "+49", code: "DE" },
  { name: "Ghana", dial_code: "+233", code: "GH" },
  { name: "Greece", dial_code: "+30", code: "GR" },
  { name: "Grenada", dial_code: "+1-473", code: "GD" },
  { name: "Guatemala", dial_code: "+502", code: "GT" },
  { name: "Guinea", dial_code: "+224", code: "GN" },
  { name: "Guinea-Bissau", dial_code: "+245", code: "GW" },
  { name: "Guyana", dial_code: "+592", code: "GY" },
  { name: "Haiti", dial_code: "+509", code: "HT" },
  { name: "Holy See", dial_code: "+379", code: "VA" },
  { name: "Honduras", dial_code: "+504", code: "HN" },
  { name: "Hungary", dial_code: "+36", code: "HU" },
  { name: "Iceland", dial_code: "+354", code: "IS" },
  { name: "India", dial_code: "+91", code: "IN" },
  { name: "Indonesia", dial_code: "+62", code: "ID" },
  { name: "Iran", dial_code: "+98", code: "IR" },
  { name: "Iraq", dial_code: "+964", code: "IQ" },
  { name: "Ireland", dial_code: "+353", code: "IE" },
  { name: "Israel", dial_code: "+972", code: "IL" },
  { name: "Italy", dial_code: "+39", code: "IT" },
  { name: "Jamaica", dial_code: "+1-876", code: "JM" },
  { name: "Japan", dial_code: "+81", code: "JP" },
  { name: "Jordan", dial_code: "+962", code: "JO" },
  { name: "Kazakhstan", dial_code: "+7", code: "KZ" },
  { name: "Kenya", dial_code: "+254", code: "KE" },
  { name: "Kiribati", dial_code: "+686", code: "KI" },
  { name: "Kuwait", dial_code: "+965", code: "KW" },
  { name: "Kyrgyzstan", dial_code: "+996", code: "KG" },
  { name: "Laos", dial_code: "+856", code: "LA" },
  { name: "Latvia", dial_code: "+371", code: "LV" },
  { name: "Lebanon", dial_code: "+961", code: "LB" },
  { name: "Lesotho", dial_code: "+266", code: "LS" },
  { name: "Liberia", dial_code: "+231", code: "LR" },
  { name: "Libya", dial_code: "+218", code: "LY" },
  { name: "Liechtenstein", dial_code: "+423", code: "LI" },
  { name: "Lithuania", dial_code: "+370", code: "LT" },
  { name: "Luxembourg", dial_code: "+352", code: "LU" },
  { name: "Madagascar", dial_code: "+261", code: "MG" },
  { name: "Malawi", dial_code: "+265", code: "MW" },
  { name: "Malaysia", dial_code: "+60", code: "MY" },
  { name: "Maldives", dial_code: "+960", code: "MV" },
  { name: "Mali", dial_code: "+223", code: "ML" },
  { name: "Malta", dial_code: "+356", code: "MT" },
  { name: "Marshall Islands", dial_code: "+692", code: "MH" },
  { name: "Mauritania", dial_code: "+222", code: "MR" },
  { name: "Mauritius", dial_code: "+230", code: "MU" },
  { name: "Mexico", dial_code: "+52", code: "MX" },
  { name: "Micronesia", dial_code: "+691", code: "FM" },
  { name: "Moldova", dial_code: "+373", code: "MD" },
  { name: "Monaco", dial_code: "+377", code: "MC" },
  { name: "Mongolia", dial_code: "+976", code: "MN" },
  { name: "Montenegro", dial_code: "+382", code: "ME" },
  { name: "Morocco", dial_code: "+212", code: "MA" },
  { name: "Mozambique", dial_code: "+258", code: "MZ" },
  { name: "Myanmar (Burma)", dial_code: "+95", code: "MM" },
  { name: "Namibia", dial_code: "+264", code: "NA" },
  { name: "Nauru", dial_code: "+674", code: "NR" },
  { name: "Nepal", dial_code: "+977", code: "NP" },
  { name: "Netherlands", dial_code: "+31", code: "NL" },
  { name: "New Zealand", dial_code: "+64", code: "NZ" },
  { name: "Nicaragua", dial_code: "+505", code: "NI" },
  { name: "Niger", dial_code: "+227", code: "NE" },
  { name: "Nigeria", dial_code: "+234", code: "NG" },
  { name: "North Korea", dial_code: "+850", code: "KP" },
  { name: "North Macedonia", dial_code: "+389", code: "MK" },
  { name: "Norway", dial_code: "+47", code: "NO" },
  { name: "Oman", dial_code: "+968", code: "OM" },
  { name: "Pakistan", dial_code: "+92", code: "PK" },
  { name: "Palau", dial_code: "+680", code: "PW" },
  { name: "Palestine State", dial_code: "+970", code: "PS" },
  { name: "Panama", dial_code: "+507", code: "PA" },
  { name: "Papua New Guinea", dial_code: "+675", code: "PG" },
  { name: "Paraguay", dial_code: "+595", code: "PY" },
  { name: "Peru", dial_code: "+51", code: "PE" },
  { name: "Philippines", dial_code: "+63", code: "PH" },
  { name: "Poland", dial_code: "+48", code: "PL" },
  { name: "Portugal", dial_code: "+351", code: "PT" },
  { name: "Qatar", dial_code: "+974", code: "QA" },
  { name: "Romania", dial_code: "+40", code: "RO" },
  { name: "Russia", dial_code: "+7", code: "RU" },
  { name: "Rwanda", dial_code: "+250", code: "RW" },
  { name: "Saint Kitts and Nevis", dial_code: "+1-869", code: "KN" },
  { name: "Saint Lucia", dial_code: "+1-758", code: "LC" },
  { name: "Saint Vincent and the Grenadines", dial_code: "+1-784", code: "VC" },
  { name: "Samoa", dial_code: "+685", code: "WS" },
  { name: "San Marino", dial_code: "+378", code: "SM" },
  { name: "Sao Tome and Principe", dial_code: "+239", code: "ST" },
  { name: "Saudi Arabia", dial_code: "+966", code: "SA" },
  { name: "Senegal", dial_code: "+221", code: "SN" },
  { name: "Serbia", dial_code: "+381", code: "RS" },
  { name: "Seychelles", dial_code: "+248", code: "SC" },
  { name: "Sierra Leone", dial_code: "+232", code: "SL" },
  { name: "Singapore", dial_code: "+65", code: "SG" },
  { name: "Slovakia", dial_code: "+421", code: "SK" },
  { name: "Slovenia", dial_code: "+386", code: "SI" },
  { name: "Solomon Islands", dial_code: "+677", code: "SB" },
  { name: "Somalia", dial_code: "+252", code: "SO" },
  { name: "South Africa", dial_code: "+27", code: "ZA" },
  { name: "South Korea", dial_code: "+82", code: "KR" },
  { name: "South Sudan", dial_code: "+211", code: "SS" },
  { name: "Spain", dial_code: "+34", code: "ES" },
  { name: "Sri Lanka", dial_code: "+94", code: "LK" },
  { name: "Sudan", dial_code: "+249", code: "SD" },
  { name: "Suriname", dial_code: "+597", code: "SR" },
  { name: "Sweden", dial_code: "+46", code: "SE" },
  { name: "Switzerland", dial_code: "+41", code: "CH" },
  { name: "Syria", dial_code: "+963", code: "SY" },
  { name: "Tajikistan", dial_code: "+992", code: "TJ" },
  { name: "Tanzania", dial_code: "+255", code: "TZ" },
  { name: "Thailand", dial_code: "+66", code: "TH" },
  { name: "Timor-Leste", dial_code: "+670", code: "TL" },
  { name: "Togo", dial_code: "+228", code: "TG" },
  { name: "Tonga", dial_code: "+676", code: "TO" },
  { name: "Trinidad and Tobago", dial_code: "+1-868", code: "TT" },
  { name: "Tunisia", dial_code: "+216", code: "TN" },
  { name: "Turkey", dial_code: "+90", code: "TR" },
  { name: "Turkmenistan", dial_code: "+993", code: "TM" },
  { name: "Tuvalu", dial_code: "+688", code: "TV" },
  { name: "Uganda", dial_code: "+256", code: "UG" },
  { name: "Ukraine", dial_code: "+380", code: "UA" },
  { name: "United Arab Emirates", dial_code: "+971", code: "AE" },
  { name: "United Kingdom", dial_code: "+44", code: "GB" },
  { name: "United States of America", dial_code: "+1", code: "US" },
  { name: "Uruguay", dial_code: "+598", code: "UY" },
  { name: "Uzbekistan", dial_code: "+998", code: "UZ" },
  { name: "Vanuatu", dial_code: "+678", code: "VU" },
  { name: "Venezuela", dial_code: "+58", code: "VE" },
  { name: "Vietnam", dial_code: "+84", code: "VN" },
  { name: "Yemen", dial_code: "+967", code: "YE" },
  { name: "Zambia", dial_code: "+260", code: "ZM" },
  { name: "Zimbabwe", dial_code: "+263", code: "ZW" }
];

// ── Good Deeds badge milestones ───────────────────────────────
const badgeCatalog = [
  { milestone: 1,    name: 'First Good Deed',      description: 'First step in spreading kindness',        nft: false },
  { milestone: 10,   name: 'Kind Soul',            description: 'Your actions create waves',               nft: false },
  { milestone: 25,   name: 'Ripple Maker',         description: 'A growing force of good',                 nft: false },
  { milestone: 50,   name: 'Virtuous',             description: 'A known presence in your community',       nft: false },
  { milestone: 100,  name: 'Deeds Champion',       description: 'Your help is constant and strong',        nft: false },
  { milestone: 250,  name: 'Ally of Light',        description: 'A role model for the platform',            nft: false },
  { milestone: 500,  name: 'The Peacewalker',      description: 'Nearly a legend',                          nft: false },
  { milestone: 1000, name: 'Angel of the Streets', description: 'A true force of good',                     nft: true  },
  { milestone: 'hard', name: 'True Grit',         description: 'Completed a hard quest challenge',         nft: true  },
];

const cryptoInvestorBadges = [
  {
    id: 1,
    name: 'Early Flame',
    icon: PUBLIC + '/icon/icon-early-flame-transparent.png',
    description: 'Joined when it all began',
    nft: false
  },
  {
    id: 2,
    name: 'Steady Holder',
    icon: PUBLIC + '/icon/icon-steady-holder-transparent.png',
    description: 'You believe and hold',
    nft: false
  },
  {
    id: 3,
    name: 'Faithful HODLer',
    icon: PUBLIC + '/icon/icon-faithful-hodler-transparent.png',
    description: 'Staying strong through the noise',
    nft: false
  },
  {
    id: 4,
    name: 'Resilient Rock',
    icon: PUBLIC + '/icon/icon-resilient-rock-transparent.png',
    description: "You've held through time",
    nft: false
  },
  {
    id: 5,
    name: 'Chain Contributor',
    icon: PUBLIC + '/icon/icon-chain-contributor-transparent.png',
    description: 'Contributed to the network',
    nft: false
  },
  {
    id: 6,
    name: 'Ecosystem Guardian',
    icon: PUBLIC + '/icon/icon-ecosystem-guardian-transparent.png',
    description: 'Supported stability or voted',
    nft: false
  },
  {
    id: 7,
    name: 'Whale Spirit',
    icon: PUBLIC + '/icon/icon-whale-spirit-transparent.png',
    description: 'Silent strength in numbers',
    nft: true
  },
  {
    id: 8,
    name: 'Legacy Holder',
    icon: PUBLIC + '/icon/icon-legacy-holder-transparent.png',
    description: 'A foundational piece of our economy',
    nft: false  // set to true if you plan an NFT drop for this tier
  }
];

const GOOD_LIST = badgeCatalog
  .map(b => b.name)
  .filter(name => badgeCatalog.find(x => x.name === name && typeof x.milestone === 'number'));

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

const CRYPTO_LIST = cryptoInvestorBadges.map(b => b.name);

// eslint-disable-next-line no-unused-vars
function findCategoryFor(name) {
  const map = { goodDeeds: GOOD_LIST, confession: CONFESSION_LIST, nft: CRYPTO_LIST };
  return Object.entries(map).find(([k, arr]) => arr.includes(name))?.[0];
}

const Profile = () => {
  // Basic profile states
  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePictureFile, setProfilePictureFile] = useState(null);
  const [walletAddress, setWalletAddress] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneCountryCode, setPhoneCountryCode] = useState('');
  const [isAdult, setIsAdult] = useState(false);
  const [notifyQuestUpdates, setNotifyQuestUpdates] = useState(true);
  const [notifyRewardAlerts, setNotifyRewardAlerts] = useState(true);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  // eslint-disable-next-line no-unused-vars
  const [dbBalance, setDbBalance] = useState(0);
  const [onChainBalance, setOnChainBalance] = useState(0);

  const [isAdmin, setIsAdmin] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [uiMessage, setUiMessage] = useState("");
  const [hasMinted, setHasMinted] = useState(false);

  // ─── Confession NFT minting state ─────────────────────────
  const [confessionUiMessage, setConfessionUiMessage] = useState("");
  const [isConfessionLoading, setIsConfessionLoading] = useState(false);

  useEffect(() => {
    // Read the admin flag you already set in localStorage on admin login
    const stored = localStorage.getItem('adminVerified');
    setIsAdmin(stored === 'true');
  }, []);

  const [showResetForm, setShowResetForm] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetStatus, setResetStatus] = useState('');

  // eslint-disable-next-line no-unused-vars
  const [earnedBadges, setEarnedBadges] = useState([]);

  const [snv2Balance, setSnv2Balance] = useState(0);

  // New: state for earned crypto badges
  const [earnedCryptoBadges, setEarnedCryptoBadges] = useState([]);

  // Add new states for referral system
  const [referralCode, setReferralCode] = useState('');
  // eslint-disable-next-line no-unused-vars
  const [referralStatus, setReferralStatus] = useState('');
  const [referralRewards, setReferralRewards] = useState(0);
  const [showClaimButton, setShowClaimButton] = useState(false);
  const [claimStatus, setClaimStatus] = useState('');

  // eslint-disable-next-line no-unused-vars
  const [hasUnclaimedReward, setHasUnclaimedReward] = useState(false);

  const userId = user ? (user.id || user._id) : null;

  const [userProfile, setUserProfile] = useState({ badges: [], badgeReasons: {} });
  const [userBadges, setUserBadges] = useState([]);
  const storedUserId = localStorage.getItem('userId');

  const fetchCombinedBalance = async (walletAddress) => {
    if (!walletAddress) return 0;

    try {
      const mintPubkey = new PublicKey(SNV2_MINT);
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

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const storedUserId = localStorage.getItem('userId');
        
        if (!storedUserId) {
          console.log('No userId in localStorage, redirecting to login');
          navigate('/login');
          return;
        }

        console.log('Fetching user data for ID:', storedUserId);
        const response = await fetch(`http://localhost:5000/api/users/${storedUserId}`);
        
        if (!response.ok) {
          const errorData = await response.json();
          console.error('Server error:', errorData);
          
          if (response.status === 404) {
            localStorage.removeItem('userId');
            setError('Your session has expired. Please log in again.');
            navigate('/login');
            return;
          }
          
          throw new Error(errorData.error || 'Failed to fetch user data');
        }

        const currentUser = await response.json();
        console.log('User data fetched successfully');
        setUser(currentUser);
        setReferralCode(currentUser.referralCode || '');
        setWalletAddress(currentUser.walletAddress || ''); // ← pull from fetched user
        setError(null);
      } catch (error) {
        console.error('Error fetching user data:', error);
        setError(error.message);
        if (error.message.includes('expired') || error.message.includes('invalid')) {
          navigate('/login');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [navigate]);

  useEffect(() => {
    if (user) {
      setWalletAddress(user.walletAddress || '');
      setCountry(user.country || '');
      setCity(user.city || '');
      setPhoneNumber(user.phoneNumber || '');
      setPhoneCountryCode(user.phoneCountryCode || '');
      setIsAdult(user.isAdult || false);
      if (user.profilePicture) {
        setProfilePicture(user.profilePicture);
      }
    }
  }, [user]);

  useEffect(() => {
    if (user?.hasMintedNFT) {
      setHasMinted(true);
    }
  }, [user?.hasMintedNFT]);

  useEffect(() => {
    const loadBalance = async () => {
      const balance = await fetchCombinedBalance(walletAddress);
      setSnv2Balance(balance);
    };
    loadBalance();
  }, [walletAddress]);

  // New: compute crypto investor badges based on balance, rank, purchase date
  useEffect(() => {
    console.log("🔍 snv2Balance is now", snv2Balance);
    if (!user) {
      console.log("👤 user not loaded yet, skipping investor badges");
      return;
    }
    const badges = [];

    // 1) Buy in presale
    if (snv2Balance > 0) {
      badges.push('Early Flame');
    }

    // 2) Hold 10,000+
    if (snv2Balance >= 10_000) {
      badges.push('Steady Holder');
    }

    // 3) Hold 50,000+
    if (snv2Balance >= 50_000) {
      badges.push('Faithful HODLer');
    }

    // 4) Hold 100,000+ for 6 months
    if (user.snv2PurchaseDate) {
      const purchased = new Date(user.snv2PurchaseDate);
      const now = new Date();
      const monthsHeld =
        (now.getFullYear() - purchased.getFullYear()) * 12 +
        (now.getMonth() - purchased.getMonth());
      if (snv2Balance >= 100_000 && monthsHeld >= 6) {
        badges.push('Resilient Rock');
      }
    }

    // 5) Stake (future)
    if (user.hasStaked) {
      badges.push('Chain Contributor');
    }

    // 6) LP / Governance (future)
    if (user.hasVoted) {
      badges.push('Ecosystem Guardian');
    }

    // 7) Hold 500,000+ for 1 year → NFT
    if (snv2Balance >= 500_000) {
      badges.push('Whale Spirit');
    }

    // 8) Hold 1,000,000+ for 2 years → NFT
    if (snv2Balance >= 1_000_000) {
      badges.push('Legacy Holder');
    }

    console.log("✅ earnedCryptoBadges:", badges);
    setEarnedCryptoBadges(badges);
  }, [snv2Balance, user]);

  useEffect(() => {
    if (userId) {
      async function fetchReferralRewards() {
        try {
          const response = await fetch(`http://localhost:5000/api/users/${userId}/referral-rewards`);
          if (response.ok) {
            const data = await response.json();
            setReferralRewards(data.referralRewards || 0);
          }
        } catch (error) {
          console.error('Error fetching referral rewards:', error);
        }
      }
      fetchReferralRewards();
    }
  }, [userId]);

  // Update the rewards check effect
  useEffect(() => {
    const checkRewards = async () => {
      if (userId) {
        try {
          console.log('🔍 Checking rewards for user ID:', userId);
          const response = await fetch(`http://localhost:5000/api/users/${userId}/check-rewards`);
          
          if (response.ok) {
            const data = await response.json();
            console.log('📝 Rewards check response:', data);
            
            // Only show claim button if user was referred
            const shouldShowButton = data.hasUnclaimedReferralReward && data.wasReferred;
            console.log('🎯 Setting showClaimButton to:', shouldShowButton);
            setShowClaimButton(shouldShowButton);
            
            setHasUnclaimedReward(Boolean(data.hasUnclaimedReward));
          }
        } catch (error) {
          console.error('❌ Error checking rewards:', error);
          setShowClaimButton(false);
        }
      }
    };
    
    checkRewards();
  }, [userId]);

  useEffect(() => {
    const userId = localStorage.getItem('userId');
    if (!userId) return;

    fetch(`http://localhost:5000/api/users/${userId}`)
      .then(res => res.json())
      .then(data => {
        setOnChainBalance(data.SNV2); // ← now reading your DB
      })
      .catch(console.error);
  }, []);

  // [PATCH A] Earned Good-Deeds from acceptedGoodDeedsCount (NOT completedQuests.length)
  const earnedGoodDeedBadges = React.useMemo(() => {
    const count = Number(user?.acceptedGoodDeedsCount || 0);
    const hasHard =
      Array.isArray(user?.completedQuests) &&
      user.completedQuests.some(q => q.category === 'Hard Quest');

    // Milestones must match your UI labels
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
  }, [user?.acceptedGoodDeedsCount, user?.completedQuests]);

  // Compute earned Good-Deed badges
  const displayedGoodDeedBadges = React.useMemo(() => {
    // 1) earned by meeting milestones
    const completedCount = user?.acceptedGoodDeedsCount ?? 0;
    // Keep “True Grit” logic based on actual Hard Quest completion
    const hasHard = user?.completedQuests?.some(q => q.category === 'Hard Quest');
    const earned = badgeCatalog
      .filter(b => (typeof b.milestone === 'number' && completedCount >= b.milestone)
                || (b.milestone === 'hard' && hasHard))
      .map(b => b.name);

    // 2) any badges the admin has manually assigned
    const manual = userBadges
      .filter(name => badgeCatalog.some(b => b.name === name));

    // 3) merge & de‑dup
    return Array.from(new Set([...earned, ...manual]));
  }, [user?.acceptedGoodDeedsCount, userBadges]);

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('userId');
    alert('Logged out successfully!');
    navigate('/login');
  };

  const handleDeleteAccount = async () => {
    if (
      window.confirm(
        'Are you sure you want to delete your account? This action cannot be undone.'
      )
    ) {
      try {
        const response = await fetch(`http://localhost:5000/api/users/${userId}`, {
          method: 'DELETE'
        });
        if (response.ok) {
          alert('Account deleted successfully.');
          navigate('/signup');
        } else {
          alert('Failed to delete account.');
        }
      } catch (error) {
        console.error('Error deleting account:', error);
        alert('An error occurred while deleting your account.');
      }
    }
  };

  const handleImageChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      setProfilePictureFile(file);
      setProfilePicture(URL.createObjectURL(file));
    }
  };

  const handleWalletChange = (event) => setWalletAddress(event.target.value);

  const connectWallet = async () => {
    if (window.solana && window.solana.isPhantom) {
      try {
        const response = await window.solana.connect();
        const publicKey = response.publicKey.toString();
        console.log('Connected with public key:', publicKey);
        setWalletAddress(publicKey);

        // Update user profile with new wallet address
        try {
          const updateResponse = await fetch(`http://localhost:5000/api/users/${userId}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              walletAddress: publicKey,
            }),
          });

          if (!updateResponse.ok) {
            console.error('Failed to update wallet address');
            return;
          }

          // Refetch user data
          const userResponse = await fetch(`http://localhost:5000/api/users/${userId}`);
          if (userResponse.ok) {
            const updatedUser = await userResponse.json();
            setUser(updatedUser);

            // After wallet is connected, check for rewards
            const rewardsResponse = await fetch(`http://localhost:5000/api/users/${userId}/check-rewards`);
            if (rewardsResponse.ok) {
              const rewardsData = await rewardsResponse.json();
              console.log('Rewards check after wallet connection:', rewardsData);
              setShowClaimButton(Boolean(rewardsData.hasUnclaimedReferralReward));
              setHasUnclaimedReward(Boolean(rewardsData.hasUnclaimedReward));
            }
            
            // Create ATA after updating wallet
            try {
              const ataResponse = await fetch(`http://localhost:5000/api/create-ata`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  walletAddress: publicKey,
                  mintAddress: SNV2_MINT,
                }),
              });
              
              if (!ataResponse.ok) {
                const errorText = await ataResponse.text();
                console.error("Failed to create ATA:", errorText);
              } else {
                console.log('ATA created successfully');
              }
            } catch (ataError) {
              console.error("Error creating ATA:", ataError);
            }
          }
        } catch (error) {
          console.error('Error updating user data:', error);
        }
      } catch (error) {
        console.error('Error connecting to Phantom Wallet:', error);
      }
    } else {
      alert('Phantom Wallet not found. Please install it from https://phantom.app/');
    }
  };

  const handleSaveProfile = async () => {
    // (you already have your country-and-city checks above…)
    const formData = new FormData();
    formData.append('_id', userId);
    formData.append('walletAddress', walletAddress);
    formData.append('country', country);
    formData.append('city', city);
    formData.append('phoneCountryCode', phoneCountryCode);
    formData.append('phoneNumber', phoneNumber);
    formData.append('isAdult', isAdult);
    formData.append('notifyQuestUpdates', notifyQuestUpdates);
    formData.append('notifyRewardAlerts', notifyRewardAlerts);
    formData.append('username', user.username);
    if (profilePictureFile) {
      formData.append('profilePicture', profilePictureFile);
    }
  
    try {
      const response = await fetch(`http://localhost:5000/api/users/${userId}`, {
        method: 'PUT',
        body: formData
      });
      if (response.ok) {
        const result = await response.json();
        setUser(result.user);
        alert('Profile updated successfully!');
      } else {
        const err = await response.json();
        alert(err.error || 'Failed to update profile.');
      }
    } catch (err) {
      console.error(err);
      alert('An error occurred while updating your profile.');
    }
  };

  const handleLockAccount = async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/users/${userId}/lock`, {
        method: 'POST'
      });
      if (response.ok) {
        alert('Account has been locked. Please contact support to unlock.');
      } else {
        alert('Failed to lock account.');
      }
    } catch (error) {
      console.error('Error locking account:', error);
      alert('An error occurred while locking your account.');
    }
  };

  const handleResetPasswordClick = () => {
    setShowResetForm(true);
  };

  const handleSubmitResetPassword = async (e) => {
    e.preventDefault();
  
    if (newPassword !== confirmPassword) {
      setResetStatus('Passwords do not match.');
      return;
    }
  
    try {
      const response = await fetch(`http://localhost:5000/api/users/${userId}/reset-password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword })
      });
      if (response.ok) {
        setResetStatus('Password reset successfully!');
        setNewPassword('');
        setConfirmPassword('');
        setShowResetForm(false);
      } else {
        const errorData = await response.json();
        setResetStatus(`Failed to reset password: ${errorData.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error resetting password:', error);
      setResetStatus('An error occurred while resetting your password.');
    }
  };

  const handleSetup2FA = async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/users/${userId}/setup-2fa`, {
        method: 'POST'
      });
      if (response.ok) {
        await response.json();
        alert('2FA setup initiated. Please check your email or authenticator app for further instructions.');
      } else {
        alert('Failed to setup 2FA.');
      }
    } catch (error) {
      console.error('Error setting up 2FA:', error);
      alert('An error occurred while setting up 2FA.');
    }
  };

  const handleApplyKYC = async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/users/${userId}/apply-kyc`, {
        method: 'POST'
      });
      if (response.ok) {
        alert('KYC application submitted successfully!');
      } else {
        alert('Failed to submit KYC application.');
      }
    } catch (error) {
      console.error('Error applying for KYC:', error);
      alert('An error occurred while applying for KYC.');
    }
  };

  const handleClaimReferralReward = async () => {
    console.log('=== Claim Attempt ===');
    console.log('User:', userId);
    console.log('Wallet:', walletAddress);

    if (!walletAddress) {
      alert('Please connect your wallet first');
      return;
    }

    setClaimStatus('Processing...');
    
    try {
      const response = await fetch(`http://localhost:5000/api/users/${userId}/claim-referral-rewards`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ walletAddress })
      });

      const data = await response.json();
      
      if (!response.ok) {
        // Handle new wallet case specifically
        if (data.error?.includes('Wallet not ready')) {
          setClaimStatus('New wallet detected. Trying again...');
          await new Promise(resolve => setTimeout(resolve, 30000)); // Wait 30s
          return handleClaimReferralReward(); // Retry
        }
        throw new Error(data.error || 'Claim failed');
      }

      // Success
      setClaimStatus('Success! 10 SNV2 claimed');
      setShowClaimButton(false);
      
      // Refresh balance
      const refreshBalance = async () => {
        const ata = await getAssociatedTokenAddress(
          new PublicKey(SNV2_MINT),
          new PublicKey(walletAddress),
          false,
          TOKEN_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );
        const balance = await connection.getTokenAccountBalance(ata);
        setSnv2Balance(balance.value.uiAmount || 0);
      };
      
      await refreshBalance();

    } catch (error) {
      console.error('Claim error:', error);
      setClaimStatus(error.message || 'Claim failed. Try again.');
    }
  };

  // eslint-disable-next-line no-unused-vars
  const handleClaimReward = async () => {
    if (!walletAddress) {
      alert('Please connect your wallet first');
      return;
    }

    setClaimStatus('Processing...');
    try {
      const response = await fetch(`http://localhost:5000/api/users/${userId}/claim-reward`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ walletAddress }),
      });

      if (response.ok) {
        setClaimStatus('Successfully claimed 1 SNV2!');
        setHasUnclaimedReward(false);
        // Refresh balance
        const mintPubkey = new PublicKey(SNV2_MINT);
        const ata = await getAssociatedTokenAddress(
          mintPubkey,
          new PublicKey(walletAddress),
          false,
          TOKEN_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );
        const balRes = await connection.getTokenAccountBalance(ata);
        setSnv2Balance(balRes.value.uiAmount || 0);
      } else {
        const error = await response.json();
        setClaimStatus(error.message || 'Failed to claim reward');
      }
    } catch (error) {
      console.error('Claim error:', error);
      setClaimStatus('Error claiming reward');
    }
  };

  const handleMintNFT = async () => {
    const wallet = window.solana;
    if (!wallet?.publicKey) {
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
        createInitializeMintInstruction(
          mintKeypair.publicKey,
          0,                   // decimals
          mintAuthorityPDA,    // mint authority
          null,                // freeze authority
          TOKEN_PROGRAM_ID
        )
      );
      txInit.feePayer = wallet.publicKey;
      txInit.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
  
      // 3) Sign with both wallet and new mint
      const signed = await wallet.signTransaction(txInit);
      signed.partialSign(mintKeypair);
      const sig = await connection.sendRawTransaction(
        signed.serialize(),
        { skipPreflight: true }
      );
      await connection.confirmTransaction(sig, "confirmed");
  
      // 4) Create buyer’s ATA if missing
      const buyerNFTTokenAccount = await getAssociatedTokenAddress(
        mintAddress,
        wallet.publicKey,
        false,
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID
      );
      if (!(await connection.getAccountInfo(buyerNFTTokenAccount))) {
        const createATAIx = createAssociatedTokenAccountInstruction(
          wallet.publicKey,
          buyerNFTTokenAccount,
          wallet.publicKey,
          mintAddress,
          TOKEN_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        );
        const ataTx = new Transaction().add(createATAIx);
        ataTx.feePayer = wallet.publicKey;
        ataTx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
        const signedAtaTx = await wallet.signTransaction(ataTx);
        const ataTxid = await connection.sendRawTransaction(
          signedAtaTx.serialize(),
          { skipPreflight: true }
        );
        await connection.confirmTransaction(ataTxid, "confirmed");
      }
  
      // 5) Mint the NFT via Anchor
      const txid = await nftProgram.methods
        .mintNft(bump)
        .accounts({
          mint:                    mintAddress,
          tokenAccount:            buyerNFTTokenAccount,
          authority:               mintAuthorityPDA,
          payer:                   wallet.publicKey,
          tokenProgram:            TOKEN_PROGRAM_ID,
          associatedTokenProgram:  ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram:           SystemProgram.programId,
          rent:                    SYSVAR_RENT_PUBKEY,
        })
        .rpc();
  
      console.log("🎉 NFT minted:", txid);
      setUiMessage(`NFT minted successfully! Transaction: ${txid}`);

      // tell backend so it persists across reloads
      await fetch(`http://localhost:5000/api/users/${user._id}/mark-nft-minted`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      setHasMinted(true);
    } catch (error) {
      console.error("NFT minting failed:", error);
      if (error.logs) console.error("Logs:", error.logs);
      setUiMessage(`NFT minting failed: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  // ─── handleConfessionMintNFT ───────────────────────────────
  const handleMintConfessionNFT = async () => {
    const wallet = window.solana;
    if (!wallet?.publicKey) {
      setConfessionUiMessage("Please connect your wallet first!");
      return;
    }
    setIsConfessionLoading(true);
    setConfessionUiMessage("");
    try {
      const nftProgram = getNFTMintProgram(wallet);
      const mintKeypair = Keypair.generate();
      const mintAddress  = mintKeypair.publicKey;
      console.log("New Confession NFT mint address:", mintAddress.toBase58());

      // Derive PDA, allocate & init mint account
      const [mintAuthorityPDA, bump] = PublicKey.findProgramAddressSync(
        [Buffer.from("mint_authority"), mintAddress.toBuffer()],
        nftProgram.programId
      );
      const lamports = await connection.getMinimumBalanceForRentExemption(MINT_SIZE);
      let txInit = new Transaction().add(
        SystemProgram.createAccount({
          fromPubkey: wallet.publicKey,
          newAccountPubkey: mintKeypair.publicKey,
          space: MINT_SIZE,
          lamports,
          programId: TOKEN_PROGRAM_ID,
        }),
        createInitializeMintInstruction(
          mintKeypair.publicKey,
          0,
          mintAuthorityPDA,
          null,
          TOKEN_PROGRAM_ID
        )
      );
      txInit.feePayer = wallet.publicKey;
      txInit.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
      const signed = await wallet.signTransaction(txInit);
      signed.partialSign(mintKeypair);
      const sig = await connection.sendRawTransaction(signed.serialize(), { skipPreflight: true });
      await connection.confirmTransaction(sig, "confirmed");

      // Create buyer ATA if missing
      const buyerATA = await getAssociatedTokenAddress(
        mintAddress, wallet.publicKey,
        false, TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID
      );
      if (!(await connection.getAccountInfo(buyerATA))) {
        const ataTx = new Transaction().add(
          createAssociatedTokenAccountInstruction(
            wallet.publicKey, buyerATA, wallet.publicKey,
            mintAddress, TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID
          )
        );
        ataTx.feePayer = wallet.publicKey;
        ataTx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
        const signedAta = await wallet.signTransaction(ataTx);
        const ataSig = await connection.sendRawTransaction(signedAta.serialize(), { skipPreflight: true });
        await connection.confirmTransaction(ataSig, "confirmed");
      }

      // Mint via Anchor
      const txid = await nftProgram.methods
        .mintNft(bump)
        .accounts({
          mint:                   mintAddress,
          tokenAccount:           buyerATA,
          authority:              mintAuthorityPDA,
          payer:                  wallet.publicKey,
          tokenProgram:           TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram:          SystemProgram.programId,
          rent:                   SYSVAR_RENT_PUBKEY,
        })
        .rpc();

      console.log("🎉 Confession NFT minted:", txid);
      setConfessionUiMessage(`NFT minted successfully! Tx: ${txid}`);

      // Persist so it stays hidden on reload
      await fetch(`http://localhost:5000/api/users/${user._id}/mark-confession-nft-minted`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
      });
      // immediately update local user so your other effects catch it
      setUser(u => ({ ...u, hasMintedConfessionNFT: true }));

    } catch (error) {
      console.error("Confession NFT mint failed:", error);
      setConfessionUiMessage(`NFT minting failed: ${error.message}`);
    } finally {
      setIsConfessionLoading(false);
    }
  };

  // eslint-disable-next-line no-unused-vars
  const checkNFTBalance = async () => {
    alert("Check NFT Balance functionality not implemented yet.");
  };

  const getProfileImageUrl = () => {
    let imgPath = profilePicture;
    if (!imgPath && user && user.profilePicture) {
      imgPath = user.profilePicture;
    }
    if (imgPath && imgPath.replace) {
      imgPath = imgPath.replace(/\\/g, '/');
      if (imgPath.startsWith('uploads')) {
        return `http://localhost:5000/${imgPath}`;
      }
      return imgPath;
    }
    return 'default-profile.png';
  };

  // New useEffect: fetch all confessions and compute earned confessions badges (only count approved confessions)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    async function fetchUserConfessions() {
      try {
        const response = await fetch('http://localhost:5000/api/confessions');
        if (response.ok) {
          const data = await response.json();
          // Filter for confessions for the current user that are approved
          const userConfessions = data.filter(
            conf => conf.user === user.referralCode && conf.status === 'approved'
          );
          let badges = [];
          if (userConfessions.length >= 1) {
            badges.push('First Confession');
          }
          if (userConfessions.length >= 50) {
            badges.push('Confession King');
          }
          const totalVotes = userConfessions.reduce((sum, conf) => sum + (conf.votes || 0), 0);
          if (totalVotes >= 500) {
            badges.push('Soul Seeker');
          }
          const now = new Date();
          const dayOfWeek = now.getDay();
          const correctedDay = dayOfWeek === 0 ? 7 : dayOfWeek;
          const monday = new Date(now);
          monday.setDate(now.getDate() - correctedDay + 1);
          monday.setHours(0, 0, 0, 0);
          const sunday = new Date(monday);
          sunday.setDate(monday.getDate() + 6);
          const weekConfessions = userConfessions.filter(conf => {
            const confDate = new Date(conf.timestamp);
            return confDate >= monday && confDate <= sunday;
          });
          if (weekConfessions.length > 0) {
            const topConfession = weekConfessions.reduce(
              (max, conf) => (conf.votes > (max.votes || 0) ? conf : max),
              {}
            );
            if (topConfession.user === user.referralCode) {
              badges.push('Honest Heart');
            }
          }
          setEarnedBadges(badges);
        }
      } catch (error) {
        console.error("Error fetching confessions for badges:", error);
      }
    }
    if (user && user.referralCode) {
      fetchUserConfessions();
    }
  }, [user]);

  const [boostActive, setBoostActive] = useState(false);

  useEffect(() => {
    fetch('http://localhost:5000/api/admin/boost-event')
      .then(r => r.json())
      .then(b => {
        const now = new Date();
        const isActive = b.active
          && new Date(b.startDate) <= now
          && now <= new Date(b.endDate);
        setBoostActive(isActive);
      });
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!storedUserId) return;
      const res  = await fetch(`/api/users/${storedUserId}`);
      const data = await res.json();

      // Compute earned badges (replace with your own logic if needed)
      const completedCount = Array.isArray(data.completedQuests) ? data.completedQuests.length : 0;
      const hasHard = Array.isArray(data.completedQuests) && data.completedQuests.some(q => q.category === 'Hard Quest');
      const earnedGoodDeeds = badgeCatalog
        .filter(b => (typeof b.milestone === 'number' && completedCount >= b.milestone)
                  || (b.milestone === 'hard' && hasHard))
        .map(b => b.name);

      // Earned confessions (example: based on acceptedConfessionsCount)
      const acceptedConfessionsCount = data.acceptedConfessionsCount || 0;
      const earnedConfessions = [];
      if (acceptedConfessionsCount >= 1) earnedConfessions.push("First Confession");
      if (acceptedConfessionsCount >= 50) earnedConfessions.push("Confession King");
      // ...add more logic for other confession badges...

      // Earned crypto badges (example: based on SNV2 balance)
      const snv2Balance = data.SNV2 || 0;
      const earnedCrypto = [];
      if (snv2Balance > 0) earnedCrypto.push("Early Flame");
      if (snv2Balance >= 10000) earnedCrypto.push("Steady Holder");
      if (snv2Balance >= 50000) earnedCrypto.push("Faithful HODLer");
      if (snv2Balance >= 100000) earnedCrypto.push("Resilient Rock");
      if (snv2Balance >= 500000) earnedCrypto.push("Whale Spirit");
      if (snv2Balance >= 1000000) earnedCrypto.push("Legacy Holder");
      // ...add more logic for other crypto badges...

      // Manual/admin-assigned badges
      const manual = data.badges || [];
      const suppressed = data.suppressedCategories || [];

      const manualGood    = manual.filter(b => GOOD_LIST.includes(b));
      const manualConfer  = manual.filter(b => CONFESSION_LIST.includes(b));
      const manualCrypto  = manual.filter(b => NFT_LIST.includes(b));

      const displayGood    = suppressed.includes('goodDeeds')
                             ? []
                             : (manualGood.length ? manualGood    : earnedGoodDeeds);
      const displayConfer  = suppressed.includes('confession')
                             ? []
                             : (manualConfer.length ? manualConfer : earnedConfessions);
      const displayCryptoB = suppressed.includes('nft')
                             ? []
                             : (manualCrypto.length ? manualCrypto : earnedCrypto);

      setUserBadges(manual); // for admin display
      setUserProfile({
        ...data,
        badges: manual,
        badgeReasons: data.badgeReasons || {},
        displayGood,
        displayConfer,
        displayCryptoB
      });
    };

    fetchUserProfile();

    const onBadgeUpdated = (e) => {
      if (e.detail.userId === storedUserId) {
        fetchUserProfile();
      }
    };
    window.addEventListener('badgeUpdated', onBadgeUpdated);
    return () => window.removeEventListener('badgeUpdated', onBadgeUpdated);
  }, [storedUserId, userProfile.badges]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    // eslint-disable-next-line react-hooks/exhaustive-deps
    function loadUser() {
      fetch(`/api/users/${userId}`)
        .then(r => r.json())
        .then(data => setUser(data)); // data.badges is already filtered by server
    }
    loadUser();

    // listen for badge changes
    function onBadgeUpdate(e) {
      if (e.detail.userId === userId) {
        loadUser();
      }
    }
    window.addEventListener('badgeUpdated', onBadgeUpdate);
    return () => window.removeEventListener('badgeUpdated', onBadgeUpdate);

  }, [userId]);

  // …and for crypto‑investor:
  // manual (admin‑assigned) badges:
  const manualCryptoBadges = userBadges.filter(b => CRYPTO_LIST.includes(b));

  // eslint-disable-next-line no-unused-vars
  const displayedCryptoBadges = Array.from(
    new Set([...(earnedCryptoBadges || []), ...manualCryptoBadges])
  );

  // Add suppressedCategories from user (already filtered by server, but for display logic)
  const suppressed = user?.suppressedCategories || [];

  // Good Deeds badges
  const manualGood = suppressed.includes('goodDeeds')
    ? []
    : (user?.badges || []).filter(b => GOOD_LIST.includes(b));
  const earnedGood = suppressed.includes('goodDeeds')
    ? []
    : earnedGoodDeedBadges;
  // Replace final selection with merge (don’t override earned)
  const displayedGoodDeedBadgesFinal = Array.from(new Set([
    ...earnedGoodDeedBadges,
    ...manualGood
  ]));

// Confessions
const manualConfession = suppressed.includes('confession')
  ? []
  : (user?.badges || []).filter(b => CONFESSION_LIST.includes(b));

// Avoid redeclaration: use a different variable name for the local count
const confessionsCountProfile = user?.acceptedConfessionsCount || 0;
const earnedConfession = suppressed.includes('confession')
  ? []
  : CONFESSION_MILESTONES
      .filter(m => confessionsCountProfile >= m.count)
      .map(m => m.name);

const displayedConfessionBadgesFinal = manualConfession.length
  ? manualConfession
  : earnedConfession;

  // Crypto / NFTs
  const NFT_LIST = [
    "Early Flame", "Steady Holder", "Faithful HODLer", "Resilient Rock",
    "Chain Contributor", "Ecosystem Guardian", "Whale Spirit", "Legacy Holder"
  ];
  const manualCrypto = suppressed.includes('nft')
    ? []
    : (user?.badges || []).filter(b => NFT_LIST.includes(b));
  const earnedCrypto = suppressed.includes('nft')
    ? []
    : earnedCryptoBadges;
  const displayedCryptoBadgesFinal = manualCrypto.length
    ? manualCrypto
    : earnedCrypto;

  if (loading) {
    return (
      <div className="profile-page">
        <div className="profile-container">
          <p>Loading user data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="profile-page">
        <div className="profile-container">
          <p className="error-message">{error}</p>
          <button onClick={() => navigate('/login')} className="btn">
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="profile-page">
        <div className="profile-container">
          <p>No user data available.</p>
          <button onClick={() => navigate('/login')} className="btn">
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  // NEW — use the numeric counters from your backend
  const goodDeedsCount   = user.acceptedGoodDeedsCount   ?? 0;

  // Mint eligibility: Angel of the Streets (1,000+ Good Deeds) OR True Grit (any Hard Quest)
  const hasAngelBadge  = goodDeedsCount >= 1000;
  const hasHardBadge   = user.completedQuests?.some(q => q.category === 'Hard Quest');
  const isEligibleMint = hasAngelBadge || hasHardBadge;

  // Confession mint eligibility: Crown of Honesty at 1 000 confessions
  const hasCrownBadge            = confessionsCountProfile >= 1000;
  const isEligibleConfessionMint = hasCrownBadge;

  // eslint-disable-next-line no-unused-vars
  const nftCollectorBadges = [
    { id: 1, name: 'First NFT', description: 'Own 1 NFT from the Marketplace' },
    { id: 2, name: 'NFT Enthusiast', description: 'Own 5 NFTs' },
    { id: 3, name: 'Collector', description: 'Own 10 NFTs' },
    { id: 4, name: 'Rare Artifact', description: 'Own a rare or limited edition NFT' }
  ];

  const close = () => navigate('/');

  return (
    <div className="profile-page">
      <div className="profile-container">
        <span className="close-popup" onClick={close} style={{paddingTop: '10px', paddingRight: '10px'}}>
          <span role="img" aria-label="close">❌</span>
        </span>
        <h1>Profile</h1>
        <h3 style={{ color: 'white' }}>
          Welcome, <strong style={{ color: '#ffeb3b' }}>
            {user.firstName + " " + user.lastName || 'Unknown User'}
          </strong>!
        </h3>

        {boostActive && (
          <span className="px-2 py-1 bg-yellow-500 text-black rounded-full inline-block">
            Boost Active!
          </span>
        )}

        <div className="profile-details">
          {/* Updated profile picture section */}
          <div className="profile-picture">
            {/* eslint-disable-next-line no-restricted-syntax */}
            <img
              src={getProfileImageUrl()}
              alt="Profile"
              className="profile-img"
            />
            <input 
              type="file" 
              accept="image/*" 
              onChange={handleImageChange} 
              className="upload-file"
              style={{padding: '2px', height: '30px', justifyContent: 'center', textAlign: 'center', color: '#ffeb3b', backgroundColor: 'rgba(0,0,0,0.8)', borderRadius: '5px', borderBlockColor: '#ffeb3b'}} 
            />
          </div>

          <div className="user-info">
            <label>Username:</label>
            <b>
              <p style={{ fontSize: 'larger', color: '#ffeb3b' }}>
                {user.username || 'Not set'}
              </p>
            </b>
          </div>

          <div className="user-info">
            <label>Email:</label>
            <p style={{ fontSize: '1rem', color: '#ffeb3b' }}>
              {user.email || 'No email available'} (<span role="img" aria-label="verified">✅</span>)
            </p>
          </div>

          <div className="user-info">
            <label>Wallet Phantom:</label>
            <input
              type="text"
              value={walletAddress}
              onChange={handleWalletChange}
              placeholder="Enter Phantom Wallet Address"
              style={{ textAlign: 'center', borderRadius: '5px', padding: '10px', width: '97%', borderBlockColor: '#ffeb3b', color: '#fff', backgroundColor: 'rgba(0,0,0,0.8)' }}
            />
            <button onClick={connectWallet} className="btn">
              Connect Phantom Wallet
            </button>
          </div>

          <div className="user-info">
            {isEligibleMint && !hasMinted && (
              <button
                onClick={handleMintNFT}
                className="btn"
                disabled={isLoading}
              >
                {isLoading ? "Minting NFT..." : "Mint NFT to Wallet"}
              </button>
            )}
          
            {uiMessage && <p className="ui-message">{uiMessage}</p>}
          </div>

          <div className="user-info">
            {isEligibleConfessionMint && !user?.hasMintedConfessionNFT && (
              <button
                onClick={handleMintConfessionNFT}
                className="btn"
                disabled={isConfessionLoading}
              >
                {isConfessionLoading ? "Minting NFT..." : "Mint NFT to Wallet"}
              </button>
            )}
            {confessionUiMessage && (
              <p className="ui-message">{confessionUiMessage}</p>
            )}
          </div>

          {showClaimButton && (
            <div className="claim-rewards-section">
              {console.log("✅ Rendering claim button")}
              <h3 style={{color: '#fff', fontSize: '20px'}}>Referral Reward Available!</h3>
              <button 
                onClick={handleClaimReferralReward}
                className="btn"
                disabled={!walletAddress || claimStatus === 'Claiming...'}
              >
                {claimStatus === 'Claiming...' ? 'Claiming...' : 'Claim SNV2 Reward'}
              </button>
              {claimStatus && (
                <p style={{ 
                  color: claimStatus.includes('Error') || claimStatus.includes('Failed') 
                    ? 'red' 
                    : 'green' 
                }}>
                  {claimStatus}
                </p>
              )}
              {!walletAddress && (
                <p style={{ color: 'orange' }}>
                  Connect your Phantom wallet first to claim reward
                </p>
              )}
            </div>
          )}

          <div className="user-info" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <label>18+ Confirmation:</label>
            <input
              type="checkbox"
              checked={isAdult}
              disabled
            />
            <p style={{fontSize: 'small'}}> I confirm that I am 18+</p>
          </div>

          <div className="user-info">
            <label>Level & EXP:</label>
            <p>Level {user.level || 1}</p>
            <p>EXP: {user.exp || 0}</p>
          </div>

          <div className="user-info">
            <label>Total SNV2 Held:</label>
            <p>{snv2Balance.toLocaleString()} SNV2</p>
          </div>
          <div className="balance-container user-info">
            <div className="balance-item">
              <label>Total SNV2 (DB):</label>
              <p>{dbBalance.toLocaleString()} SNV2</p>
            </div>
            <div className="balance-item">
              <label>Total SNV2 Held (On-Chain):</label>
              <p>{onChainBalance.toLocaleString()} SNV2</p>
            </div>
          </div>

          <div className="user-info">
            <label>Total Good Deeds Completed:</label>
            <p>{user.acceptedGoodDeedsCount || 0}</p>
          </div>

          {/* Good Deeds Badges - new design */}
          <div className="badges-section all-section">
            <h2>Your Good Deeds Badges</h2>
            <div
              className="badges-list landscape"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '1rem',
                justifyContent: 'center',
                alignItems: 'center',
                overflowX: 'auto',
                maxWidth: '100%',
                padding: '0.5rem 0',
                boxSizing: 'border-box'
              }}
            >
              {badgeCatalog.map(badge => (
                <div
                  key={badge.name}
                  className={`badge-item ${displayedGoodDeedBadgesFinal.includes(badge.name) ? 'earned' : 'locked'}`}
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
                    boxShadow: '0 1px 4px #0004'
                  }}
                >
                  {/* You can add an icon for each badge if you have one */}
                  <span className="badge-name" style={{ fontWeight: 600, color: displayedGoodDeedBadgesFinal.includes(badge.name) ? '#ffeb3b' : '#888', textAlign: 'center' }}>
                    {badge.name}
                  </span>
                  <span style={{ fontSize: '0.9em', color: '#ccc', textAlign: 'center' }}>{badge.description}</span>
                  {badge.nft && <span style={{ marginTop: '4px' }}>🎟️ NFT</span>}
                </div>
              ))}
            </div>
          </div>

          {/* Confession Badges - new design */}
          <div className="badges-section all-section">
            <h2>Your Confession Badges</h2>
            <div
              className="badges-list landscape"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '1rem',
                justifyContent: 'center',
                alignItems: 'center',
                overflowX: 'auto',
                maxWidth: '100%',
                padding: '0.5rem 0',
                boxSizing: 'border-box'
              }}
            >
              {CONFESSION_LIST.map(badgeName => (
                <div
                  key={badgeName}
                  className={`badge-item ${displayedConfessionBadgesFinal.includes(badgeName) ? 'earned' : 'locked'}`}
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
                    boxShadow: '0 1px 4px #0004'
                  }}
                >
                  <span className="badge-name" style={{ fontWeight: 600, color: displayedConfessionBadgesFinal.includes(badgeName) ? '#ffeb3b' : '#888', textAlign: 'center' }}>
                    {badgeName}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* —————— Inside the profile container —————— */}
          {displayedCryptoBadgesFinal.length > 0 && (
            <div className="badges-section earned-section">
              <h1>Crypto Investor</h1>
              <div className="badges-list">
                {cryptoInvestorBadges
                  .filter(b => displayedCryptoBadgesFinal.includes(b.name))
                  .map(badge => (
                    <div key={badge.id} className="badge-item earned">
                      <SafeImg src={badge.icon} alt={badge.name} className="badge-icon" />
                      <span className="badge-name">{badge.name}</span>
                    </div>
                  ))
                }
              </div>
            </div>
          )}

          <div className="badges-section all-section">
            <h2>Crypto Investor Badges</h2>
            <div
              className="badges-list landscape"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '1rem',
                justifyContent: 'center',
                alignItems: 'center',
                overflowX: 'auto',
                maxWidth: '100%',
                padding: '0.5rem 0',
                boxSizing: 'border-box'
              }}
            >
              {cryptoInvestorBadges.map(badge => (
                <div
                  key={badge.id}
                  className={`badge-item ${displayedCryptoBadgesFinal.includes(badge.name) ? 'earned' : 'locked'}`}
                  style={{
                    minWidth: 120,
                    maxWidth: 160,
                    flex: '1 1 120px',
                    margin: '0.25rem',
                    boxShadow: '0 1px 4px #0004'
                  }}
                >
                  <SafeImg
                    src={badge.icon}
                    alt={badge.name}
                    className="badge-icon"
                    style={{
                      width: 48,
                      height: 48,
                      objectFit: 'contain',
                      marginBottom: 8
                    }}
                  />
                  <span className="badge-name" style={{ fontWeight: 600, color: '#ffeb3b', textAlign: 'center' }}>
                    {badge.name}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Special Badge Images Showcase */}
          <div className="badges-section special-badges">
            <h2>Special Achievement Badges</h2>
            <div className="badges-list">
              <div className="badge-item">
                <SafeImg 
                  src={`${PUBLIC}/Images/CrownOfHonesty.jpg`} 
                  alt="Crown Of Honesty" 
                  onError={(e) => {
                    console.error("Failed to load image:", e.target.src);
                    e.target.src = `${PUBLIC}/icon/fallback-badge.png`;
                  }}
                />
                <div className="badge-name">Crown Of Honesty</div>
              </div>
              <div className="badge-item">
                <SafeImg 
                  src={`${PUBLIC}/Images/LegacyHolder.jpg`} 
                  alt="Legacy Holder"
                  onError={(e) => {
                    console.error("Failed to load image:", e.target.src);
                    e.target.src = `${PUBLIC}/icon/fallback-badge.png`;
                  }}
                />
                <div className="badge-name">Legacy Holder</div>
              </div>
              <div className="badge-item">
                <SafeImg 
                  src={`${PUBLIC}/Images/NearlyALegend.jpg`} 
                  alt="Nearly A Legend"
                  onError={(e) => {
                    console.error("Failed to load image:", e.target.src);
                    e.target.src = `${PUBLIC}/icon/fallback-badge.png`;
                  }}
                />
                <div className="badge-name">Nearly A Legend</div>
              </div>
              <div className="badge-item">
                <SafeImg 
                  src={`${PUBLIC}/Images/TrueGrit.jpg`} 
                  alt="True Grit"
                  onError={(e) => {
                    console.error("Failed to load image:", e.target.src);
                    e.target.src = `${PUBLIC}/icon/fallback-badge.png`;
                  }}
                />
                <div className="badge-name">True Grit</div>
              </div>
              <div className="badge-item">
                <SafeImg 
                  src={`${PUBLIC}/Images/WhaleSpirit.jpg`} 
                  alt="Whale Spirit"
                  onError={(e) => {
                    console.error("Failed to load image:", e.target.src);
                    e.target.src = `${PUBLIC}/icon/fallback-badge.png`;
                  }}
                />
                <div className="badge-name">Whale Spirit</div>
              </div>
            </div>
          </div>

          <div className="user-info">
            <label>Total Confessions Posted:</label>
            <p>
              {user.acceptedConfessionsCount !== undefined
                ? user.acceptedConfessionsCount
                : (user.confessions && Array.isArray(user.confessions)
                    ? user.confessions.filter(c => c.status === 'approved').length
                    : 0)}
            </p>
          </div>

          <div className="user-info">
            <label>Total NFTs Owned:</label>
            <p>{user.nftHoldings && Array.isArray(user.nftHoldings) ? user.nftHoldings.length : 0}</p>
          </div>

          <div className="user-info">
            <label>Current Quest & Status:</label>
            <p>{user.currentQuest || 'No active quest'}</p>
          </div>

          <div className="user-info">
            <label>Completed Quests:</label>
            {user.completedQuests && user.completedQuests.length > 0 ? (
              <ul>
                {user.completedQuests.map((quest, index) => (
                  <li key={index}>
                    {quest.category}: {quest.description} — Earned {quest.reward.SNV2} SNV2 + {quest.reward.XP} XP
                  </li>
                ))}
              </ul>
            ) : (
              <p>No completed quests</p>
            )}
          </div>

          <div className="user-info">
            <label>Upcoming Quests:</label>
            {user.upcomingQuests && user.upcomingQuests.length > 0 ? (
              <ul>
                {user.upcomingQuests.map((quest, index) => (
                  <li key={index}>{quest}</li>
                ))}
              </ul>
            ) : (
              <p>No upcoming quests</p>
            )}
          </div>

          <div className="user-info">
            <label>Leaderboard Rank:</label>
            <p>#{user.rank || 'Unranked'}</p>
          </div>

          <div className="user-info">
            <label>Country:</label>
            <select
              value={country}
              disabled
              style={{ textAlign: 'center', color: '#fff', backgroundColor: 'rgba(0,0,0,0.8)' }}
              className="btn"
            >
              <option value={country}>{country || 'Not set'}</option>
            </select>
          </div>

          <div className="user-info">
            <label>City:</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Enter your city"
              style={{ textAlign: 'center' }}
            />
          </div>

          <div className="user-info">
            <label>Country Code:</label>
            <select
              value={phoneCountryCode}
              onChange={(e) => setPhoneCountryCode(e.target.value)}
              style={{ textAlign: 'center', backgroundColor: 'rgba(0,0,0,0.8)', color: '#fff' }}
              className="btn"
            >
              <option value="">Select country code</option>
              {countryCodes.map((item, index) => (
                <option key={index} value={item.dial_code}>
                  {item.name} ({item.dial_code})
                </option>
              ))}
            </select>
          </div>

          <div className="user-info">
            <label>Phone Number:</label>
            <input
              type="text"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="Enter your phone number (optional)"
              style={{ textAlign: 'center' }}
            />
          </div>

          <div className="user-info">
            <label>Account Verification Status:</label>
            <p>
              {user.accountVerified ? 'Verified' : 'Unverified'}{' '}
              <span role="img" aria-label={user.accountVerified ? 'verified' : 'warning'}>
                {user.accountVerified ? '✅' : '⚠️'}
              </span>
            </p>
          </div>

          <div className="user-info" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <label>Notification Preferences:</label>
            <div style={{color: 'white'}}>
              <input
                type="checkbox"
                checked={notifyQuestUpdates}
                onChange={(e) => setNotifyQuestUpdates(e.target.checked)}
              /><br />
              Quest Updates
            </div>
            <div>
              <input
                type="checkbox"
                checked={notifyRewardAlerts}
                onChange={(e) => setNotifyRewardAlerts(e.target.checked)}
              /><p style={{fontSize: 'small'}}> Reward Alerts</p>
            </div>
          </div>

          <div className="user-info">
            <label>Your Referral Code:</label>
            <input
              type="text"
              value={referralCode}
              readOnly
              style={{ textAlign: 'center', color: '#fff', width: '20%', border: '1px solid #ffeb3b', padding: '10px', backgroundColor: 'rgba(0,0,0,0.8)' }}
            />
            <p>Share this code with friends to earn 10 SNV2 when they sign up!</p>
          </div>

          {referralRewards > 0 && showClaimButton && (
            <div className="user-info">
              <label style={{color: '#fff'}}>Referral Rewards:</label>
              <p>{referralRewards} SNV2</p>
            <button onClick={handleClaimReferralReward} className="btn">
              Claim Referral Rewards
            </button>
          {referralStatus && (
            <p style={{ color: referralStatus.includes('Error') ? 'red' : 'green' }}>
              {referralStatus}
            </p>
          )}
        </div>
      )}

          <div className="security-section">
            <h2>Security Settings</h2>
            <p>• 1 Account per IP & Device enforced.</p>
            <p>• Wallet changes require email confirmation.</p>
            <p>• New IP login notifications are active.</p>
            <button onClick={handleLockAccount} className="btn">
              Lock Account
            </button>
            <button onClick={() => alert('Reporting system coming soon')} className="btn">
              Report Fraud/Abuse
            </button>
          </div>

          <div className="actions-section">
            <button onClick={handleResetPasswordClick} className="btn">
              Reset Password
            </button>
            {!showResetForm && resetStatus && <p className="reset-message">{resetStatus}</p>}
            <button onClick={handleSetup2FA} className="btn">
              Setup Two-Factor Authentication (2FA)
            </button>
            {user.level >= 10 && (
              <button onClick={handleApplyKYC} className="btn">
                Apply for KYC
              </button>
            )}
          </div>

          {showResetForm && (
            <div className="reset-password-form">
              <h3>Reset Password</h3>
              <form onSubmit={handleSubmitResetPassword}>
                <input
                  type="password"
                  placeholder="New Password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <input
                  type="password"
                  placeholder="Confirm Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <button type="submit" className="btn">
                  Submit
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setShowResetForm(false);
                    setResetStatus('');
                  }}
                >
                  Cancel
                </button>
              </form>
              {resetStatus && <p>{resetStatus}</p>}
            </div>
          )}

          <div className="button-group">
            <button onClick={handleSaveProfile} className="btn">
              Save Profile
            </button>
            <button onClick={handleLogout} className="logout-button btn">
              Logout
            </button>
            <button
              onClick={handleDeleteAccount}
              className="delete-button btn"
              style={{ color: 'red' }}
            >
              Delete Account
            </button>
          </div>
          {isAdmin && (
            <div className="user-info admin-button">
              <button
                className="btn"
                onClick={() => navigate('/AdminPanel')}
              >
                Admin Panel
              </button>
          </div>
      )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
