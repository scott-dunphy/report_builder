import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { reportId } = await request.json();

    // Dynamically require puppeteer — it's an optional dependency
    // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
    let puppeteer: any;
    try {
      puppeteer = require('puppeteer');
    } catch {
      return NextResponse.json(
        { error: 'Puppeteer not installed. Install with: npm install puppeteer' },
        { status: 501 }
      );
    }

    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();

    const host = request.headers.get('host') || 'localhost:3000';
    const protocol = host.includes('localhost') ? 'http' : 'https';
    const previewUrl = `${protocol}://${host}/preview/${reportId}`;

    await page.goto(previewUrl, { waitUntil: 'networkidle0', timeout: 30000 });

    // Wait for charts to render
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Hide the controls bar and clean up for PDF
    await page.evaluate(() => {
      const controls = document.querySelector('[class*="print:hidden"]');
      if (controls) (controls as HTMLElement).style.display = 'none';
      document.body.style.background = 'white';
      const printArea = document.querySelector('.print-area') as HTMLElement;
      if (printArea) {
        printArea.style.padding = '0';
        printArea.style.gap = '0';
      }
    });

    const pdf = await page.pdf({
      format: 'Letter',
      printBackground: true,
      margin: { top: '0', right: '0', bottom: '0', left: '0' },
    });

    await browser.close();

    return new NextResponse(Buffer.from(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="report-${reportId}.pdf"`,
      },
    });
  } catch (error) {
    console.error('PDF export error:', error);
    return NextResponse.json(
      { error: 'Failed to generate PDF. Use browser Print (Ctrl+P) as fallback.' },
      { status: 500 }
    );
  }
}
