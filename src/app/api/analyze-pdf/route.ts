import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import type {
  ReportTemplate,
  GlobalStyles,
  HeaderFooterConfig,
  PageNumberConfig,
  Page,
  PageElement,
} from '@/lib/types';

interface AnalyzeRequest {
  images: string[]; // base64-encoded PNGs
}

const SYSTEM_PROMPT = `You are a document layout analyzer. You receive images of PDF pages and must analyze their visual layout, returning a structured JSON description of every element on each page.

COORDINATE SYSTEM:
- Origin is the TOP-LEFT corner of the page
- Units are pixels at 96 DPI
- Letter size page: 816 pixels wide x 1056 pixels tall
- All x, y, width, height values must be integers in this coordinate space

YOUR TASK:
Examine each page image carefully and identify ALL visual elements:

1. TEXT BLOCKS: Any block of text. For each, estimate:
   - x, y, width, height (bounding box in pixels)
   - content: the text as HTML. Use <h1>, <h2>, <h3> for headings, <p> for paragraphs, <strong>/<em> for emphasis, <ul>/<li> for lists. Preserve line breaks with <br/>.
   - fontSize: estimated font size in pixels (typical body text is 14-16px, headings 24-36px)
   - fontFamily: best guess ("sans-serif", "serif", "monospace")
   - color: hex color string (e.g. "#333333")
   - textAlign: "left", "center", or "right"
   - fontWeight: "normal" or "bold"
   - backgroundColor: hex color if the text sits on a colored background, otherwise omit
   - padding: pixel padding if there's visible padding inside a container, otherwise omit
   - columns: 1, 2, or 3 if text is arranged in columns

2. IMAGES/PHOTOS: Any photograph, logo, or illustration. For each:
   - x, y, width, height
   - src: leave as empty string ""
   - objectFit: "cover" for photos that fill their container, "contain" for logos/icons
   - borderRadius: if the image has rounded corners, estimate in pixels
   - opacity: if the image appears semi-transparent, estimate 0-1

3. CHARTS: Any data visualization (bar chart, pie chart, line chart, etc.). For each:
   - x, y, width, height
   - chartType: "bar", "pie", "line", "stacked-bar", or "donut"
   - data: array of { label: string, value: number } rows. Estimate the data values from the visual.
   - config.title: chart title if visible
   - config.colors: array of hex colors used in the chart
   - config.showLegend: true if a legend is visible
   - config.showGrid: true if gridlines are visible
   - config.xAxisLabel, config.yAxisLabel: axis labels if present
   - config.valuePrefix: e.g. "$" if values have a currency prefix
   - config.valueSuffix: e.g. "%" if values have a suffix

4. SHAPES - DIVIDERS/LINES: Horizontal or vertical lines separating content:
   - x, y, width, height (height is typically 1-3px for horizontal lines)
   - shapeType: "line" or "divider"
   - stroke: hex color
   - strokeWidth: thickness in pixels
   - strokeStyle: "solid", "dashed", or "dotted"

5. SHAPES - RECTANGLES: Colored background blocks, cards, or containers:
   - x, y, width, height
   - shapeType: "rectangle"
   - fill: hex background color
   - stroke: hex border color if visible, otherwise omit
   - strokeWidth: border thickness if visible
   - borderRadius: corner radius in pixels if rounded

COLOR SCHEME DETECTION:
Identify the document's color palette:
- primaryColor: the dominant brand/accent color (used for headings, key UI elements)
- secondaryColor: a secondary color used for supporting elements
- accentColor: any additional highlight color
- backgroundColor: the page background color (usually "#FFFFFF")

HEADER/FOOTER DETECTION:
- If you see the same element pattern repeating at the top of every page, describe it as a header
- If you see the same element pattern repeating at the bottom of every page, describe it as a footer
- Estimate their height in pixels

PAGE NUMBER DETECTION:
- If page numbers are visible, identify their position: "header-left", "header-center", "header-right", "footer-left", "footer-center", "footer-right"
- Identify format: "page-of-total" (e.g. "Page 1 of 5"), "page-only" (e.g. "1"), or "custom"

RESPONSE FORMAT:
Return ONLY valid JSON (no markdown code blocks, no explanation text). The JSON must match this exact structure:

{
  "globalStyles": {
    "primaryColor": "#hex",
    "secondaryColor": "#hex",
    "accentColor": "#hex",
    "backgroundColor": "#hex",
    "fontFamily": "string",
    "headingFontFamily": "string",
    "baseFontSize": number,
    "lineHeight": number,
    "pageMargin": { "top": number, "right": number, "bottom": number, "left": number }
  },
  "headerConfig": null | {
    "height": number,
    "startPage": number,
    "elements": [PageElement, ...]
  },
  "footerConfig": null | {
    "height": number,
    "startPage": number,
    "elements": [PageElement, ...]
  },
  "pageNumberConfig": {
    "position": "footer-center" | "footer-right" | ... | "none",
    "format": "page-of-total" | "page-only" | "custom",
    "customFormat": "optional string"
  },
  "pages": [
    {
      "elements": [
        {
          "type": "text",
          "x": number, "y": number, "width": number, "height": number,
          "rotation": 0, "locked": false, "zIndex": number,
          "content": "HTML string",
          "fontSize": number,
          "fontFamily": "string",
          "color": "#hex",
          "textAlign": "left|center|right",
          "fontWeight": "normal|bold"
        },
        {
          "type": "image",
          "x": number, "y": number, "width": number, "height": number,
          "rotation": 0, "locked": false, "zIndex": number,
          "src": "",
          "objectFit": "cover|contain"
        },
        {
          "type": "chart",
          "x": number, "y": number, "width": number, "height": number,
          "rotation": 0, "locked": false, "zIndex": number,
          "chartType": "bar|pie|line|stacked-bar|donut",
          "data": [{ "label": "string", "value": number }],
          "config": { "title": "", "colors": ["#hex"], "showLegend": true, "showGrid": true }
        },
        {
          "type": "shape",
          "x": number, "y": number, "width": number, "height": number,
          "rotation": 0, "locked": false, "zIndex": number,
          "shapeType": "rectangle|line|divider",
          "fill": "#hex",
          "stroke": "#hex",
          "strokeWidth": number
        }
      ]
    }
  ]
}

Be precise with coordinates. Every element must have x, y, width, height as integers. Every element must have a unique zIndex (start at 0 and increment). Do not skip any visible element on the page.`;

