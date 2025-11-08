# Keys & Security: Simple Guide for Founders

**TL;DR:** You have 4 keys. Lose 2 of them on mainnet = your project is dead forever. Here's what you need to know.

---

## The 4 Keys (Ranked by Importance)

### 🔴 1. Program Key - THE MOST IMPORTANT
**Location:** `target/deploy/fee_manager-keypair.json`

**What it does:** This IS your smart contract's identity. Like your company's legal registration - permanent and unchangeable.

**If you lose it:**
- ❌ **Devnet:** Annoying. Redeploy everything.
- ☠️ **Mainnet:** YOUR PROJECT IS DEAD. Cannot fix bugs, cannot upgrade, cannot do anything. Ever.

**What to do:**
- ✅ Back it up to 3+ different places (encrypted)
- ✅ Use a hardware wallet (Ledger/Trezor)
- ✅ Keep offline backup in a safe
- ✅ NEVER share it, NEVER commit to GitHub

---

### 🔴 2. Deployer Key - SECOND MOST IMPORTANT
**Location:** `keys/deployer.json`

**What it does:** The "admin password" to upgrade your smart contract.

**If you lose it:**
- ❌ **Devnet:** Annoying. Redeploy everything.
- ☠️ **Mainnet:** Cannot upgrade your contract. Ever. Stuck with bugs forever.

**What to do:**
- ✅ Back it up to 3+ different places (encrypted)
- ✅ Use a hardware wallet or multisig
- ✅ Consider giving it to a DAO after launch
- ✅ NEVER share it, NEVER commit to GitHub

---

### 🟠 3. Governance Key - IMPORTANT BUT FIXABLE
**Location:** `keys/governance.json`

**What it does:** Day-to-day admin stuff - pause the system, change settings, handle emergencies.

**If you lose it:**
- ✅ **Devnet:** Easy fix. Update it.
- 🟡 **Mainnet:** Fixable IF you still have the Deployer Key. Takes a few days.

**What to do:**
- ✅ Use a multisig (3-5 trusted people)
- ✅ Back it up (encrypted)
- ✅ Can be rotated if needed

---

### 🟢 4. Distributor Key - LEAST IMPORTANT
**Location:** `keys/distributor.json`

**What it does:** Bot account that processes payments automatically.

**If you lose it:**
- ✅ **Devnet:** Easy fix. Generate new one.
- ✅ **Mainnet:** Easy fix. Use Governance Key to rotate it. Fixed in hours.

**What to do:**
- ✅ Keep one backup
- ✅ Rotate it regularly (monthly)
- ✅ Keep minimal funds in it

---

## Simple Decision Matrix

| If This Key is Lost | Can You Fix It? | Time to Fix | Business Impact |
|---------------------|-----------------|-------------|-----------------|
| 🔴 **Program Key** | ❌ NO | Never | Project dies |
| 🔴 **Deployer Key** | ❌ NO | Never | Stuck forever |
| 🟠 **Governance Key** | ✅ Yes (if you have Deployer) | Days | Temporary pause |
| 🟢 **Distributor Key** | ✅ Yes (easy) | Hours | Minor disruption |

---

## What You MUST Do Before Mainnet

### Critical (Do These or Don't Launch)

1. **Program Key + Deployer Key:**
   - [ ] Buy a hardware wallet (Ledger Nano X ~$150)
   - [ ] Back up to 3 different locations
   - [ ] Test that you can restore from backup
   - [ ] Store one copy in a physical safe
   - [ ] NEVER put these on any computer connected to internet

