use anchor_lang::prelude::*;
use anchor_lang::system_program;
use anchor_spl::token::{self, Mint, Token, TokenAccount, MintTo};

declare_id!("YourProgramIDHere11111111111111111111111111111");

#[program]
pub mod presale {
    use super::*;

    /// Initialize the presale state. This instruction sets up:
    /// - total_tokens available for sale
    /// - token_price in lamports (SOL) per token
    /// - SNV2 token mint address (must be pre-created with the presale PDA as its mint authority)
    /// - vault: the wallet that will receive SOL payments
    pub fn initialize_presale(
        ctx: Context<InitializePresale>,
        total_tokens: u64,
        token_price: u64,
    ) -> ProgramResult {
        let presale = &mut ctx.accounts.presale;
        presale.total_tokens = total_tokens;
        presale.tokens_sold = 0;
        presale.token_price = token_price;
        presale.mint = ctx.accounts.mint.key();
        presale.vault = ctx.accounts.vault.key();
        presale.bump = *ctx.bumps.get("presale").unwrap();
        Ok(())
    }

    /// Buy tokens by sending SOL. This instruction:
    /// 1. Verifies that enough tokens remain in the presale.
    /// 2. Calculates the required SOL (amount * token_price).
    /// 3. Transfers SOL from the buyer to the vault (admin wallet).
    /// 4. Mints SNV2 tokens into the buyer's token account.
    /// 5. Updates the presale state and the buyer's state account.
    pub fn buy_tokens(ctx: Context<BuyTokens>, amount: u64) -> ProgramResult {
        let presale = &mut ctx.accounts.presale;

        // Ensure there are enough tokens remaining for sale.
        require!(
            presale.total_tokens.checked_sub(presale.tokens_sold).unwrap() >= amount,
            PresaleError::InsufficientTokens
        );

        // Calculate the required SOL (lamports) to purchase `amount` tokens.
        let required_lamports = amount
            .checked_mul(presale.token_price)
            .ok_or(PresaleError::CalculationError)?;

        // Transfer SOL from the buyer to the vault using a CPI to the system program.
        let transfer_sol_ctx = CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            system_program::Transfer {
                from: ctx.accounts.buyer.to_account_info(),
                to: ctx.accounts.vault.to_account_info(),
            },
        );
        system_program::transfer(transfer_sol_ctx, required_lamports)?;

        // Mint SNV2 tokens to the buyer's token account.
        // The mint authority is a PDA derived with seeds [b"presale_authority", presale.key()]
        let authority_bump = *ctx.bumps.get("presale_authority").unwrap();
        let authority_seeds = &[
            b"presale_authority".as_ref(),
            presale.to_account_info().key.as_ref(),
            &[authority_bump],
        ];
        let mint_to_ctx = CpiContext::new_with_signer(
            ctx.accounts.token_program.to_account_info(),
            MintTo {
                mint: ctx.accounts.mint.to_account_info(),
                to: ctx.accounts.buyer_token_account.to_account_info(),
                authority: ctx.accounts.presale_authority.to_account_info(),
            },
            &[authority_seeds],
        );
        token::mint_to(mint_to_ctx, amount)?;

        // Update presale state.
        presale.tokens_sold = presale
            .tokens_sold
            .checked_add(amount)
            .ok_or(PresaleError::CalculationError)?;

        // Update or initialize the buyer's state account to track purchased tokens.
        let buyer_state = &mut ctx.accounts.buyer_state;
        buyer_state.buyer = ctx.accounts.buyer.key();
        buyer_state.tokens_purchased = buyer_state
            .tokens_purchased
            .checked_add(amount)
            .ok_or(PresaleError::CalculationError)?;

        Ok(())
    }
}

/// Context for initializing the presale state.
/// The presale account is created as a PDA (seed: "presale") so it can be used
/// in signing operations if needed.
#[derive(Accounts)]
#[instruction(total_tokens: u64, token_price: u64)]
pub struct InitializePresale<'info> {
    #[account(
        init,
        seeds = [b"presale"],
        bump,
        payer = admin,
        space = 8 + 8 + 8 + 8 + 32 + 32 + 1, // Discriminator + (u64 * 3) + (Pubkey * 2) + bump
    )]
    pub presale: Account<'info, Presale>,
    #[account(mut)]
    pub admin: Signer<'info>,
    /// CHECK: Vault account to receive SOL payments.
    #[account(mut)]
    pub vault: AccountInfo<'info>,
    /// The SNV2 token mint. It should be pre-created with the presale PDA (see presale_authority) as its mint authority.
    #[account(mut)]
    pub mint: Account<'info, Mint>,
    pub system_program: Program<'info, System>,
}

/// Context for buying tokens. This includes:
/// - The presale state (a PDA with seed "presale").
/// - The buyer (signer) and their token account for SNV2.
/// - The SNV2 mint account.
/// - The presale authority PDA (derived with seeds [b"presale_authority", presale.key()]) which acts as mint authority.
/// - A buyer state account (PDA) that tracks each buyer's purchased token balance.
#[derive(Accounts)]
pub struct BuyTokens<'info> {
    #[account(mut, seeds = [b"presale"], bump = presale.bump)]
    pub presale: Account<'info, Presale>,
    #[account(mut)]
    pub buyer: Signer<'info>,
    /// The SNV2 mint account. Its address must match the one stored in the presale.
    #[account(mut, address = presale.mint)]
    pub mint: Account<'info, Mint>,
    /// Buyer's token account where SNV2 tokens will be minted.
    #[account(mut)]
    pub buyer_token_account: Account<'info, TokenAccount>,
    /// The PDA that acts as the mint authority for the SNV2 mint.
    /// Its seeds are [b"presale_authority", presale.key()]
    /// CHECK: This account is a PDA and does not require additional checks.
    #[account(
        seeds = [b"presale_authority", presale.to_account_info().key.as_ref()],
        bump,
    )]
    pub presale_authority: AccountInfo<'info>,
    /// The buyer's state account to track their purchased tokens.
    /// It is derived from the seeds [b"buyer", presale.key(), buyer.key()].
    #[account(
        init_if_needed,
        seeds = [b"buyer", presale.to_account_info().key.as_ref(), buyer.key().as_ref()],
        bump,
        payer = buyer,
        space = 8 + 32 + 8, // Discriminator + buyer pubkey + u64
    )]
    pub buyer_state: Account<'info, BuyerState>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

/// The presale account stores overall sale parameters.
#[account]
pub struct Presale {
    pub total_tokens: u64,   // Total tokens available for sale.
    pub tokens_sold: u64,    // Tokens sold so far.
    pub token_price: u64,    // Price per token in lamports.
    pub mint: Pubkey,        // SNV2 token mint.
    pub vault: Pubkey,       // Wallet to receive SOL payments.
    pub bump: u8,            // Bump for the PDA.
}

/// Each buyer’s state account tracks how many tokens they have purchased.
#[account]
pub struct BuyerState {
    pub buyer: Pubkey,
    pub tokens_purchased: u64,
}

/// Custom error types.
#[error]
pub enum PresaleError {
    #[msg("Not enough tokens available in presale.")]
    InsufficientTokens,
    #[msg("Calculation error occurred.")]
    CalculationError,
}
