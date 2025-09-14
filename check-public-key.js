const fs = require('fs');
const bs58 = require('bs58');

// Use the exact full path to your keypair file.
const keypairPath = 'F:/Website/KYC/kyc-project/kyc/kyc_blockchain/target/deploy/kyc_blockchain-keypair.json';

// Check if the file exists.
if (!fs.existsSync(keypairPath)) {
  console.error("Keypair file not found at:", keypairPath);
  process.exit(1);
}

const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));

// Convert the array into a Uint8Array.
const secretKey = new Uint8Array(keypairData);
// In a standard 64-byte keypair, the public key is stored in the latter 32 bytes.
const publicKeyBytes = secretKey.slice(32, 64);
const publicKey = bs58.encode(publicKeyBytes);

console.log("Derived Public Key:", publicKey);
