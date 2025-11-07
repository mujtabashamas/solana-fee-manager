#!/usr/bin/env ts-node

/**
 * Comprehensive Test Runner for Fee Manager v2
 * 
 * This script runs all tests in a specific order to ensure proper setup
 * and teardown between test suites.
 * 
 * Usage:
 *   yarn test:all              - Run all tests
 *   yarn test:governance       - Run only governance tests
 *   yarn test:distributor      - Run only distributor tests
 *   yarn test:specific <name>  - Run specific test file
 */

import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

interface TestSuite {
  name: string;
  description: string;
  files: string[];
  category: 'governance' | 'distributor' | 'security';
}

// Define test suites in execution order
const testSuites: TestSuite[] = [
  {
    name: 'Governance - Initialization',
    description: 'Tests for program initialization and configuration',
    category: 'governance',
    files: ['tests/governance/initialize_config.ts'],
  },
  {
    name: 'Governance - Configuration Updates',
    description: 'Tests for updating program configuration',
    category: 'governance',
    files: ['tests/governance/update_config.ts'],
  },
  {
    name: 'Governance - Fee Ratios',
    description: 'Tests for setting and validating fee distribution ratios',
    category: 'governance',
    files: ['tests/governance/set_ratios.ts'],
  },
  {
    name: 'Governance - Fee Splitting',
    description: 'Tests for splitting fees across vaults',
    category: 'governance',
    files: ['tests/governance/split_fees.ts'],
  },
  {
    name: 'Governance - Pause/Unpause',
    description: 'Tests for emergency pause functionality',
    category: 'governance',
    files: ['tests/governance/pause.ts'],
  },
  {
    name: 'Governance - Fund Migration',
    description: 'Tests for migrating funds between vaults',
    category: 'governance',
    files: ['tests/governance/migrate_funds.ts'],
  },
  {
    name: 'Governance - Timelock',
    description: 'Tests for governance timelock security feature',
    category: 'governance',
    files: ['tests/governance/governance-timelock.test.ts'],
  },
  {
    name: 'Distributor - Basic Payouts',
    description: 'Tests for basic payout functionality',
    category: 'distributor',
    files: ['tests/distributor/payout.ts'],
  },
  {
    name: 'Distributor - Security Features',
    description: 'Tests for payout security features (rate limiting, max amounts, etc.)',
    category: 'distributor',
    files: ['tests/distributor/payout-v2.test.ts'],
  },
];

// Test execution statistics
interface TestStats {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  duration: number;
}

class TestRunner {
  private stats: TestStats = {
    total: 0,
    passed: 0,
    failed: 0,
    skipped: 0,
    duration: 0,
  };

  private failedSuites: string[] = [];
  private startTime: number = 0;

  constructor() {
    this.startTime = Date.now();
  }

  // Print formatted header
  private printHeader(text: string, color: keyof typeof colors = 'cyan') {
    console.log('');
    console.log(colors[color] + '═'.repeat(70) + colors.reset);
    console.log(colors[color] + '  ' + text + colors.reset);
    console.log(colors[color] + '═'.repeat(70) + colors.reset);
    console.log('');
  }

  // Print formatted section
  private printSection(text: string) {
    console.log('');
    console.log(colors.blue + '─'.repeat(70) + colors.reset);
    console.log(colors.blue + '  ' + text + colors.reset);
    console.log(colors.blue + '─'.repeat(70) + colors.reset);
    console.log('');
  }

  // Check prerequisites
  private checkPrerequisites(): boolean {
    this.printHeader('CHECKING PREREQUISITES');

    const checks = [
      { name: 'Solana CLI', command: 'solana --version' },
      { name: 'Anchor', command: 'anchor --version' },
      { name: 'Node.js', command: 'node --version' },
      { name: 'TypeScript', command: 'tsc --version' },
    ];

    let allPassed = true;

    for (const check of checks) {
      process.stdout.write(`  Checking ${check.name}... `);
      try {
        execSync(check.command, { stdio: 'pipe' });
        console.log(colors.green + '✓' + colors.reset);
      } catch (error) {
        console.log(colors.red + '✗' + colors.reset);
        allPassed = false;
      }
    }

    // Check if node_modules exists
    process.stdout.write('  Checking dependencies... ');
    if (fs.existsSync('node_modules')) {
      console.log(colors.green + '✓' + colors.reset);
    } else {
      console.log(colors.yellow + '⚠ Installing...' + colors.reset);
      try {
        execSync('yarn install', { stdio: 'inherit' });
        console.log(colors.green + '✓ Installed' + colors.reset);
      } catch (error) {
        console.log(colors.red + '✗ Failed' + colors.reset);
        allPassed = false;
      }
    }

    return allPassed;
  }

  // Build the program
  private buildProgram(): boolean {
    this.printHeader('BUILDING PROGRAM');
    
    console.log(colors.yellow + '  Running: anchor build' + colors.reset);
    console.log('');

    try {
      execSync('anchor build', { stdio: 'inherit' });
      console.log('');
      console.log(colors.green + '  ✓ Build successful' + colors.reset);
      return true;
    } catch (error) {
      console.log('');
      console.log(colors.red + '  ✗ Build failed' + colors.reset);
      return false;
    }
  }

