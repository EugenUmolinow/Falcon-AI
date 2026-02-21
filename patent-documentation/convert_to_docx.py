#!/usr/bin/env python3
"""
Convert SOURCE_CODE.md files to DOCX with line numbers for USPTO patent filing
Maximum 70 pages per document
"""
import os
import re
from pathlib import Path
from docx import Document
from docx.shared import Pt, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH

def add_line_numbers_to_code(code_text):
    """Add line numbers to code"""
    lines = code_text.split('\n')
    numbered_lines = []
    line_num = 1
    
    for line in lines:
        # Skip empty lines at start
        if not line.strip() and line_num == 1:
            continue
        numbered_lines.append(f"{line_num:4d} | {line}")
        line_num += 1
    
    return '\n'.join(numbered_lines)

def estimate_pages(text):
    """Rough estimate of page count (assuming ~50 lines per page)"""
    lines = text.count('\n')
    return lines / 50

def truncate_to_max_pages(code_blocks, max_pages=70):
    """Truncate code to fit within max_pages"""
    max_lines = max_pages * 50  # ~50 lines per page
    
    truncated = []
    total_lines = 0
    
    for block in code_blocks:
        block_lines = block.count('\n')
        
        if total_lines + block_lines <= max_lines:
            truncated.append(block)
            total_lines += block_lines
        else:
            # Truncate this block to fit
            remaining_lines = max_lines - total_lines
            if remaining_lines > 10:  # Only add if meaningful
                lines = block.split('\n')[:remaining_lines]
                truncated.append('\n'.join(lines))
                truncated.append('\n\n[... TRUNCATED TO FIT 70 PAGE LIMIT ...]\n')
            break
    
    return truncated

def convert_source_to_docx(md_file, docx_file, max_pages=70):
    """Convert SOURCE_CODE.md to DOCX with line numbers"""
    print(f"Converting {md_file} → {docx_file}")
    
    # Read markdown content
    with open(str(md_file), 'r', encoding='utf-8') as f:
        md_content = f.read()
    
    # Create DOCX
    doc = Document()
    
    # Set default font
    style = doc.styles['Normal']
    style.font.name = 'Courier New'
    style.font.size = Pt(9)
    
    # Set narrow margins for more code per page
    sections = doc.sections
    for section in sections:
        section.top_margin = Inches(0.5)
        section.bottom_margin = Inches(0.5)
        section.left_margin = Inches(0.75)
        section.right_margin = Inches(0.75)
    
    # Extract title
    title_match = re.search(r'^#\s+(.+)$', md_content, re.MULTILINE)
    if title_match:
        title = title_match.group(1)
        title_para = doc.add_paragraph(title)
        title_para.style = 'Heading 1'
        title_para.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    # Add copyright
    copyright_match = re.search(r'\*\*Copyright.*?\*\*', md_content)
    if copyright_match:
        copyright_para = doc.add_paragraph(copyright_match.group(0).replace('**', ''))
        copyright_para.alignment = WD_ALIGN_PARAGRAPH.CENTER
        copyright_para.runs[0].font.size = Pt(10)
        copyright_para.runs[0].font.bold = True
    
    doc.add_paragraph()  # Spacer
    
    # Extract code blocks
    code_pattern = r'```typescript\n(.*?)\n```'
    code_blocks = re.findall(code_pattern, md_content, re.DOTALL)
    
    # Extract file headers
    file_headers = re.findall(r'##\s+FILE:\s+(.+)', md_content)
    
    # Estimate total pages
    total_text = '\n\n'.join(code_blocks)
    estimated_pages = estimate_pages(total_text)
    
    print(f"   Estimated pages: {estimated_pages:.1f}")
    
    # Truncate if needed
    if estimated_pages > max_pages:
        print(f"   ⚠️  Truncating to fit {max_pages} page limit")
        code_blocks = truncate_to_max_pages(code_blocks, max_pages)
    
    # Add each code file
    for i, code_block in enumerate(code_blocks):
        # Add file header
        if i < len(file_headers):
            header_para = doc.add_paragraph(f"FILE: {file_headers[i]}")
            header_para.style = 'Heading 2'
            header_para.runs[0].font.size = Pt(12)
            header_para.runs[0].font.bold = True
        
        # Add code with line numbers
        numbered_code = add_line_numbers_to_code(code_block)
        
        code_para = doc.add_paragraph(numbered_code)
        code_para.style = 'Normal'
        code_para.runs[0].font.name = 'Courier New'
        code_para.runs[0].font.size = Pt(8)
        
        # Add separator
        if i < len(code_blocks) - 1:
            doc.add_paragraph()
            separator = doc.add_paragraph('─' * 80)
            separator.runs[0].font.color.rgb = RGBColor(200, 200, 200)
            doc.add_paragraph()
    
    # Add summary at the end
    summary_pattern = r'\*\*Итого:\*\*\s+(.+?)(?:\n|$)'
    summary_match = re.search(summary_pattern, md_content)
    if summary_match:
        doc.add_page_break()
        summary_para = doc.add_paragraph('SUMMARY')
        summary_para.style = 'Heading 2'
        doc.add_paragraph(summary_match.group(1))
    
    # Add license footer
    license_pattern = r'\*\*Лицензия:\*\*\s+(.+?)(?:\n|$)'
    license_match = re.search(license_pattern, md_content)
    if license_match:
        footer_para = doc.add_paragraph(f"License: {license_match.group(1)}")
        footer_para.runs[0].font.size = Pt(9)
        footer_para.runs[0].font.italic = True
    
    owner_pattern = r'\*\*Правообладатель:\*\*\s+(.+?)(?:\n|$)'
    owner_match = re.search(owner_pattern, md_content)
    if owner_match:
        owner_para = doc.add_paragraph(f"Copyright Owner: {owner_match.group(1)}")
        owner_para.runs[0].font.size = Pt(9)
        owner_para.runs[0].font.italic = True
    
    # Save DOCX
    doc.save(str(docx_file))
    
    # Calculate actual pages (rough estimate)
    actual_pages = len(doc.element.body) / 2  # Very rough estimate
    print(f"✓ Created {docx_file} (~{actual_pages:.0f} pages)")

def main():
    """Convert all SOURCE_CODE files to DOCX"""
    base_dir = Path(__file__).parent
    
    # Find all package directories
    packages = [
        '01-falcon-ai-intelligence-engine',
        '02-falcon-ai-dispatching-autobid',
        '03-falcon-ai-gps-tracking',
        '04-falcon-ai-broker-communication',
        '05-falcon-ai-document-intelligence'
    ]
    
    for package in packages:
        package_dir = base_dir / package
        
        if not package_dir.exists():
            print(f"⚠️  Package directory not found: {package}")
            continue
        
        # Convert SOURCE_CODE.md → SOURCE_CODE.docx
        source_md = package_dir / 'SOURCE_CODE.md'
        if source_md.exists():
            source_docx = package_dir / 'SOURCE_CODE.docx'
            try:
                convert_source_to_docx(source_md, source_docx, max_pages=70)
            except Exception as e:
                print(f"❌ Error converting {source_md}: {e}")
                import traceback
                traceback.print_exc()
    
    print("\n✅ DOCX conversion complete!")

if __name__ == '__main__':
    main()
