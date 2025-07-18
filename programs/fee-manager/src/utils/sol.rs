use anchor_lang::prelude::*;
use anchor_lang::system_program;

/// Transfers SOL from a vault (PDA) to a destination account using a signed CPI call.
///
/// # Arguments
///
/// * `from` - The source account (typically a PDA vault) from which SOL will be transferred.
/// * `to` - The destination account that will receive the SOL.
/// * `system_program` - The system program account required for the transfer CPI call.
/// * `amount` - The amount of lamports (SOL) to transfer.
/// * `seeds` - The signer seeds for the PDA `from` account to authorize the transfer.
///
/// # Errors
///
/// Returns an error if the transfer fails, e.g., due to insufficient funds,
/// invalid signer seeds, or system program failure.
pub fn transfer_sol_from_vault<'a, 'b, 'c, 'info>(
    from: AccountInfo<'info>,
    to: AccountInfo<'info>,
    system_program: AccountInfo<'info>,
    amount: u64,
    seeds: &'a [&'b [&'c [u8]]],
) -> Result<()> {
    let cpi_accounts = system_program::Transfer {
        from: from.clone(),
        to: to.clone(),
    };

    let cpi_ctx = CpiContext::new_with_signer(system_program.clone(), cpi_accounts, seeds);

    system_program::transfer(cpi_ctx, amount)?;

    Ok(())
}
