#!/bin/bash

# Automated Fee Splitting - Cron Setup
# This script sets up hourly automated fee splitting

echo "🤖 Setting up automated fee splitting..."

# Get the project directory
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "Project directory: $PROJECT_DIR"

# Create cron job entry
CRON_JOB="0 * * * * cd $PROJECT_DIR && ts-node automation/auto-split-fees.ts >> logs/fee-splitter.log 2>&1"

# Check if cron job already exists
if crontab -l 2>/dev/null | grep -q "auto-split-fees.ts"; then
    echo "⚠️  Cron job already exists"
    echo ""
    echo "Current cron jobs:"
    crontab -l | grep "auto-split-fees.ts"
else
    # Add cron job
    (crontab -l 2>/dev/null; echo "$CRON_JOB") | crontab -
    echo "✅ Cron job added successfully!"
fi

echo ""
echo "📋 Cron Schedule:"
echo "   Runs: Every hour (at minute 0)"
echo "   Command: ts-node automation/auto-split-fees.ts"
echo "   Logs: $PROJECT_DIR/logs/fee-splitter.log"
echo ""
echo "To view logs:"
echo "   tail -f $PROJECT_DIR/logs/fee-splitter.log"
echo ""
echo "To remove cron job:"
echo "   crontab -e  # Then delete the line with 'auto-split-fees.ts'"
echo ""
echo "To test manually:"
echo "   ts-node automation/auto-split-fees.ts"
echo ""