  // Run a single test suite
  private runTestSuite(suite: TestSuite): boolean {
    this.printSection(`${suite.name}`);
    console.log(colors.cyan + `  ${suite.description}` + colors.reset);
    console.log('');

    const suiteStartTime = Date.now();
    let passed = true;

    for (const file of suite.files) {
      const fileName = path.basename(file, '.ts');
      process.stdout.write(`  Running ${fileName}... `);

      try {
        // Run the test file using ts-mocha
        const command = `yarn run ts-mocha -p ./tsconfig.json -t 1000000 ${file} -r ./tests/fixtures/hooks.ts`;
        execSync(command, { stdio: 'pipe' });
        
        console.log(colors.green + '✓ PASSED' + colors.reset);
        this.stats.passed++;
      } catch (error) {
        console.log(colors.red + '✗ FAILED' + colors.reset);
        this.stats.failed++;
        this.failedSuites.push(suite.name);
        passed = false;

        // Show error details
        if (error.stdout) {
          console.log(colors.red + '\n  Error output:' + colors.reset);
          console.log(error.stdout.toString());
        }
      }

      this.stats.total++;
    }

    const suiteDuration = ((Date.now() - suiteStartTime) / 1000).toFixed(2);
    console.log('');
    console.log(colors.yellow + `  Duration: ${suiteDuration}s` + colors.reset);

    return passed;
  }

  // Run all tests
  public runAllTests(): boolean {
    this.printHeader('FEE MANAGER V2 - COMPREHENSIVE TEST SUITE', 'magenta');

    // Check prerequisites
    if (!this.checkPrerequisites()) {
      console.log(colors.red + '\n✗ Prerequisites check failed' + colors.reset);
      return false;
    }

    // Build program
    if (!this.buildProgram()) {
      console.log(colors.red + '\n✗ Build failed' + colors.reset);
      return false;
    }

    // Run all test suites
    this.printHeader('RUNNING TEST SUITES');

    let allPassed = true;
    for (const suite of testSuites) {
      const passed = this.runTestSuite(suite);
      if (!passed) {
        allPassed = false;
      }
    }

    // Print summary
    this.printSummary();

    return allPassed;
  }

  // Run tests by category
  public runTestsByCategory(category: 'governance' | 'distributor' | 'security'): boolean {
    this.printHeader(`RUNNING ${category.toUpperCase()} TESTS`, 'magenta');

    // Check prerequisites
    if (!this.checkPrerequisites()) {
      return false;
    }

    // Build program
    if (!this.buildProgram()) {
      return false;
    }

    // Filter and run test suites
    const filteredSuites = testSuites.filter(suite => suite.category === category);
    
    if (filteredSuites.length === 0) {
      console.log(colors.yellow + `\n⚠ No tests found for category: ${category}` + colors.reset);
      return false;
    }

    let allPassed = true;
    for (const suite of filteredSuites) {
      const passed = this.runTestSuite(suite);
      if (!passed) {
        allPassed = false;
      }
    }

    this.printSummary();
    return allPassed;
  }

  // Print final summary
  private printSummary() {
    const totalDuration = ((Date.now() - this.startTime) / 1000).toFixed(2);
    this.stats.duration = parseFloat(totalDuration);

    this.printHeader('TEST EXECUTION SUMMARY', 'magenta');

    console.log(`  Total Suites:   ${colors.blue}${this.stats.total}${colors.reset}`);
    console.log(`  Passed:         ${colors.green}${this.stats.passed}${colors.reset}`);
    console.log(`  Failed:         ${colors.red}${this.stats.failed}${colors.reset}`);
    console.log(`  Duration:       ${colors.yellow}${totalDuration}s${colors.reset}`);
    console.log('');

    if (this.failedSuites.length > 0) {
      console.log(colors.red + '  Failed Suites:' + colors.reset);
      this.failedSuites.forEach(suite => {
        console.log(colors.red + `    ✗ ${suite}` + colors.reset);
      });
      console.log('');
    }

    // Print test categories
    console.log(colors.cyan + '  Test Categories:' + colors.reset);
    console.log(`    ${colors.blue}→${colors.reset} Governance Tests (7 suites)`);
    console.log(`    ${colors.blue}→${colors.reset} Distributor Tests (2 suites)`);
    console.log('');

    // Final result
    if (this.stats.failed === 0) {
      console.log(colors.green + '╔════════════════════════════════════════╗' + colors.reset);
      console.log(colors.green + '║                                        ║' + colors.reset);
      console.log(colors.green + '║     ✓ ALL TESTS PASSED!                ║' + colors.reset);
      console.log(colors.green + '║                                        ║' + colors.reset);
      console.log(colors.green + '╚════════════════════════════════════════╝' + colors.reset);
    } else {
      console.log(colors.red + '╔════════════════════════════════════════╗' + colors.reset);
      console.log(colors.red + '║                                        ║' + colors.reset);
      console.log(colors.red + '║     ✗ SOME TESTS FAILED                ║' + colors.reset);
      console.log(colors.red + '║                                        ║' + colors.reset);
      console.log(colors.red + '╚════════════════════════════════════════╝' + colors.reset);
    }
    console.log('');
  }
}

// Main execution
function main() {
  const args = process.argv.slice(2);
  const command = args[0] || 'all';

  const runner = new TestRunner();
  let success = false;

  switch (command) {
    case 'all':
      success = runner.runAllTests();
      break;
    case 'governance':
      success = runner.runTestsByCategory('governance');
      break;
    case 'distributor':
      success = runner.runTestsByCategory('distributor');
      break;
    case 'security':
      success = runner.runTestsByCategory('security');
      break;
    default:
      console.log(colors.red + `Unknown command: ${command}` + colors.reset);
      console.log('');
      console.log('Usage:');
      console.log('  yarn test:all              - Run all tests');
      console.log('  yarn test:governance       - Run governance tests');
      console.log('  yarn test:distributor      - Run distributor tests');
      console.log('');
      process.exit(1);
  }

  process.exit(success ? 0 : 1);
}

// Run if called directly
if (require.main === module) {
  main();
}

export { TestRunner, testSuites };

