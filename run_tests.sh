#!/bin/bash

# 🧪 Solana Fee Manager Test Runner
# This script runs comprehensive tests for your program

set -e  # Exit on any error

echo "🚀 Starting Solana Fee Manager Test Suite"
echo "=========================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check prerequisites
check_prerequisites() {
    print_status "Checking prerequisites..."
    
    # Check if Solana CLI is installed
    if ! command -v solana &> /dev/null; then
        print_error "Solana CLI not found. Please install it first."
        exit 1
    fi
    
    # Check if Anchor is installed
    if ! command -v anchor &> /dev/null; then
        print_error "Anchor not found. Please install it first."
        exit 1
    fi
    
    # Check if Node.js is installed
    if ! command -v node &> /dev/null; then
        print_error "Node.js not found. Please install it first."
        exit 1
    fi
    
    # Check if Yarn is installed
    if ! command -v yarn &> /dev/null; then
        print_error "Yarn not found. Please install it first."
        exit 1
    fi
    
    print_success "All prerequisites are installed"
}

# Check if test validator is running
check_test_validator() {
    print_status "Checking if Solana test validator is running..."
    
    if ! curl -s http://127.0.0.1:8899 > /dev/null; then
        print_warning "Solana test validator is not running"
        print_status "Starting test validator in background..."
        solana-test-validator --reset &
        sleep 5  # Wait for validator to start
        
        if ! curl -s http://127.0.0.1:8899 > /dev/null; then
            print_error "Failed to start test validator"
            exit 1
        fi
        print_success "Test validator started"
    else
        print_success "Test validator is already running"
    fi
}

# Build and deploy the program
build_and_deploy() {
    print_status "Building and deploying the program..."
    
    # Clean previous build
    anchor clean
    
    # Build the program
    if anchor build; then
        print_success "Program built successfully"
    else
        print_error "Build failed"
        exit 1
    fi
    
    # Deploy the program
    if anchor deploy; then
        print_success "Program deployed successfully"
    else
        print_error "Deployment failed"
        exit 1
    fi
}

# Run tests
run_tests() {
    local test_type=$1
    
    case $test_type in
        "all")
            print_status "Running all tests..."
            yarn test:all
            ;;
        "features")
            print_status "Running comprehensive feature tests..."
            yarn test:features
            ;;
        "verbose")
            print_status "Running verbose feature tests..."
            yarn test:verbose
            ;;
        "governance")
            print_status "Running governance tests..."
            yarn test:governance
            ;;
        "distributor")
            print_status "Running distributor tests..."
            yarn test:distributor
            ;;
        "deployer")
            print_status "Running deployer tests..."
            yarn test:deployer
            ;;
        "integration")
            print_status "Running integration tests..."
            yarn test:integration
            ;;
        *)
            print_error "Unknown test type: $test_type"
            print_status "Available options: all, features, verbose, governance, distributor, deployer, integration"
            exit 1
            ;;
    esac
}

# Main execution
main() {
    local test_type=${1:-"all"}
    
    echo ""
    print_status "Starting test setup..."
    
    # Run setup steps
    check_prerequisites
    check_test_validator
    build_and_deploy
    
    echo ""
    print_status "Setup complete! Running tests..."
    echo ""
    
    # Run the specified tests
    run_tests $test_type
    
    echo ""
    print_success "All tests completed successfully! 🎉"
    echo ""
    print_status "Your Solana Fee Manager program is working perfectly!"
}

# Handle script arguments
if [ "$1" = "--help" ] || [ "$1" = "-h" ]; then
    echo "Usage: $0 [test_type]"
    echo ""
    echo "Available test types:"
    echo "  all          - Run all tests (default)"
    echo "  features     - Run comprehensive feature tests"
    echo "  verbose      - Run verbose feature tests with detailed logging"
    echo "  governance   - Run only governance tests"
    echo "  distributor  - Run only distributor tests"
    echo "  deployer     - Run only deployer tests"
    echo "  integration  - Run only integration tests"
    echo ""
    echo "Examples:"
    echo "  $0              # Run all tests"
    echo "  $0 features     # Run feature tests"
    echo "  $0 verbose      # Run verbose tests with detailed logging"
    echo "  $0 governance   # Run governance tests only"
    echo ""
    exit 0
fi

# Run the main function with provided arguments
main "$@"
