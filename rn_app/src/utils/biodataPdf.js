import { Platform, Share } from 'react-native';

const PAGE_W = 595.28; // A4 width in pt
const PAGE_H = 841.89; // A4 height in pt
const MARGIN_X = 48;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const LABEL_W = 148;
const VALUE_X = MARGIN_X + LABEL_W + 10;
const VALUE_W = CONTENT_W - LABEL_W - 10;

// Convert non-WinAnsi characters to safe ASCII equivalents for built-in Helvetica font
function sanitizeText(input) {
  if (input == null) return '';
  return String(input)
    .replace(/\u2022/g, '|')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u20B9/g, 'Rs. ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
}

function escapePdfText(str) {
  return sanitizeText(str)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

// Approximate text wrapping width for Helvetica (average char width ~0.52 * fontSize)
function wrapLines(text, maxWidth, fontSize) {
  const clean = sanitizeText(text).replace(/\r?\n/g, ' ');
  if (!clean.trim()) return ['Not specified'];
  const avgCharW = fontSize * 0.51;
  const maxChars = Math.max(12, Math.floor(maxWidth / avgCharW));
  const words = clean.split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if ((current + ' ' + word).length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : ['Not specified'];
}

function orNA(val) {
  if (val == null || String(val).trim() === '') return 'Not specified';
  return String(val).trim();
}

function formatEnum(val) {
  if (val == null || String(val).trim() === '') return 'Not specified';
  return String(val)
    .trim()
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function formatLifestyle(detail) {
  const parts = [];
  if (detail?.diet) parts.push(`Diet: ${formatEnum(detail.diet)}`);
  if (detail?.smoking) parts.push(`Smoking: ${formatEnum(detail.smoking)}`);
  if (detail?.drinking) parts.push(`Drinking: ${formatEnum(detail.drinking)}`);
  return parts.length ? parts.join('  |  ') : 'Not specified';
}

function buildBiodataSections(detail, meta) {
  const maskContact = meta?.contactMasked !== false;
  const contactValue = maskContact
    ? 'Protected (Available on Matrimonial App)'
    : orNA(detail?.phone);

  const siblingsText =
    detail?.brothersCount != null || detail?.sistersCount != null
      ? `Brothers: ${detail?.brothersCount ?? 0} (${detail?.brothersMarried ?? 0} married)  |  Sisters: ${detail?.sistersCount ?? 0} (${detail?.sistersMarried ?? 0} married)`
      : 'Not specified';

  return [
    {
      title: 'PERSONAL & COMMUNITY',
      rows: [
        ['Age / Height', [detail?.age ? `${detail.age} yrs` : null, detail?.heightCm ? `${detail.heightCm} cm` : null].filter(Boolean).join('  |  ') || 'Not specified'],
        ['Marital Status', formatEnum(detail?.maritalStatus)],
        ['Religion / Caste', [detail?.religion, detail?.casteNoBar ? 'Caste No Bar' : detail?.caste].filter(Boolean).join('  |  ') || 'Not specified'],
        ['Mother Tongue', orNA(detail?.motherTongue)],
        ['Lifestyle', formatLifestyle(detail)],
        ['Hobbies', orNA(detail?.hobbies)],
      ],
    },
    {
      title: 'ABOUT ME',
      rows: [['Introduction', orNA(detail?.bio)]],
    },
    {
      title: 'EDUCATION & CAREER',
      rows: [
        ['Education', orNA(detail?.education)],
        ['College', orNA(detail?.college)],
        ['Employment Type', orNA(detail?.employmentType)],
        ['Occupation', orNA(detail?.occupation)],
        ['Annual Income', orNA(detail?.annualIncomeLabel)],
        ['Location', [detail?.city, detail?.state, detail?.country].filter(Boolean).join(', ') || 'Not specified'],
      ],
    },
    {
      title: 'FAMILY BACKGROUND',
      rows: [
        ['Family Type', formatEnum(detail?.familyType)],
        ['Family Values', formatEnum(detail?.familyValues)],
        ["Father's Occupation", orNA(detail?.fatherOccupation)],
        ["Mother's Occupation", orNA(detail?.motherOccupation)],
        ['Siblings', siblingsText],
        ['Ancestral Origin', orNA(detail?.ancestralOrigin)],
      ],
    },
    {
      title: 'HOROSCOPE DETAILS',
      rows: [
        ['Time of Birth', orNA(detail?.birthTime)],
        ['Place of Birth', orNA(detail?.birthPlace)],
        ['Manglik Status', formatEnum(detail?.manglik)],
        ['Gotra', orNA(detail?.gotra)],
      ],
    },
    {
      title: 'CONTACT & VERIFICATION',
      rows: [
        ['Managed By', orNA(detail?.managedByLabel)],
        ['Verification', [detail?.idVerified ? 'Govt ID' : null, detail?.selfieVerified ? 'Selfie' : null, detail?.careerVerified ? 'Career' : null].filter(Boolean).join(', ') || 'Pending'],
        ['Contact', contactValue],
      ],
    },
  ];
}

function buildPdfBytes(detail, meta) {
  const pages = [];
  let ops = [];
  let y = PAGE_H;

  const pushPage = () => {
    if (ops.length) pages.push(ops);
    ops = [];
    y = PAGE_H - 48;
  };

  const ensureSpace = (needed) => {
    if (y - needed < 56) {
      pushPage();
    }
  };

  const drawRect = (x, rectY, w, h, r, g, b) => {
    ops.push(`${r} ${g} ${b} rg ${x.toFixed(2)} ${rectY.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  };

  const drawLine = (x1, y1, x2, y2, r, g, b, width = 0.6) => {
    ops.push(`${width} w ${r} ${g} ${b} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
  };

  const drawText = (text, x, textY, fontKey, size, r, g, b) => {
    ops.push(
      `BT /${fontKey} ${size} Tf ${r} ${g} ${b} rg 1 0 0 1 ${x.toFixed(2)} ${textY.toFixed(2)} Tm (${escapePdfText(text)}) Tj ET`
    );
  };

  // Header banner (purple #6200ee => 0.384 0.000 0.933)
  const headerH = 84;
  drawRect(0, PAGE_H - headerH, PAGE_W, headerH, 0.384, 0, 0.933);
  drawText('MATRIMONIAL BIODATA', MARGIN_X, PAGE_H - 34, 'F2', 18, 1, 1, 1);
  drawText(
    detail?.displayName || detail?.fullName || 'Profile Biodata',
    MARGIN_X,
    PAGE_H - 55,
    'F2',
    12,
    0.96,
    0.93,
    1
  );
  const subParts = [
    detail?.age ? `${detail.age} yrs` : null,
    detail?.heightCm ? `${detail.heightCm} cm` : null,
    detail?.city || null,
  ].filter(Boolean);
  if (subParts.length) {
    drawText(subParts.join('  |  '), MARGIN_X, PAGE_H - 70, 'F1', 9.5, 0.88, 0.82, 1);
  }

  y = PAGE_H - headerH - 22;

  const sections = buildBiodataSections(detail, meta);
  const barH = 18;
  const lineH = 12.5;

  for (const section of sections) {
    // Keep section header together with at least its first row
    ensureSpace(barH + 24);
    // Section header background
    drawRect(MARGIN_X, y - 5, CONTENT_W, barH, 0.953, 0.922, 1);
    drawText(section.title, MARGIN_X + 8, y + 0.5, 'F2', 8.5, 0.384, 0, 0.933);
    y -= barH + 2;

    for (let rIdx = 0; rIdx < section.rows.length; rIdx++) {
      const [label, value] = section.rows[rIdx];
      const isMuted = value === 'Not specified';
      const valueLines = wrapLines(value, VALUE_W, 9.5);
      const rowH = Math.max(17, valueLines.length * lineH + 5);
      ensureSpace(rowH + 2);

      // Text baseline slightly above bottom border for even vertical padding
      const textTopY = y;
      drawText(label, MARGIN_X + 6, textTopY, 'F2', 9, 0.3, 0.33, 0.38);
      valueLines.forEach((line, idx) => {
        if (isMuted) {
          drawText(line, VALUE_X, textTopY - idx * lineH, 'F1', 9.2, 0.56, 0.59, 0.64);
        } else {
          drawText(line, VALUE_X, textTopY - idx * lineH, 'F1', 9.2, 0.07, 0.09, 0.15);
        }
      });

      const isLastRow = rIdx === section.rows.length - 1;
      y -= rowH;
      if (!isLastRow) {
        drawLine(MARGIN_X, y + 5, MARGIN_X + CONTENT_W, y + 5, 0.91, 0.92, 0.94, 0.45);
      }
    }

    y -= 6;
  }

  pushPage();

  // Add footer watermark & page numbers on every page
  const watermarkText =
    meta?.watermark ||
    `Shared via Matrimonial App | Profile ID #${detail?.userId ?? ''}`;
  const generatedOn = new Date().toLocaleDateString('en-IN');

  pages.forEach((pageOps, idx) => {
    pageOps.push(`0.6 w 0.86 0.87 0.9 RG ${MARGIN_X} 42 m ${PAGE_W - MARGIN_X} 42 l S`);
    pageOps.push(
      `BT /F1 8 Tf 0.45 0.47 0.52 rg 1 0 0 1 ${MARGIN_X} 29 Tm (${escapePdfText(
        `${watermarkText}  |  Generated: ${generatedOn}`
      )}) Tj ET`
    );
    pageOps.push(
      `BT /F1 8 Tf 0.45 0.47 0.52 rg 1 0 0 1 ${PAGE_W - MARGIN_X - 48} 29 Tm (${escapePdfText(
        `Page ${idx + 1} of ${pages.length}`
      )}) Tj ET`
    );
  });

  // Assemble PDF objects
  const objects = [];
  const addObj = (body) => {
    objects.push(body);
    return objects.length;
  };

  const catalogId = addObj(''); // placeholder 1
  const pagesId = addObj(''); // placeholder 2
  const fontRegularId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

  const pageIds = [];
  for (const pageOps of pages) {
    const stream = pageOps.join('\n');
    const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)}] ` +
        `/Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  // Convert ASCII string into Uint8Array byte buffer
  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) {
    bytes[i] = pdf.charCodeAt(i) & 0xff;
  }
  return bytes;
}

export async function exportBiodataPdf(detail, meta) {
  const safeName = (detail?.displayName || `profile_${detail?.userId || 'biodata'}`)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  const fileName = meta?.fileName || `biodata_${safeName || 'profile'}.pdf`;

  if (Platform.OS === 'web' && typeof document !== 'undefined' && typeof Blob !== 'undefined') {
    const bytes = buildPdfBytes(detail, meta);
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { fileName, downloaded: true };
  }

  // Mobile fallback: share formatted biodata text
  const message =
    meta?.biodataText ||
    `${detail?.displayName || 'Profile'} - Matrimonial Biodata`;
  await Share.share({
    title: fileName,
    message,
  });
  return { fileName, downloaded: false, shared: true };
}
