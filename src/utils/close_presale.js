const anchor = require("@project-serum/anchor");
const fs = require("fs");
const path = require("path");
const { PublicKey, SystemProgram, Connection, clusterApiUrl } = require("@solana/web3.js");

// Use the wallet path from environment variable or default to your CLI-configured path.
const walletPath = process.env.ANCHOR_WALLET || "/home/ivan1357/.config/solana/kyc-wallet.json";
if (!fs.existsSync(walletPath)) {
  throw new Error(`Wallet file not found at path: ${walletPath}`);
}

const walletKeypair = anchor.web3.Keypair.fromSecretKey(
  new Uint8Array(JSON.parse(fs.readFileSync(walletPath, "utf8")))
);

// Load the presale IDL. (Ensure this file is in the same directory as this script.)
const idl = require("./presale.json");

// Set your presale program ID.
const PRESALE_PROGRAM_ID = new PublicKey("CQrfC25gmpxo8Fm4zGf8aYFyzqexoyZqJL76Cw1HT4En");

// Create a connection to devnet.
const connection = new Connection(clusterApiUrl("devnet"), "confirmed");

// Create an Anchor provider using the wallet.
const provider = new anchor.AnchorProvider(
  connection,
  new anchor.Wallet(walletKeypair),
  anchor.AnchorProvider.defaultOptions()
);
anchor.setProvider(provider);

// Create the program instance.
const presaleProgram = new anchor.Program(idl, PRESALE_PROGRAM_ID, provider);

(async () => {
  try {
    // Compute the PDA using the same seeds used in your program ("presale" and "v10").
    const [presalePDA, bump] = PublicKey.findProgramAddressSync(
      [Buffer.from("presale"), Buffer.from("v6")],
      PRESALE_PROGRAM_ID
    );
    console.log("Closing presale PDA:", presalePDA.toString(), "Bump:", bump);

    // Check that the instruction exists in the IDL.
    if (!presaleProgram.instruction.closePresale) {
      throw new Error("closePresale instruction not found in IDL. Please rebuild your program so that it appears in the IDL.");
    }

    // Call the closePresale instruction.
    const txSignature = await presaleProgram.methods.closePresale()
      .accounts({
        presale: presalePDA,
        admin: provider.wallet.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .rpc();
    console.log("Presale account closed. Transaction signature:", txSignature);
  } catch (err) {
    console.error("Error closing presale account:", err);
  }
  process.exit(0);
})();
