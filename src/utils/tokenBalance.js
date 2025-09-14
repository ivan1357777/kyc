// src/utils/tokenBalance.js
import { connection } from "./solana";
import { PublicKey } from "@solana/web3.js";
import { 
  getAssociatedTokenAddress,
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID 
} from "@solana/spl-token";

const SNV2_MINT = "4nM4vQGczETsWZBPX6VhymkvKZKqNJZybjbGS7YqsLVb";

export const fetchSNV2Balance = async (walletAddress) => {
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
    
    const accountInfo = await connection.getAccountInfo(ata);
    if (!accountInfo) return 0;

    const balRes = await connection.getTokenAccountBalance(ata);
    return balRes.value.uiAmount || 0;
  } catch (err) {
    console.error("Failed to load SNV2 balance:", err);
    return 0;
  }
};