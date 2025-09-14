// src/utils/presale.js

// Import the JSON IDL that Anchor generated
import idlJson from "../../src/utils/presale.json";
import { PublicKey } from "@solana/web3.js";

// Export the IDL
export const idl = idlJson;

// Export the Program ID as a PublicKey
export const PROGRAM_ID = new PublicKey(idlJson.metadata.address);