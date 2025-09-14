// showMintInfo.js
import { Connection, PublicKey } from "@solana/web3.js";

(async () => {
  const connection = new Connection("https://api.devnet.solana.com", "confirmed");
  const mintPubkey = new PublicKey("3rU2n8KSGEZXxiwHE6P4KnX9v6ELhfdwcsB62uc1obZq");
  const parsed = await connection.getParsedAccountInfo(mintPubkey);
  console.log(parsed.value.data.parsed.info);
/*
  {
    mintAuthority:   '3fBHbMdcBTAHBs9P8XhHRZHeoMsReM4Z4JL572iLFpqq',
    supply:          '1000000',
    decimals:        0,
    isInitialized:   true,
    freezeAuthority: '3fBHbMdcBTAHBs9P8XhHRZHeoMsReM4Z4JL572iLFpqq'
  }
*/
})();
