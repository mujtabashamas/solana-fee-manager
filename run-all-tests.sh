#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Test results tracking
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0
START_TIME=$(date +%s)

# Function to print section headers
print_header() {
    echo ""
    echo -e "${CYAN}═══════════════════════════════════════════════════════════════${NC}"
    echo -e "${CYAN}  $1${NC}"
    echo -e "${CYAN}═══════════════════════════════════════════════════════════════${NC}"
    echo ""
}

# Function to print test results
print_result() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✓ $2 PASSED${NC}"
        ((PASSED_TESTS++))
    else
        echo -e "${RED}✗ $2 FAILED${NC}"
        ((FAILED_TESTS++))
    fi
    ((TOTAL_TESTS++))
}

# Function to print final summary
print_summary() {
    local END_TIME=$(date +%s)
    local DURATION=$((END_TIME - START_TIME))
    
    echo ""
    echo -e "${MAGENTA}═══════════════════════════════════════════════════════════════${NC}"
    echo -e "${MAGENTA}  TEST SUMMARY${NC}"
    echo -e "${MAGENTA}═══════════════════════════════════════════════════════════════${NC}"
    echo ""
    echo -e "  Total Tests:    ${BLUE}$TOTAL_TESTS${NC}"
    echo -e "  Passed:         ${GREEN}$PASSED_TESTS${NC}"
    echo -e "  Failed:         ${RED}$FAILED_TESTS${NC}"
    echo -e "  Duration:       ${YELLOW}${DURATION}s${NC}"
    echo ""
    
    if [ $FAILED_TESTS -eq 0 ]; then
        echo -e "${GREEN}✓ ALL TESTS PASSED!${NC}"
        echo ""
        return 0
    else
        echo -e "${RED}✗ SOME TESTS FAILED${NC}"
        echo ""
        return 1
    fi
}

# Main script
clear
print_header "FEE MANAGER V2 - COMPREHENSIVE TEST SUITE"

echo -e "${YELLOW}Starting test execution...${NC}"
echo -e "${YELLOW}Cluster: $(solana config get | grep 'RPC URL' | awk '{print $3}')${NC}"
echo ""

# Check prerequisites
print_header "CHECKING PREREQUISITES"

echo -n "Checking Solana CLI... "
if command -v solana &> /dev/null; then
    echo -e "${GREEN}✓${NC}"
else
    echo -e "${RED}✗ Solana CLI not found${NC}"
    exit 1
fi

echo -n "Checking Anchor... "
if command -v anchor &> /dev/null; then
    echo -e "${GREEN}✓${NC}"
else
    echo -e "${RED}✗ Anchor not found${NC}"
    exit 1
fi

echo -n "Checking Node.js... "
if command -v node &> /dev/null; then
    echo -e "${GREEN}✓${NC}"
else
    echo -e "${RED}✗ Node.js not found${NC}"
    exit 1
fi

echo -n "Checking dependencies... "
if [ -d "node_modules" ]; then
    echo -e "${GREEN}✓${NC}"
else
    echo -e "${YELLOW}⚠ Installing dependencies...${NC}"
    yarn install
fi

# Build the program
print_header "BUILDING PROGRAM"
echo -e "${YELLOW}Running: anchor build${NC}"
anchor build
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Build successful${NC}"
else
    echo -e "${RED}✗ Build failed${NC}"
    exit 1
fi

# Run all tests using Anchor's test command
print_header "RUNNING ALL TESTS"
echo -e "${YELLOW}Executing full test suite...${NC}"
echo ""

# Run the tests and capture output
anchor test --skip-local-validator 2>&1 | tee test-output.log

# Check if tests passed
if [ ${PIPESTATUS[0]} -eq 0 ]; then
    echo ""
    echo -e "${GREEN}✓ All tests completed successfully${NC}"
    TEST_RESULT=0
else
    echo ""
    echo -e "${RED}✗ Some tests failed${NC}"
    TEST_RESULT=1
fi

# Parse test results from output
print_header "TEST RESULTS BREAKDOWN"

# Count passing and failing tests from the log
PASSED_COUNT=$(grep -c "✔" test-output.log || echo "0")
FAILED_COUNT=$(grep -c "✗\|failing" test-output.log || echo "0")

echo -e "${GREEN}Passed: $PASSED_COUNT${NC}"
echo -e "${RED}Failed: $FAILED_COUNT${NC}"

# Show test categories that ran
echo ""
echo -e "${CYAN}Test Categories Executed:${NC}"
echo -e "  ${BLUE}→${NC} Governance Tests"
echo -e "    - Initialize Config"
echo -e "    - Update Config"
echo -e "    - Set Ratios"
echo -e "    - Split Fees"
echo -e "    - Pause/Unpause"
echo -e "    - Migrate Funds"
echo -e "    - Governance Timelock"
echo ""
echo -e "  ${BLUE}→${NC} Distributor Tests"
echo -e "    - Basic Payout"
echo -e "    - Payout v2 (Security Features)"
echo -e "    - Rate Limiting"
echo -e "    - Maximum Payout Limits"
echo -e "    - Vault-Specific Restrictions"

# Calculate duration
END_TIME=$(date +%s)
DURATION=$((END_TIME - START_TIME))

# Final summary
print_header "EXECUTION SUMMARY"
echo -e "  Total Duration: ${YELLOW}${DURATION}s${NC}"
echo -e "  Test Output:    ${BLUE}test-output.log${NC}"
echo ""

if [ $TEST_RESULT -eq 0 ]; then
    echo -e "${GREEN}╔════════════════════════════════════════╗${NC}"
    echo -e "${GREEN}║                                        ║${NC}"
    echo -e "${GREEN}║     ✓ ALL TESTS PASSED!                ║${NC}"
    echo -e "${GREEN}║                                        ║${NC}"
    echo -e "${GREEN}╚════════════════════════════════════════╝${NC}"
    echo ""
    exit 0
else
    echo -e "${RED}╔════════════════════════════════════════╗${NC}"
    echo -e "${RED}║                                        ║${NC}"
    echo -e "${RED}║     ✗ SOME TESTS FAILED                ║${NC}"
    echo -e "${RED}║                                        ║${NC}"
    echo -e "${RED}╚════════════════════════════════════════╝${NC}"
    echo ""
    echo -e "${YELLOW}Check test-output.log for detailed error messages${NC}"
    echo ""
    exit 1
fi

