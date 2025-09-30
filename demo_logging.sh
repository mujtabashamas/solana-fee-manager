#!/bin/bash

echo "🧪 SOLANA FEE MANAGER - LOGGING DEMONSTRATION"
echo "==============================================="
echo ""

echo "This script will show you how to see test logging in action."
echo ""

echo "📋 Available logging options:"
echo "1. Simple test with basic logging"
echo "2. Verbose test runner with detailed logging"
echo "3. Full test suite with enhanced logging"
echo ""

echo "🚀 Let's start with a simple test to see basic logging:"
echo ""

# Run the simple logging test
echo "Running simple logging test..."
yarn run ts-mocha -p ./tsconfig.json -t 1000000 ./tests/simple_logging_test.ts

echo ""
echo "✅ Simple test completed! You should have seen logging output above."
echo ""

echo "🔍 Now let's try the verbose test runner:"
echo "Note: This requires the program to be built and deployed first."
echo ""

read -p "Do you want to try the verbose test runner? (y/n): " -n 1 -r
echo ""

if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🚀 Starting verbose test runner..."
    echo "This will show detailed logging for all features:"
    echo ""
    
    # Check if program is built
    if [ ! -d "./target" ]; then
        echo "⚠️  Program not built yet. Building first..."
        anchor build
        echo ""
    fi
    
    # Run verbose tests
    yarn test:verbose
else
    echo "📝 To see verbose logging later, run:"
    echo "  yarn test:verbose"
    echo "  ./run_tests.sh verbose"
    echo ""
fi

echo ""
echo "📚 LOGGING FEATURES SUMMARY:"
echo "============================"
echo "✅ Console.log statements in test files"
echo "✅ Enhanced test hooks with setup/teardown logging"
echo "✅ Verbose test runner with detailed progress"
echo "✅ Color-coded output for different log levels"
echo "✅ Timestamps and performance metrics"
echo "✅ Test result summaries and error reporting"
echo ""

echo "🎯 To see logging in your own tests:"
echo "1. Add console.log() statements in your test files"
echo "2. Use the enhanced test hooks for setup/teardown logging"
echo "3. Run tests with: yarn test:verbose"
echo "4. Check the TESTING_GUIDE.md for detailed instructions"
echo ""

echo "✨ Happy testing with comprehensive logging!"
