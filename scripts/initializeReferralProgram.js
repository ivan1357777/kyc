const anchor = require('@project-serum/anchor');
const { PublicKey } = require('@solana/web3.js');
const { getAssociatedTokenAddress } = require('@solana/spl-token');

async function initializeReferralProgram() {
  // 1. Load wallet and connection
  const wallet = anchor.Wallet.local();
  const connection = new anchor.web3.Connection(
    anchor.web3.clusterApiUrl('devnet'),
    'confirmed'
  );
  
  // 2. Load the program
  const programId = new PublicKey('673wrbdb5yPfA7tChHusjVYm6aGhah2D1UdzdAjgjjCg');
  const idl = await anchor.Program.fetchIdl(programId, { connection });
  const program = new anchor.Program(idl, programId, { connection, wallet });

  // 3. Set up reward vault (must be created and funded first)
  const snv2Mint = new PublicKey('M4KxfRYwZa1K5E1JAKA41RuipX1RhYvoGnyBCAyc9et');
  const rewardVault = await getAssociatedTokenAddress(
    snv2Mint,
    wallet.publicKey
  );

  // 4. Initialize program
  const [referralProgramPda] = await PublicKey.findProgramAddress(
    [Buffer.from('referral_program')],
    program.programId
  );

  const rewardAmount = 1 * 10 ** 9; // 1 SNV2 (9 decimals)

  await program.methods
    .initialize(rewardAmount)
    .accounts({
      referralProgram: referralProgramPda,
      rewardVault,
      authority: wallet.publicKey,
    })
    .rpc();

  console.log(`Program initialized with vault: ${rewardVault.toString()}`);
}

initializeReferralProgram().catch(console.error);