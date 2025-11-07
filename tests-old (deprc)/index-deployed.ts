// Test suite for already deployed contracts on devnet
// Only includes tests that are safe to run on a live contract

// SKIPPED TESTS (would modify live contract state):
// - initialize_config: contract already initialized
// - update_config: would change governance/distributor keys
// - governance-timelock: would change governance keys  
// - migrate_funds: would drain vaults
// - pause: would pause the live contract

// SAFE TESTS (have cleanup hooks or only add funds):
import './governance/set_ratios';      // Has after() hook to revert changes
import './governance/split_fees';      // Only adds and distributes funds
import './distributor';                // Funds vaults before testing payouts

