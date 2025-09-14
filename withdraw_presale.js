const anchor = require("@project-serum/anchor");
const { PublicKey } = require("@solana/web3.js");
const {
  getProvider,
  getPresaleProgram,
  TOKEN_PROGRAM_ID,
} = require("./src/utils/solana.js");

(async () => {
  // 1) set up
  const provider = getProvider(anchor.AnchorProvider.env());
  anchor.setProvider(provider);
  const program = getPresaleProgram(provider.wallet);

  // 2) derive PDAs
  const [presalePda] = PublicKey.findProgramAddressSync(
    [Buffer.from("presale"), Buffer.from("v6")],
    program.programId
  );
  const [authorityPda, authorityBump] = PublicKey.findProgramAddressSync(
    [Buffer.from("presale_authority"), presalePda.toBuffer()],
    program.programId
  );

  // 3) token mint & vault account
  const MINT = new PublicKey("M4KxfRYwZa1K5E1JAKA41RuipX1RhYvoGnyBCAyc9et"); // or your Br3X... mint
  const vaultTokenAccount = await anchor.utils.token.associatedAddress({
    mint: MINT,
    owner: authorityPda,
  });

  // 4) destination ATA (your wallet)
  const destination = await anchor.utils.token.associatedAddress({
    mint: MINT,
    owner: provider.wallet.publicKey,
  });

  // 5) fetch balance
  const bal = await provider.connection.getTokenAccountBalance(vaultTokenAccount);
  const amount = new anchor.BN(bal.value.amount);

  console.log("Withdrawing", amount.toString(), "tokens from vault...");

  // 6) call withdrawTokens
  const tx = await program.methods
    .withdrawTokens(amount)
    .accounts({
      presale: presalePda,
      presaleAuthority: authorityPda,
      vaultTokenAccount,
      destination,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .rpc();

  console.log("Withdraw TX:", tx);
})();