function generateId(): string {
  return Math.random().toString(36).substring(2, 11);
}

function assignIds(template: ReportTemplate): ReportTemplate {
  template.id = generateId();
  template.pages.forEach((page, i) => {
    page.id = generateId();
    page.sortOrder = i;
    page.elements.forEach((el) => {
      el.id = generateId();
    });
  });
  if (template.headerConfig) {
    template.headerConfig.elements.forEach((el) => {
      el.id = generateId();
    });
  }
  if (template.footerConfig) {
    template.footerConfig.elements.forEach((el) => {
      el.id = generateId();
    });
  }
  return template;
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'ANTHROPIC_API_KEY environment variable is not set' },
        { status: 500 }
      );
    }

    const body: AnalyzeRequest = await request.json();

    if (!body.images || !Array.isArray(body.images) || body.images.length === 0) {
      return NextResponse.json(
        { error: 'Request must include a non-empty "images" array of base64-encoded PNGs' },
        { status: 400 }
      );
    }

    const client = new Anthropic({ apiKey });

    const imageContent: Anthropic.Messages.ImageBlockParam[] = body.images.map(
      (base64Data) => ({
        type: 'image' as const,
        source: {
          type: 'base64' as const,
          media_type: 'image/png' as const,
          data: base64Data.replace(/^data:image\/png;base64,/, ''),
        },
      })
    );

    const userContent: Anthropic.Messages.ContentBlockParam[] = [
      ...imageContent,
      {
        type: 'text' as const,
        text: `These are ${body.images.length} page(s) of a PDF document rendered as images. Analyze the layout of every page and return the structured JSON as specified. Remember: coordinates use top-left origin, letter size is 816x1056 pixels. Return ONLY raw JSON, no markdown code blocks.`,
      },
    ];

    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 8000,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: userContent,
        },
      ],
    });

    const textBlock = response.content.find(
      (block): block is Anthropic.Messages.TextBlock => block.type === 'text'
    );

    if (!textBlock) {
      return NextResponse.json(
        { error: 'No text response received from Claude' },
        { status: 500 }
      );
    }

    let jsonText = textBlock.text.trim();

    // Strip markdown code fences if Claude included them despite instructions
    if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    }

    let parsed: {
      globalStyles: GlobalStyles;
      headerConfig: HeaderFooterConfig | null;
      footerConfig: HeaderFooterConfig | null;
      pageNumberConfig: PageNumberConfig;
      pages: { elements: PageElement[] }[];
    };

    try {
      parsed = JSON.parse(jsonText);
    } catch (parseError) {
      return NextResponse.json(
        {
          error: 'Failed to parse Claude response as JSON',
          rawResponse: jsonText.substring(0, 500),
        },
        { status: 500 }
      );
    }

    const now = new Date().toISOString();

    let template: ReportTemplate = {
      id: '',
      name: 'Imported Template',
      createdAt: now,
      updatedAt: now,
      pageSize: 'letter',
      orientation: 'portrait',
      globalStyles: parsed.globalStyles,
      headerConfig: parsed.headerConfig,
      footerConfig: parsed.footerConfig,
      pageNumberConfig: parsed.pageNumberConfig ?? {
        position: 'none',
        format: 'page-only',
      },
      pages: (parsed.pages || []).map((page, i) => ({
        id: '',
        sortOrder: i,
        elements: page.elements || [],
      })),
    };

    template = assignIds(template);

    return NextResponse.json({ template });
  } catch (error) {
    console.error('analyze-pdf error:', error);
    const message =
      error instanceof Error ? error.message : 'Unknown error occurred';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
