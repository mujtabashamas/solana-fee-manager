# Multi-Signature Governance with Squads Protocol

## Why Multi-Sig?

Your Fee Manager smart contract currently uses a single governance keypair. While functional, this creates a **single point of failure**:

- ❌ If the key is compromised, attackers can drain all vaults
- ❌ If the key is lost, governance is permanently locked
- ❌ No checks and balances on governance decisions
- ❌ One person has complete control

**Multi-sig solves all of these problems** by requiring multiple approvals for any governance action.

---

## Recommended Setup: Squads Protocol

[Squads Protocol](https://squads.so/) is the leading multi-sig solution on Solana, trusted by major protocols.

### **Benefits:**
- ✅ **M-of-N signatures** (e.g., 3 of 5 founders must approve)
- ✅ **Time-locked transactions** (additional safety layer)
- ✅ **Proposal system** (discuss before executing)
- ✅ **Audit trail** (all actions logged on-chain)
- ✅ **Web interface** (no CLI needed)
- ✅ **Mobile app** (approve on the go)

---

## Setup Guide

### **Step 1: Create Squads Multi-Sig**

1. Go to https://v3.squads.so/
2. Click **"Create Squad"**
3. Configure your squad:
   ```
   Squad Name: APP Governance
   Threshold: 3 of 5 (recommended)
   Members:
     - Founder 1: [pubkey]
     - Founder 2: [pubkey]
     - Founder 3: [pubkey]
     - Founder 4: [pubkey]
     - Founder 5: [pubkey]
   ```

4. Deploy the squad (costs ~0.05 SOL)
5. **Save the Squad Address** - this will be your new governance key

### **Step 2: Transfer Governance**

⚠️ **CRITICAL: This is a two-step process with a 48-hour timelock!**

#### **Phase 1: Set Pending Governance (Day 1)**

```bash
# Update to use Squads address as pending governance
anchor run program:updateConfig

# Or manually:
solana program invoke \
  --program-id 11111111111111111111111111111111 \
  --keypair ./keys/governance.json \
  --data '{"governance": "YOUR_SQUAD_ADDRESS", "distributor": null}'
```

**What happens:**
- ✅ Squads address is set as `pending_governance`
- ✅ 48-hour timer starts
- ✅ Current governance still has control
- ✅ Can be cancelled if needed

#### **Phase 2: Execute Change (Day 3+)**

**After 48 hours**, execute the governance change:

```bash
# Execute the pending governance change
anchor run program:executeGovernanceChange

# Or manually:
solana program invoke \
  --program-id 11111111111111111111111111111111 \
  --keypair ./keys/governance.json \
  execute_governance_change
```

**What happens:**
- ✅ Squads address becomes the new governance
- ✅ Old governance key loses control
- ✅ All future governance actions require multi-sig

### **Step 3: Secure Old Governance Key**

```bash
# Backup the old governance key
cp ./keys/governance.json ./keys/governance-backup-$(date +%Y%m%d).json

# Store in cold storage (hardware wallet, safe deposit box, etc.)
# DO NOT DELETE - needed for emergency recovery
```

---

## Using Multi-Sig for Governance Operations

### **Example: Update Fee Ratios**

#### **1. Create Proposal in Squads**

```
Action: Program Instruction
Program: 11111111111111111111111111111111
Instruction: set_ratios
Parameters:
  - cashbackBps: 2500
  - referralBps: 1500
  - giveawayBps: 2000
  - safetyReserveBps: 2000
  - treasuryBps: 2000
```

#### **2. Members Vote**

- Founder 1: ✅ Approve
- Founder 2: ✅ Approve
- Founder 3: ✅ Approve
- *Threshold reached (3/5)*

#### **3. Execute Transaction**

- Any member can execute after threshold is met
- Transaction is sent to the blockchain
- Fee ratios are updated

---

## Multi-Sig Best Practices

### **Threshold Selection**

| Setup | Threshold | Use Case |
|-------|-----------|----------|
| **2 of 3** | 67% | Small team, need speed |
| **3 of 5** | 60% | **Recommended for most projects** |
| **4 of 7** | 57% | Large team, maximum security |
| **5 of 9** | 56% | DAO governance |

**Recommendation**: Start with **3 of 5** - good balance of security and operational efficiency.

### **Member Selection**

✅ **DO:**
- Include founders/core team
- Distribute geographically (different time zones)
- Mix technical and business roles
- Include at least one legal/compliance person
- Have backup members

❌ **DON'T:**
- Give keys to contractors/temporary staff
- Store all keys in same location
- Use same device for multiple keys
- Share keys via insecure channels

### **Key Storage**

| Member | Primary | Backup |
|--------|---------|--------|
| Founder 1 | Hardware Wallet (Ledger) | Paper wallet in safe |
| Founder 2 | Hardware Wallet (Ledger) | Encrypted USB in bank |
| Founder 3 | Hardware Wallet (Trezor) | Paper wallet in safe |
| Founder 4 | Hardware Wallet (Ledger) | Encrypted cloud backup |
| Founder 5 | Hardware Wallet (Trezor) | Paper wallet with lawyer |

---

## Emergency Procedures

### **Scenario 1: Member Lost Key**

**Impact**: Low (if threshold is 3/5, you still have 4 members)

**Action**:
1. Continue operations with remaining members
2. Create proposal to remove lost member
3. Add new member to replace them
4. Update documentation

### **Scenario 2: Member Key Compromised**

**Impact**: Medium (attacker has 1 of 5 keys)

**Action**:
1. **IMMEDIATELY**: Create proposal to remove compromised member
2. Fast-track approval (get all other members to approve ASAP)
3. Execute removal
4. Add new member with fresh key
5. Investigate how compromise occurred

### **Scenario 3: Multiple Keys Lost/Compromised**

**Impact**: **CRITICAL** (below threshold)

**Action**:
1. Use **emergency governance backup key** (the old single-sig key you saved)
2. Execute governance change to new multi-sig
3. Conduct full security audit
4. Update all procedures

### **Scenario 4: Squads Protocol Compromised**

**Impact**: **CRITICAL**

**Action**:
1. **PAUSE THE PROGRAM** immediately using emergency key
2. Use `migrate_funds` to move assets to safe addresses
3. Set up new governance (could be new Squads or different solution)
4. Resume operations after security review

---

## Governance Operations Checklist

### **Before Creating Proposal:**
- [ ] Verify the action is necessary
- [ ] Calculate impact on users/protocol
- [ ] Prepare rollback plan
- [ ] Test on devnet if possible
- [ ] Document the change

### **During Voting:**
- [ ] Share context with all members
- [ ] Allow time for questions (24-48 hours)
- [ ] Verify proposal parameters are correct
- [ ] Ensure at least threshold members are available

### **After Execution:**
- [ ] Verify transaction succeeded
- [ ] Check vault balances
- [ ] Monitor for unexpected behavior
- [ ] Update documentation
- [ ] Announce to community if public-facing

---

## Cost Analysis

### **Setup Costs:**
| Item | Cost | Frequency |
|------|------|-----------|
| Create Squad | ~0.05 SOL | One-time |
| Add Members | ~0.001 SOL each | One-time |
| Governance Transfer | ~0.01 SOL | One-time |
| **Total Setup** | **~0.06 SOL** | **One-time** |

### **Operational Costs:**
| Item | Cost | Frequency |
|------|------|-----------|
| Create Proposal | ~0.005 SOL | Per proposal |
| Vote (per member) | ~0.000005 SOL | Per vote |
| Execute Transaction | ~0.01 SOL | Per execution |
| **Typical Operation** | **~0.015 SOL** | **Per governance action** |

**Annual Estimate**: ~0.2-0.5 SOL (assuming 15-30 governance actions/year)

---

## Alternative Multi-Sig Solutions

### **1. Squads Protocol (Recommended)** ⭐⭐⭐⭐⭐
- **Pros**: Best UX, mobile app, most trusted, active development
- **Cons**: Small protocol risk
- **Best for**: Most projects

### **2. Goki (Tribeca)**
- **Pros**: Open source, battle-tested
- **Cons**: Less user-friendly, CLI-heavy
- **Best for**: Technical teams

### **3. Serum Multi-Sig**
- **Pros**: Simple, lightweight
- **Cons**: Basic features only, no UI
- **Best for**: Simple use cases

### **4. Custom Implementation**
- **Pros**: Full control
- **Cons**: Development cost, security risk, maintenance burden
- **Best for**: Large protocols with resources

**Recommendation**: Use **Squads Protocol** unless you have specific requirements.

---

## Migration Timeline

### **Week 1: Preparation**
- [ ] Set up Squads account
- [ ] Add all members
- [ ] Test with small transactions
- [ ] Document procedures
- [ ] Train team members

### **Week 2: Transition**
- [ ] Announce to stakeholders
- [ ] Set pending governance (Day 1)
- [ ] Wait 48 hours (timelock)
- [ ] Execute governance change (Day 3+)
- [ ] Verify new governance works

### **Week 3: Validation**
- [ ] Perform test governance action
- [ ] Verify all members can vote
- [ ] Update emergency procedures
- [ ] Archive old governance key
- [ ] Update public documentation

---

## Monitoring & Alerts

### **Set Up Alerts For:**
- ✅ New proposals created
- ✅ Proposals reaching threshold
- ✅ Proposals executed
- ✅ Failed transactions
- ✅ Unusual voting patterns
- ✅ Member key usage

### **Recommended Tools:**
- **Squads Notifications**: Built-in alerts
- **Discord/Telegram Bot**: Real-time updates
- **Solana Beach**: Transaction monitoring
- **Custom Scripts**: Using Solana RPC

---

## FAQ

### **Q: What if Squads goes down?**
**A**: Your funds are safe. The multi-sig is on-chain. You can interact directly via CLI or wait for Squads to come back online.

### **Q: Can we change the threshold later?**
**A**: Yes, through a proposal. Requires current threshold to approve.

### **Q: What happens if we lose threshold members?**
**A**: Use the emergency backup governance key to regain control and set up new multi-sig.

### **Q: How long does voting take?**
**A**: Depends on your team. Typically 24-72 hours for non-urgent matters.

### **Q: Can we have different thresholds for different actions?**
**A**: Not directly. Consider using multiple Squads for different risk levels (e.g., one for treasury, one for config changes).

### **Q: Is multi-sig required?**
**A**: Not required, but **strongly recommended** for production. Single-sig is acceptable only for:
- Development/testing
- Personal projects
- Low-value protocols

---

## Resources

### **Squads Protocol:**
- Website: https://squads.so/
- V3 App: https://v3.squads.so/
- Docs: https://docs.squads.so/
- Discord: https://discord.gg/squads

### **Solana Security:**
- Best Practices: https://docs.solana.com/developing/programming-model/security
- Anchor Security: https://www.anchor-lang.com/docs/security

### **Your Contract:**
- Program ID: `11111111111111111111111111111111`
- Current Governance: `11111111111111111111111111111111`
- Timelock: 48 hours

---

## Next Steps

1. **Read this entire document** ✅
2. **Discuss with team** - Get buy-in from all founders
3. **Set up Squads** - Create your multi-sig
4. **Test on devnet** - Practice the process
5. **Execute migration** - Follow the timeline above
6. **Update procedures** - Document your specific setup
7. **Train team** - Ensure everyone knows how to use it

---

**Remember**: Multi-sig is not just about security - it's about **shared responsibility, transparency, and trust**. Take the time to set it up properly, and your protocol will be much more resilient.

🔒 **Security is a journey, not a destination.**