2. **Governance Key:**
   - [ ] Set up multisig (use Squads.so - it's easy)
   - [ ] Need 3-5 trusted people as signers
   - [ ] Document who has access

3. **Distributor Key:**
   - [ ] Set up automated bot
   - [ ] Keep only $100-500 in it for fees
   - [ ] Set up monitoring alerts

---

## Cost Breakdown

**Minimum Security Setup:**
- Hardware Wallet: $150
- Multisig Setup: Free (Squads.so)
- Encrypted Cloud Storage: $10/month
- **Total: ~$150 upfront + $10/month**

**Recommended Security Setup:**
- 2x Hardware Wallets: $300
- Multisig Setup: Free
- Hardware Security Module: $500-1000 (optional)
- Security Audit: $10,000-50,000 (recommended)
- **Total: ~$300-50,000 depending on your risk tolerance**

---

## Real Talk: What Happens If You Mess Up

### Scenario 1: Lost Program Key on Mainnet
**What happened:** Laptop stolen, no backup.

**Result:**
- Your smart contract is frozen forever
- Cannot fix any bugs
- Cannot add new features
- Users stuck with current version
- Need to deploy entirely new contract (new address)
- All users need to migrate = most won't = project dead

**Cost:** Potentially millions in lost business

---

### Scenario 2: Lost Deployer Key on Mainnet
**What happened:** Hard drive died, backup was corrupted.

**Result:**
- Cannot upgrade the contract
- If there's a bug, you're stuck with it
- If there's a security issue, you can't fix it
- Project effectively dead

**Cost:** Potentially millions in lost business

---

### Scenario 3: Lost Governance Key on Mainnet
**What happened:** Key person left the company, took the key.

**Result:**
- Cannot do admin operations for a few days
- Use Deployer Key to upgrade and set new Governance Key
- Minor disruption, fully recoverable

**Cost:** Few days of downtime, ~$1000-10,000 in lost revenue

---

### Scenario 4: Lost Distributor Key on Mainnet
**What happened:** Server compromised, key exposed.

**Result:**
- Immediately rotate the key using Governance
- Fixed in a few hours
- Minimal impact

**Cost:** Few hours of downtime, <$1000 in lost revenue

---

## Your Action Plan (In Order)

### Phase 1: Development (Now)
```
✅ Use the keys in ./keys/ folder
✅ Test everything on devnet
✅ Don't worry too much about security yet
✅ Focus on building
```

### Phase 2: Pre-Mainnet (2 weeks before launch)
```
✅ Buy hardware wallet
✅ Set up multisig for governance
✅ Create backup strategy
✅ Test backup restoration
✅ Get security audit (if budget allows)
```

### Phase 3: Mainnet Launch
```
✅ Generate new keys on hardware wallet
✅ Back up to 3+ locations
✅ Deploy to mainnet
✅ Verify everything works
✅ Store keys offline
```

### Phase 4: Post-Launch
```
✅ Monthly: Check distributor activity
✅ Quarterly: Test backup restoration
✅ Annually: Full security review
```

---

## Quick Reference: What Each Key Can Do

### Program Key 🔴
- ✅ Identifies your contract (public part is safe to share)
- ❌ Doesn't sign transactions
- ❌ Doesn't control money
- ✅ Required for upgrades (with Deployer Key)

### Deployer Key 🔴
- ✅ Can upgrade the contract
- ✅ Can transfer upgrade rights
- ✅ Can make contract immutable (permanent)
- ❌ Cannot do day-to-day operations

### Governance Key 🟠
- ✅ Pause/unpause system
- ✅ Change fee settings
- ✅ Handle emergencies
- ✅ Update Distributor Key
- ❌ Cannot upgrade contract

### Distributor Key 🟢
- ✅ Process payments
- ✅ Execute distributions
- ❌ Cannot change settings
- ❌ Cannot pause system

---

## FAQs for Founders

**Q: Can I just use one key for everything?**
A: No. Security best practice requires separation. Each key has different risk levels.

**Q: What if I don't want to deal with hardware wallets?**
A: For mainnet, you MUST use hardware wallets for Program and Deployer keys. Non-negotiable if you want your project to survive.

**Q: Can I change the keys later?**
A: 
- Program Key: ❌ Never (it's your identity)
- Deployer Key: ✅ Yes (transfer upgrade authority)
- Governance Key: ✅ Yes (easy to rotate)
- Distributor Key: ✅ Yes (rotate anytime)

**Q: What's a multisig and why do I need it?**
A: Instead of one person having the key, you need 3 out of 5 people to agree. Prevents one person from going rogue or losing access.

**Q: How much should I spend on security?**
A: Minimum $150 for hardware wallet. Recommended $10k-50k for full audit if you're handling real money.

**Q: What if someone hacks my computer?**
A: If keys are on hardware wallet = safe. If keys are on computer = you're screwed. This is why hardware wallets exist.

**Q: Do I need all this for devnet testing?**
A: No. For devnet, basic backups are fine. This is all for mainnet where real money is involved.

---

## Red Flags (Don't Do These)

❌ Storing keys in Dropbox/Google Drive unencrypted  
❌ Emailing keys to yourself  
❌ Keeping keys only on one computer  
❌ Sharing keys via Slack/Discord  
❌ Committing keys to GitHub  
❌ Using same key for multiple purposes  
❌ Giving keys to contractors without vetting  
❌ Not testing backup restoration  
❌ Launching mainnet without hardware wallet  

---

## Green Flags (Do These)

✅ Hardware wallet for critical keys  
✅ 3+ encrypted backups in different locations  
✅ Multisig for governance  
✅ Regular security reviews  
✅ Tested backup restoration  
✅ Clear documentation of who has access  
✅ Security audit before mainnet  
✅ Incident response plan  

---

## Bottom Line

**For Devnet (Testing):**
- Use the keys generated by `./setup.sh`
- Keep basic backups
- Don't stress too much

**For Mainnet (Real Money):**
- Get a hardware wallet ($150)
- Back up Program + Deployer keys to 3+ places
- Set up multisig for Governance
- Get security audit if handling significant money
- Test everything before launch

**Remember:** Losing Program or Deployer keys on mainnet = your project is permanently dead. No recovery. No second chances. Spend the $150 on a hardware wallet.

---

## Need Help?

**Before you launch mainnet, ask yourself:**
- [ ] Do I have 3+ backups of critical keys?
- [ ] Are they encrypted?
- [ ] Have I tested restoration?
- [ ] Do I have a hardware wallet?
- [ ] Is governance a multisig?

If you answered "no" to any of these, **don't launch yet.**

---

**Document Version:** 1.0 (Founder-Friendly)  
**Target Audience:** Non-technical founders and decision makers  
**Time to Read:** 10 minutes  
**Time to Implement:** 1-2 weeks before mainnet

