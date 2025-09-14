// src/scripts/getPresaleAuthority.js
const { PublicKey } = require("@solana/web3.js");

// 1) Your on‑chain program ID:
const PRESALE_PROGRAM_ID = new PublicKey("7U3o2J5PzR7sTuYNTkyDybzmmk1Q3wVgMhgWq3euUHvt");

// 2) Derive the “presale” PDA (same seeds your Anchor program uses)…
const [presalePda, presaleBump] = PublicKey.findProgramAddressSync(
  [Buffer.from("presale"), Buffer.from("v6")],
  PRESALE_PROGRAM_ID
);

// 3) Derive the “presale_authority” PDA…
const [presaleAuthority, authorityBump] = PublicKey.findProgramAddressSync(
  [Buffer.from("presale_authority"), presalePda.toBuffer()],
  PRESALE_PROGRAM_ID
);

// 4) Print them out!
console.log("Presale PDA:          ", presalePda.toString());
console.log("Presale PDA bump:     ", presaleBump);
console.log("Presale Authority PDA:", presaleAuthority.toString());
console.log("Authority PDA bump:   ", authorityBump);
