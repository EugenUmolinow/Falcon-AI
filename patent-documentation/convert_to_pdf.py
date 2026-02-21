#!/usr/bin/env python3
"""
Convert Markdown files to PDF for USPTO patent filing
WITH CYRILLIC SUPPORT
"""
import os
import sys
from pathlib import Path
import markdown
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_JUSTIFY
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

# Register fonts with Cyrillic support
def register_fonts():
    """Register fonts that support Cyrillic characters"""
    try:
        # Direct path to DejaVuSans on this system
        font_path = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
        
        if os.path.exists(font_path):
            pdfmetrics.registerFont(TTFont('DejaVuSans', font_path))
            print(f"✓ Registered DejaVuSans font (Cyrillic support enabled)")
            return 'DejaVuSans'
        else:
            # Fallback to Helvetica
            print("⚠️  DejaVuSans not found, using Helvetica (limited Cyrillic)")
            return 'Helvetica'
    except Exception as e:
        print(f"⚠️  Font registration failed: {e}, using Helvetica")
        return 'Helvetica'

FONT_NAME = None

def convert_md_to_pdf(md_file, pdf_file):
    """Convert Markdown file to PDF"""
    print(f"Converting {md_file} → {pdf_file}")
    
    # Read markdown content
    with open(str(md_file), 'r', encoding='utf-8') as f:
        md_content = f.read()
    
    # Convert markdown to HTML (simplified)
    html_content = markdown.markdown(md_content)
    
    # Create PDF
    doc = SimpleDocTemplate(
        str(pdf_file),
        pagesize=letter,
        rightMargin=0.75*inch,
        leftMargin=0.75*inch,
        topMargin=0.75*inch,
        bottomMargin=0.75*inch
    )
    
    # Define styles
    styles = getSampleStyleSheet()
    
    # Custom styles with Cyrillic support
    global FONT_NAME
    if FONT_NAME is None:
        FONT_NAME = register_fonts()
    
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=18,
        fontName=FONT_NAME,
        textColor='#1a1a1a',
        spaceAfter=12,
        alignment=TA_CENTER
    )
    
    heading_style = ParagraphStyle(
        'CustomHeading',
        parent=styles['Heading2'],
        fontSize=14,
        fontName=FONT_NAME,
        textColor='#1a1a1a',
        spaceAfter=10,
        spaceBefore=12
    )
    
    body_style = ParagraphStyle(
        'CustomBody',
        parent=styles['BodyText'],
        fontSize=10,
        fontName=FONT_NAME,
        textColor='#333333',
        alignment=TA_JUSTIFY,
        spaceAfter=8
    )
    
    code_style = ParagraphStyle(
        'CustomCode',
        parent=styles['Code'],
        fontSize=8,
        textColor='#000000',
        fontName='Courier',
        leftIndent=20,
        spaceAfter=6
    )
    
    # Build content
    story = []
    
    # Parse markdown content into paragraphs
    lines = md_content.split('\n')
    current_para = []
    
    for line in lines:
        # Skip empty lines between sections
        if not line.strip():
            if current_para:
                text = ' '.join(current_para)
                story.append(Paragraph(text, body_style))
                story.append(Spacer(1, 0.1*inch))
                current_para = []
            continue
        
        # Headers
        if line.startswith('# '):
            if current_para:
                story.append(Paragraph(' '.join(current_para), body_style))
                current_para = []
            story.append(Paragraph(line[2:], title_style))
            story.append(Spacer(1, 0.2*inch))
        
        elif line.startswith('## '):
            if current_para:
                story.append(Paragraph(' '.join(current_para), body_style))
                current_para = []
            story.append(Paragraph(line[3:], heading_style))
            story.append(Spacer(1, 0.1*inch))
        
        elif line.startswith('### '):
            if current_para:
                story.append(Paragraph(' '.join(current_para), body_style))
                current_para = []
            story.append(Paragraph(line[4:], heading_style))
        
        # Code blocks (skip)
        elif line.startswith('```'):
            continue
        
        # Horizontal rules
        elif line.startswith('---'):
            if current_para:
                story.append(Paragraph(' '.join(current_para), body_style))
                current_para = []
            story.append(Spacer(1, 0.1*inch))
        
        # Bullet points
        elif line.startswith('- ') or line.startswith('* '):
            if current_para:
                story.append(Paragraph(' '.join(current_para), body_style))
                current_para = []
            story.append(Paragraph('• ' + line[2:], body_style))
        
        # Regular text
        else:
            # Clean up markdown formatting
            clean_line = line.replace('**', '').replace('`', '').replace('*', '')
            current_para.append(clean_line)
    
    # Add remaining paragraph
    if current_para:
        story.append(Paragraph(' '.join(current_para), body_style))
    
    # Build PDF
    doc.build(story)
    print(f"✓ Created {pdf_file}")

def main():
    """Convert all README and TECHNICAL_DOCUMENTATION files to PDF"""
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
        
        # Convert README.md → README.pdf
        readme_md = package_dir / 'README.md'
        if readme_md.exists():
            readme_pdf = package_dir / 'README.pdf'
            try:
                convert_md_to_pdf(readme_md, readme_pdf)
            except Exception as e:
                print(f"❌ Error converting {readme_md}: {e}")
        
        # Convert TECHNICAL_DOCUMENTATION.md → TECHNICAL_DOCUMENTATION.pdf
        tech_md = package_dir / 'TECHNICAL_DOCUMENTATION.md'
        if tech_md.exists():
            tech_pdf = package_dir / 'TECHNICAL_DOCUMENTATION.pdf'
            try:
                convert_md_to_pdf(tech_md, tech_pdf)
            except Exception as e:
                print(f"❌ Error converting {tech_md}: {e}")
    
    print("\n✅ PDF conversion complete!")

if __name__ == '__main__':
    main()
