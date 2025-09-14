const anchor = require('@project-serum/anchor');
const { PublicKey } = require('@solana/web3.js');

async function createReferrerAccount(code) {
  // 1. Setup connection
  const wallet = anchor.Wallet.local();
  const connection = new anchor.web3.Connection(
    anchor.web3.clusterApiUrl('devnet'),
    'confirmed'
  );
  
  // 2. Load program
  const programId = new PublicKey('673wrbdb5yPfA7tChHusjVYm6aGhah2D1UdzdAjgjjCg');
  const idl = await anchor.Program.fetchIdl(programId, { connection });
  const program = new anchor.Program(idl, programId, { connection, wallet });

  // 3. Create referrer account
  const [referrerPda] = await PublicKey.findProgramAddress(
    [Buffer.from('referrer'), Buffer.from(code)],
    program.programId
  );

  await program.methods
    .createReferrerAccount(code)
    .accounts({
      referrer: referrerPda,
      payer: wallet.publicKey,
    })
    .rpc();

  console.log(`Referrer account created for code: ${code}`);
  console.log(`PDA: ${referrerPda.toString()}`);
}

// Example usage - call this for each referral code you want to create
createReferrerAccount('WELCOME123').catch(console.error);
