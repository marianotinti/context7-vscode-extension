#!/usr/bin/env node

/**
 * Mock MCP Server for Testing
 * 
 * This provides a simple HTTP server that mimics the expected MCP endpoints
 * for testing the preflight context system.
 */

import * as http from 'http';
import { URL } from 'url';

interface MockResource {
    name: string;
    path: string;
    type: string;
    description: string;
}

class MockMcpServer {
    private server: http.Server;
    private port: number;

    constructor(port: number = 8765) {
        this.port = port;
        this.server = http.createServer(this.handleRequest.bind(this));
    }

    private mockResources: MockResource[] = [
        {
            name: 'fx_datasets',
            path: 'data/fx/daily_rates.parquet',
            type: 'parquet',
            description: 'Daily FX exchange rates'
        },
        {
            name: 'google_trends_dollar',
            path: 'data/trends/dollar_search_volume.csv',
            type: 'csv',
            description: 'Google Trends data for dollar searches'
        },
        {
            name: 'daily_features',
            path: 'features/daily/market_indicators.json',
            type: 'json',
            description: 'Daily market feature calculations'
        },
        {
            name: 'weekly_reports',
            path: 'reports/weekly/market_analysis.html',
            type: 'html',
            description: 'Weekly market analysis reports'
        }
    ];

    private mockSchema = {
        $schema: "https://json-schema.org/draft/2020-12/schema",
        type: "object",
        title: "Context7 Data Schema",
        properties: {
            resources: {
                type: "array",
                items: {
                    type: "object",
                    properties: {
                        name: { type: "string" },
                        path: { type: "string" },
                        type: { type: "string" },
                        description: { type: "string" }
                    },
                    required: ["name", "path", "type"]
                }
            }
        }
    };

    private generateMockHeadData(resourceName: string, n: number = 20) {
        const baseData = {
            fx_datasets: {
                columns: ['date', 'currency_pair', 'rate', 'volume'],
                data: Array.from({ length: Math.min(n, 50) }, (_, i) => ({
                    date: new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                    currency_pair: ['USD/EUR', 'USD/GBP', 'USD/JPY'][i % 3],
                    rate: (1.0 + Math.random() * 0.1).toFixed(4),
                    volume: Math.floor(Math.random() * 1000000)
                })),
                metadata: {
                    rows: 2500,
                    minDate: '2023-01-01',
                    maxDate: new Date().toISOString().split('T')[0]
                }
            },
            google_trends_dollar: {
                columns: ['date', 'search_volume', 'region'],
                data: Array.from({ length: Math.min(n, 30) }, (_, i) => ({
                    date: new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                    search_volume: Math.floor(Math.random() * 100),
                    region: ['US', 'EU', 'APAC'][i % 3]
                })),
                metadata: {
                    rows: 1200,
                    minDate: '2023-06-01',
                    maxDate: new Date().toISOString().split('T')[0]
                }
            },
            daily_features: {
                columns: ['date', 'volatility', 'momentum'],
                data: Array.from({ length: Math.min(n, 20) }, (_, i) => ({
                    date: new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                    volatility: (Math.random() * 0.05).toFixed(6),
                    momentum: (Math.random() * 0.1 - 0.05).toFixed(6)
                })),
                metadata: {
                    rows: 365,
                    minDate: '2023-01-01',
                    maxDate: new Date().toISOString().split('T')[0]
                }
            },
            weekly_reports: {
                columns: ['week', 'report_type', 'status'],
                data: Array.from({ length: Math.min(n, 10) }, (_, i) => ({
                    week: `2024-W${52 - i}`,
                    report_type: 'market_analysis',
                    status: 'published'
                })),
                metadata: {
                    rows: 52,
                    minDate: '2023-W01',
                    maxDate: `2024-W52`
                }
            }
        };

        return baseData[resourceName as keyof typeof baseData] || {
            columns: ['id', 'name', 'value'],
            data: [],
            metadata: { rows: 0 }
        };
    }

    private handleRequest(req: http.IncomingMessage, res: http.ServerResponse): void {
        const url = new URL(req.url || '', `http://localhost:${this.port}`);
        
        // Set CORS headers
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        res.setHeader('Content-Type', 'application/json');

        if (req.method === 'OPTIONS') {
            res.writeHead(200);
            res.end();
            return;
        }

        console.log(`📡 ${req.method} ${url.pathname}${url.search}`);

        try {
            switch (url.pathname) {
                case '/resources':
                    this.handleInventory(res);
                    break;
                
                case '/schema':
                    this.handleSchema(res);
                    break;
                
                case '/head':
                    this.handleHead(url, res);
                    break;
                
                default:
                    res.writeHead(404);
                    res.end(JSON.stringify({ error: 'Not found' }));
            }
        } catch (error) {
            console.error('Request handler error:', error);
            res.writeHead(500);
            res.end(JSON.stringify({ error: 'Internal server error' }));
        }
    }

    private handleInventory(res: http.ServerResponse): void {
        const response = {
            resources: this.mockResources
        };
        
        res.writeHead(200);
        res.end(JSON.stringify(response, null, 2));
    }

    private handleSchema(res: http.ServerResponse): void {
        res.writeHead(200);
        res.end(JSON.stringify(this.mockSchema, null, 2));
    }

    private handleHead(url: URL, res: http.ServerResponse): void {
        const path = url.searchParams.get('path');
        const n = parseInt(url.searchParams.get('n') || '20', 10);

        if (!path) {
            res.writeHead(400);
            res.end(JSON.stringify({ error: 'Missing path parameter' }));
            return;
        }

        // Extract resource name from path
        let resourceName = '';
        for (const resource of this.mockResources) {
            if (path.includes(resource.name) || resource.path.includes(path)) {
                resourceName = resource.name;
                break;
            }
        }

        if (!resourceName) {
            res.writeHead(404);
            res.end(JSON.stringify({ error: `No resource found for path: ${path}` }));
            return;
        }

        const headData = this.generateMockHeadData(resourceName, n);
        res.writeHead(200);
        res.end(JSON.stringify(headData, null, 2));
    }

    start(): Promise<void> {
        return new Promise((resolve) => {
            this.server.listen(this.port, '127.0.0.1', () => {
                console.log(`🚀 Mock MCP Server running on http://127.0.0.1:${this.port}`);
                console.log('Available endpoints:');
                console.log(`  GET http://127.0.0.1:${this.port}/resources`);
                console.log(`  GET http://127.0.0.1:${this.port}/schema`);
                console.log(`  GET http://127.0.0.1:${this.port}/head?path=<glob>&n=<number>`);
                resolve();
            });
        });
    }

    stop(): void {
        this.server.close();
        console.log('🛑 Mock MCP Server stopped');
    }
}

// Run if called directly
if (require.main === module) {
    const server = new MockMcpServer();
    
    // Handle shutdown gracefully
    process.on('SIGINT', () => {
        console.log('\n📡 Shutting down mock MCP server...');
        server.stop();
        process.exit(0);
    });

    server.start().then(() => {
        console.log('🔄 Press Ctrl+C to stop the server');
    });
}

export { MockMcpServer };