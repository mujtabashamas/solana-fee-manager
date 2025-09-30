use anchor_lang::prelude::*;
use anchor_lang::system_program;
use crate::{
    constants::{
        CASHBACK_VAULT_SEED, GIVEAWAY_VAULT_SEED, REFERRAL_VAULT_SEED,
        SAFETY_RESERVE_VAULT_SEED, TREASURY_VAULT_SEED, PROGRAM_SEED,
    },
    errors::ErrorCode,
    states::*,
};

/// Accounts required for initializing the vault PDAs.
#[derive(Accounts)]
pub struct InitializeVaults<'info> {
    /// The signer responsible for paying the transaction fees.
    #[account(mut)]
    pub payer: Signer<'info>,

    /// The configuration account (PDA).
    #[account(
        seeds = [Config::CONFIG_SEED_PREFIX],
        bump,
        constraint = !config_account.paused @ ErrorCode::Paused
    )]
    pub config_account: Box<Account<'info, Config>>,

    /// The cashback vault PDA to initialize.
    /// CHECK: This is a PDA that will be initialized
    #[account(mut)]
    pub cashback_vault: UncheckedAccount<'info>,

    /// The giveaway vault PDA to initialize.
    /// CHECK: This is a PDA that will be initialized
    #[account(mut)]
    pub giveaway_vault: UncheckedAccount<'info>,

    /// The referral vault PDA to initialize.
    /// CHECK: This is a PDA that will be initialized
    #[account(mut)]
    pub referral_vault: UncheckedAccount<'info>,

    /// The safety reserve vault PDA to initialize.
    /// CHECK: This is a PDA that will be initialized
    #[account(mut)]
    pub safety_reserve_vault: UncheckedAccount<'info>,

    /// The treasury vault PDA to initialize.
    /// CHECK: This is a PDA that will be initialized
    #[account(mut)]
    pub treasury_vault: UncheckedAccount<'info>,

    /// The system program.
    pub system_program: Program<'info, System>,
}

/// Initialize all vault PDAs for the fee manager program.
pub fn initialize_vaults(ctx: Context<InitializeVaults>) -> Result<()> {
    let vaults = [
        (ctx.accounts.cashback_vault.to_account_info(), CASHBACK_VAULT_SEED),
        (ctx.accounts.giveaway_vault.to_account_info(), GIVEAWAY_VAULT_SEED),
        (ctx.accounts.referral_vault.to_account_info(), REFERRAL_VAULT_SEED),
        (ctx.accounts.safety_reserve_vault.to_account_info(), SAFETY_RESERVE_VAULT_SEED),
        (ctx.accounts.treasury_vault.to_account_info(), TREASURY_VAULT_SEED),
    ];

    for (vault_account, seed) in vaults.iter() {
        let (vault_pda, bump) = Pubkey::find_program_address(
            &[seed, PROGRAM_SEED, crate::ID.as_ref()],
            ctx.program_id
        );

        // Verify the PDA
        require_keys_eq!(vault_account.key(), vault_pda, ErrorCode::InvalidVaultPDA);

        // Only initialize if not already owned by our program
        if vault_account.owner != ctx.program_id {
            // Calculate rent-exempt balance
            let rent = Rent::get()?;
            let lamports = rent.minimum_balance(0);

            // Create the vault account as a PDA owned by our program
            let create_account_ix = system_program::CreateAccount {
                from: ctx.accounts.payer.to_account_info(),
                to: vault_account.clone(),
            };

            // Execute the create account instruction
            system_program::create_account(
                CpiContext::new_with_signer(
                    ctx.accounts.system_program.to_account_info(),
                    create_account_ix,
                    &[&[seed, PROGRAM_SEED, crate::ID.as_ref(), &[bump]]],
                ),
                lamports,
                0, // space
                ctx.program_id, // owner
            )?;

            msg!("✅ Initialized vault: {}", vault_pda);
        } else {
            msg!("ℹ️  Vault already initialized: {}", vault_pda);
        }
    }

    msg!("✅ All vaults initialized successfully");
    Ok(())
}