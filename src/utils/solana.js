import { Program, AnchorProvider, BN } from "@project-serum/anchor";
import { Connection, clusterApiUrl, PublicKey, SystemProgram } from "@solana/web3.js";
// alias the SPL-token exports so you don’t collide
import {
  TOKEN_PROGRAM_ID   as SPL_TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID as SPL_ASSOCIATED_TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountInstruction,
} from "@solana/spl-token";
import idl from "./presale.json";
import nftIdl from "./nft_mint.json"; // Single import for NFT mint IDL
import smartContractIdl from "./smart_contract.json"; // Import your smart contract IDL

// now assign under your names without re-exporting
const TOKEN_PROGRAM_ID = SPL_TOKEN_PROGRAM_ID;
const ASSOCIATED_TOKEN_PROGRAM_ID = SPL_ASSOCIATED_TOKEN_PROGRAM_ID;

// Presale Program
const PRESALE_PROGRAM_ID = new PublicKey("CQrfC25gmpxo8Fm4zGf8aYFyzqexoyZqJL76Cw1HT4En");

// Update the presale IDL metadata address.
idl.metadata = idl.metadata || {};
idl.metadata.address = PRESALE_PROGRAM_ID.toString();

// Create a connection.
const connection = new Connection(clusterApiUrl("devnet"), {
  commitment: "confirmed",
  confirmTransactionInitialTimeout: 60000,
});

const getProvider = (wallet) => {
  return new AnchorProvider(connection, wallet, {
    preflightCommitment: "confirmed",
    commitment: "confirmed",
    skipPreflight: true,
  });
};

const getPresaleProgram = (wallet) => {
  const provider = getProvider(wallet);
  return new Program(idl, PRESALE_PROGRAM_ID, provider);
};

// NFT Mint Program Helper
const NFT_MINT_PROGRAM_ID = new PublicKey("ExgbQW44gemTQq6jzciCsdmyKg5u9vGeGc1iUR6PxnjF");

const getNFTMintProgram = (wallet) => {
  const provider = getProvider(wallet);
  return new Program(nftIdl, NFT_MINT_PROGRAM_ID, provider);
};

// Smart Contract Program Helper
const SMART_CONTRACT_PROGRAM_ID = new PublicKey("6mjNJ1d4uGJt6XgBRd6bUd7G7ZWsYqLmQkoXnEjWo8GR");

// Ensure smartContractIdl.metadata exists before setting the address
if (!smartContractIdl.metadata) {
  smartContractIdl.metadata = {};
}
smartContractIdl.metadata.address = SMART_CONTRACT_PROGRAM_ID.toString();

const getSmartContractProgram = (wallet) => {
  const provider = getProvider(wallet);
  return new Program(smartContractIdl, SMART_CONTRACT_PROGRAM_ID, provider);
};

export {
  connection,
  getProvider,
  getPresaleProgram,
  PRESALE_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
  SystemProgram,
  createAssociatedTokenAccountInstruction,
  getNFTMintProgram,
  NFT_MINT_PROGRAM_ID,
  getSmartContractProgram,
  SMART_CONTRACT_PROGRAM_ID,
};
