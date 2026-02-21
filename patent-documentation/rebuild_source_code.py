#!/usr/bin/env python3
"""
Rebuild SOURCE_CODE.md files with actual source code embedded
"""
from pathlib import Path

# Package configurations
PACKAGES = {
    '01-falcon-ai-intelligence-engine': {
        'title': 'Falcon AI Intelligence Engine - Source Code',
        'total_lines': 1282,
        'files': [
            ('server/services/gemini-ai-service.ts', 871, 'Core AI Engine'),
            ('server/services/email-to-offer-parser.ts', 124, 'Email Parsing'),
            ('server/services/ai-pricing-recommendations.ts', 287, 'ML Pricing')
        ]
    },
    '02-falcon-ai-dispatching-autobid': {
        'title': 'Falcon AI Dispatching & Auto-Bid System - Source Code',
        'total_lines': 1238,
        'files': [
            ('server/services/auto-dispatch.ts', 439, 'Dispatch Orchestrator'),
            ('server/services/unified-pricing-engine.ts', 356, 'Unified Pricing Engine v2.0'),
            ('server/services/economic-calculator.ts', 317, 'Economic Analysis'),
            ('server/services/proximity-analyzer.ts', 126, 'Haversine Formula')
        ]
    },
    '03-falcon-ai-gps-tracking': {
        'title': 'Falcon AI GPS Tracking System - Source Code',
        'total_lines': 241,
        'files': [
            ('server/services/gps-sync.ts', 227, 'External GPS API Integration'),
            ('server/websocket-utils.ts', 14, 'Real-Time Broadcasting')
        ]
    },
    '04-falcon-ai-broker-communication': {
        'title': 'Falcon AI Broker Communication System - Source Code',
        'total_lines': 1132,
        'files': [
            ('server/services/gmail-send-service.ts', 396, 'Email Sending Service'),
            ('server/services/gmail-client.ts', 245, 'Gmail API Client Wrapper'),
            ('server/routes/gmail.ts', 292, 'OAuth2 & API Routes'),
            ('server/services/gmail-service.ts', 199, 'Email Reading & Parsing')
        ]
    },
    '05-falcon-ai-document-intelligence': {
        'title': 'Falcon AI Document Intelligence System - Source Code',
        'total_lines': 870,
        'files': [
            ('server/services/gemini-ai-service.ts', 300, 'Vision AI Methods (processDocument, extractFields)'),
        ]
    }
}

def rebuild_source_code(package_name, config):
    """Rebuild SOURCE_CODE.md with actual source code"""
    print(f"Rebuilding {package_name}/SOURCE_CODE.md")
    
    base_dir = Path(__file__).parent.parent
    output_file = Path(__file__).parent / package_name / 'SOURCE_CODE.md'
    
    with open(output_file, 'w', encoding='utf-8') as out:
        # Header
        out.write(f"# {config['title']}\n\n")
        out.write("**Copyright © 2024 FalconAI L.L.C-FZ**  \n")
        out.write("**All Rights Reserved.**\n\n")
        out.write(f"Полный исходный код ({config['total_lines']:,} строк)\n\n")
        out.write("---\n\n")
        
        # Each file
        for file_path, line_count, description in config['files']:
            full_path = base_dir / file_path
            
            if not full_path.exists():
                print(f"  ⚠️  File not found: {file_path}")
                continue
            
            # Read source code
            try:
                with open(full_path, 'r', encoding='utf-8') as f:
                    source_code = f.read()
            except Exception as e:
                print(f"  ❌ Error reading {file_path}: {e}")
                continue
            
            # Write to output
            out.write(f"## FILE: {file_path} ({line_count} строк) - {description}\n\n")
            out.write("```typescript\n")
            out.write(source_code)
            if not source_code.endswith('\n'):
                out.write('\n')
            out.write("```\n\n")
            out.write("---\n\n")
            
            print(f"  ✓ Added {file_path} ({line_count} lines)")
        
        # Footer
        out.write(f"**Итого:** {config['total_lines']:,} строк кода  \n")
        out.write("**Язык:** TypeScript 5.0+  \n")
        out.write("**Лицензия:** Proprietary  \n")
        out.write("**Правообладатель:** FalconAI L.L.C-FZ, Dubai, U.A.E.\n")
    
    print(f"  ✓ Created {output_file}")

def main():
    """Rebuild all SOURCE_CODE.md files"""
    for package_name, config in PACKAGES.items():
        rebuild_source_code(package_name, config)
    
    print("\n✅ All SOURCE_CODE.md files rebuilt!")

if __name__ == '__main__':
    main()
