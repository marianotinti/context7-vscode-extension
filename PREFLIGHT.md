# Context7 Preflight Check System

This document describes the preflight context checking system implemented for the Context7 VSCode Extension.

## Overview

The preflight system performs comprehensive checks on data resources following the MCP (Model Context Protocol) standard to ensure all required datasets and features are available before processing.

## Features

### 1. MCP Protocol Compliance
- **GET** `http://127.0.0.1:8765/resources` - Fetches resource inventory
- **GET** `http://127.0.0.1:8765/schema` - Validates JSON Schema 2020-12 compliance
- **GET** `http://127.0.0.1:8765/head?path=<glob>&n=20` - Gets sample data from each resource

### 2. Resource Validation
Checks for essential data resources:
- **FX Datasets** - Daily foreign exchange rates
- **Google Trends "dólar"** - Dollar-related search trends
- **Daily Features** - Current daily market indicators
- **Weekly Reports** - Weekly analysis reports

### 3. Context Summary Report
Generates a comprehensive table showing:
- Resource name
- Availability status (Yes/No)
- Data format (parquet, csv, json, html)
- Row count
- Date range (min/max dates)
- First 3 column names

### 4. Error Handling
If required resources are missing or schema-invalid, the system:
- Shows the failed registry entry
- Provides exact module/command to generate missing data
- Suggests specific Python modules (e.g., `python -m src.ingest.gdelt_gkg_weekly`)

### 5. Market Signals Confirmation
Confirms the current location of market signals:
- FX signal data paths
- Google Trends data location
- Daily features builder path
- Weekly reports builder

## Usage

### Quick Start
```bash
# Run preflight check
make context

# Or run directly
npm run preflight
```

### With Mock Server (for testing)
```bash
# Terminal 1: Start mock MCP server
npm run start-mcp-server

# Terminal 2: Run preflight check
make context
```

## Implementation Details

### Files Structure
```
├── src/
│   ├── preflight.ts          # Main preflight checker
│   ├── mock-mcp-server.ts    # Mock server for testing
│   └── extension.ts          # VS Code extension integration
├── Makefile                  # Build and preflight targets
└── PREFLIGHT.md             # This documentation
```

### Key Components

#### PreflightContextChecker Class
- `makeHttpRequest(path)` - Generic HTTP client
- `getInventory()` - Fetches resource list
- `getSchema()` - Validates schema compliance
- `getResourceHead(path, n)` - Gets sample data
- `validateSchema(schema)` - JSON Schema 2020-12 validation
- `analyzeResource(resource)` - Comprehensive resource analysis
- `printContextSummary(summaries)` - Formatted table output
- `checkForMissingResources(summaries)` - Missing resource detection
- `confirmMarketSignals()` - Market signal location confirmation

#### MockMcpServer Class (for testing)
- Provides realistic test data
- Simulates all required MCP endpoints
- Returns proper JSON Schema 2020-12 responses

### Example Output

```
🚀 Starting Context7 Preflight Check
==================================================
📊 Fetching resource inventory...
✅ Found 4 resources in inventory
📋 Fetching JSON Schema...
✅ Schema validation passed (JSON Schema 2020-12)

📋 CONTEXT SUMMARY
====================================================================================================
| Resource Name | Exists | Format | Rows | Min Date | Max Date | First 3 Columns |
|---------------|--------|--------|------|----------|----------|-----------------|
| fx_datasets   | Yes    | parquet | 2500 | 2023-01-01 | 2025-09-11 | date, currency_pair, rate |
| google_trends_dollar | Yes    | csv    | 1200 | 2023-06-01 | 2025-09-11 | date, search_volume, region |
| daily_features | Yes    | json   | 365  | 2023-01-01 | 2025-09-11 | date, volatility, momentum |
| weekly_reports | Yes    | html   | 52   | 2023-W01 | 2024-W52 | week, report_type, status |
====================================================================================================

🔍 CONFIRMING MARKET SIGNALS LOCATION
==================================================
📈 FX Signals: src/data/fx/daily_rates.parquet
📊 Google Trends: src/data/trends/dollar_search_volume.csv
🏗️  Daily Features Builder: src/features/daily_builder.py
📅 Weekly Reports: src/reports/weekly_analysis.py

✅ Market signals location confirmed
✅ Preflight check completed successfully!
```

## Error Scenarios

### Missing MCP Server
```
❌ Preflight check failed: Request failed: connect ECONNREFUSED 127.0.0.1:8765

💡 MCP server not running. Start it with:
   1. Check if port 8765 is in use: lsof -i :8765
   2. Start MCP server: npm run start-mcp-server
   3. Or run: python -m src.mcp.server --port 8765
```

### Missing Required Resources
```
❌ MISSING REQUIRED RESOURCES
==================================================

📂 Resource: fx_datasets
   Status: MISSING
   Registry Entry: Failed to load
   Generation: python -m src.ingest.fx_data_daily

📂 Resource: google_trends_dollar
   Status: MISSING  
   Registry Entry: Failed to load
   Generation: python -m src.ingest.google_trends_dollar
```

## Development

### Building
```bash
make build     # Build TypeScript
make install   # Install dependencies
make clean     # Clean build artifacts
```

### Testing
```bash
# Start mock server and test
npm run start-mcp-server &
make context
```

### Integration with VS Code
The preflight system integrates with the VS Code extension by providing context validation before MCP server interactions. This ensures data reliability for AI-assisted development workflows.

## Requirements Met

✅ **make context** - Implemented in Makefile  
✅ **MCP Resource Inventory** - GET /resources endpoint  
✅ **JSON Schema 2020-12** - GET /schema validation  
✅ **Resource Head Sampling** - GET /head?path=<glob>&n=20  
✅ **Context Summary Table** - Formatted output with all required columns  
✅ **Missing Resource Detection** - Error handling with generation commands  
✅ **Market Signals Confirmation** - FX, GT, and feature builder location verification  

## Future Enhancements

- Real-time resource monitoring
- Resource dependency graph
- Automated resource generation
- Integration with CI/CD pipelines
- Resource quality metrics
- Historical trend analysis