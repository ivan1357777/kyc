const anchor = require("@project-serum/anchor");
const { PublicKey } = anchor.web3;

// Replace with your NEW NFT mint address:
const mintAddress = new PublicKey("FuPScRwdgdRYfcyctCsiUeChmd9EuvJemMZXGacDBEQn");
// Use your NFT mint program ID (should be the same as before)
const programId = new PublicKey("638LmyVM1ftUaDWXtWz14xKAFuBuw6EJUWTwWGKBvRjm");

const [mintAuthority, bump] = PublicKey.findProgramAddressSync(
  [Buffer.from("mint_authority"), mintAddress.toBuffer()],
  programId
);

console.log("Expected mint authority PDA:", mintAuthority.toString());
console.log("Bump:", bump);
