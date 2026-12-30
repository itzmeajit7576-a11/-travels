import { jsPDF } from 'jspdf';
import type { ConsultantResponse, GeneratedItinerary, TripMeta } from '../types';
import { formatInr } from './api';

export function downloadItineraryPdf(itinerary: GeneratedItinerary, meta?: Partial<TripMeta>): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  let y = 48;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 48;
    }
  };

  const writeWrapped = (text: string, size: number, color: [number, number, number], bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, contentWidth);
    const lineHeight = size * 1.4;
    ensureSpace(lines.length * lineHeight + 6);
    doc.text(lines, margin, y);
    y += lines.length * lineHeight;
  };

  // Header Banner
  doc.setFillColor(16, 42, 67);
  doc.rect(0, 0, pageWidth, 108, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(56, 189, 248);
  doc.text('TRAVELMATE AI  ·  PERSONALIZED ITINERARY', margin, 34);

  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  const titleLines = doc.splitTextToSize(itinerary.tripTitle || meta?.destination || 'Travel Plan', contentWidth);
  doc.text(titleLines.slice(0, 2), margin, 62);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(226, 232, 240);
  const subParts = [
    meta?.destination ? `Destination: ${meta.destination}` : '',
    meta?.startDate && meta?.endDate ? `${meta.startDate} to ${meta.endDate}` : '',
    meta?.travellers ? `${meta.travellers} Traveller(s)` : '',
    `Est. Total: ${formatInr(itinerary.totalEstimatedCostInr).replace('₹', 'INR ')}`,
  ].filter(Boolean);
  doc.text(subParts.join('   |   '), margin, 90);

  y = 132;

  writeWrapped('Overview', 13, [16, 42, 67], true);
  y += 4;
  writeWrapped(itinerary.summary, 10, [51, 65, 85]);
  y += 10;

  if (itinerary.recommendedRoute) {
    writeWrapped(`Recommended Route: ${itinerary.recommendedRoute}`, 9.5, [16, 42, 67], true);
    y += 10;
  }

  // Budget Breakdown Table
  ensureSpace(120);
  writeWrapped('Estimated Budget Breakdown (INR)', 13, [16, 42, 67], true);
  y += 6;
  const b = itinerary.budgetBreakdown;
  const rows: Array<[string, number]> = [
    ['Transportation', b.transportation],
    ['Accommodation', b.accommodation],
    ['Food & Dining', b.food],
    ['Activities & Entry', b.activities],
    ['Shopping', b.shopping],
    ['Other Expenses', b.other],
  ];

  rows.forEach(([label, val], idx) => {
    ensureSpace(20);
    if (idx % 2 === 0) {
      doc.setFillColor(241, 245, 249);
      doc.rect(margin, y - 11, contentWidth, 18, 'F');
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    doc.text(label, margin + 8, y + 1);
    doc.setFont('helvetica', 'bold');
    doc.text(`INR ${Math.round(val).toLocaleString('en-IN')}`, pageWidth - margin - 8, y + 1, { align: 'right' });
    y += 18;
  });

  doc.setFillColor(16, 42, 67);
  doc.rect(margin, y - 10, contentWidth, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.text('Total Estimated Cost', margin + 8, y + 4);
  doc.text(
    `INR ${Math.round(itinerary.totalEstimatedCostInr).toLocaleString('en-IN')}`,
    pageWidth - margin - 8,
    y + 4,
    { align: 'right' }
  );
  y += 28;

  // Day-wise schedule
  itinerary.days.forEach((day) => {
    ensureSpace(90);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 18;

    writeWrapped(
      `Day ${day.day}: ${day.title}${day.date ? ` (${day.date})` : ''}  ·  Est. INR ${Math.round(day.estimatedDayCostInr).toLocaleString('en-IN')}`,
      12,
      [16, 42, 67],
      true
    );
    y += 4;

    const slots: Array<[string, typeof day.morning]> = [
      ['Morning', day.morning],
      ['Afternoon', day.afternoon],
      ['Evening', day.evening],
    ];
    slots.forEach(([label, slot]) => {
      writeWrapped(
        `${label}: ${slot.title} (${slot.location} · ${slot.duration}) — Est. INR ${Math.round(slot.estimatedCostInr).toLocaleString('en-IN')}`,
        9.5,
        [2, 132, 199],
        true
      );
      writeWrapped(slot.description, 9, [71, 85, 105]);
      y += 4;
    });

    if (day.foodRecommendations.length > 0) {
      const foodLine = day.foodRecommendations.map((f) => `${f.dish} at ${f.place}`).join(' · ');
      writeWrapped(`Food: ${foodLine}`, 9, [100, 116, 139]);
      y += 4;
    }

    writeWrapped(`Transit Tip: ${day.transportTip}`, 9, [100, 116, 139]);
    y += 10;
  });

  // Tips
  if (itinerary.travelTips.length > 0) {
    ensureSpace(60);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 18;
    writeWrapped('Travel Tips', 12, [16, 42, 67], true);
    y += 4;
    itinerary.travelTips.forEach((tip) => {
      writeWrapped(`• ${tip}`, 9.5, [51, 65, 85]);
      y += 3;
    });
  }

  const safeName = (meta?.destination || itinerary.tripTitle || 'travelmate-itinerary')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  doc.save(`travelmate-${safeName}.pdf`);
}

export function downloadConsultantPdf(data: ConsultantResponse): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;
  let y = 44;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 44) {
      doc.addPage();
      y = 44;
    }
  };

  const writeLine = (text: string, size: number, color: [number, number, number], bold = false, gap = 4) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, contentWidth);
    const lh = size * 1.38;
    ensureSpace(lines.length * lh + gap);
    doc.text(lines, margin, y);
    y += lines.length * lh + gap;
  };

  // Navy Header (#1E3A5F)
  doc.setFillColor(30, 58, 95);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(219, 234, 254);
  doc.text('TRAVELMATE AI  ·  COMPACT TRAVEL PLAN', margin, 30);

  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text(doc.splitTextToSize(data.title || 'Travel Plan', contentWidth).slice(0, 1), margin, 56);

  if (data.shortSummary) {
    const s = data.shortSummary;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(229, 231, 235);
    doc.text(
      `${s.destination}  |  ${s.daysCount} Day(s)  |  ${s.travellers} Traveller(s)  |  Est. INR ${s.totalBudgetInr.toLocaleString('en-IN')}  |  Best: ${s.bestSeason}`,
      margin,
      75
    );
  }

  y = 112;
  writeLine(data.summary, 10, [51, 51, 51], false, 10);

  // Day-wise cards
  if (data.dayPlan && data.dayPlan.length > 0) {
    writeLine('Day-Wise Itinerary', 12, [30, 58, 95], true, 6);
    data.dayPlan.forEach((d) => {
      ensureSpace(92);
      doc.setFillColor(243, 244, 246);
      doc.rect(margin, y - 10, contentWidth, 20, 'F');
      writeLine(
        `DAY ${d.day} – ${d.area}${d.dailyBudgetInr ? `   (Est. INR ${d.dailyBudgetInr.toLocaleString('en-IN')})` : ''}`,
        10.5,
        [30, 58, 95],
        true,
        4
      );
      writeLine(`Time: ${d.timeWindow}`, 9, [51, 51, 51], false, 2);
      if (d.places.length) writeLine(`Places: ${d.places.join(', ')}`, 9, [51, 51, 51], false, 2);
      if (d.viewpoints.length) writeLine(`Viewpoints: ${d.viewpoints.join(', ')}`, 9, [51, 51, 51], false, 2);
      if (d.shops.length) writeLine(`Shops: ${d.shops.join(', ')}`, 9, [51, 51, 51], false, 2);
      if (d.food.length) writeLine(`Food: ${d.food.join(', ')}`, 9, [51, 51, 51], false, 6);
    });
  }

  // Budget Table
  const bSummary = data.nearbyGuide?.budgetSummary;
  if (bSummary && bSummary.items.length > 0) {
    ensureSpace(120);
    y += 6;
    writeLine('Budget Summary (INR)', 12, [30, 58, 95], true, 6);
    const travellers = Math.max(1, bSummary.travellersAssumed || data.shortSummary?.travellers || 1);

    doc.setFillColor(243, 244, 246);
    doc.rect(margin, y - 10, contentWidth, 18, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(30, 58, 95);
    doc.text('Category', margin + 8, y + 2);
    doc.text('Per Person', pageWidth - margin - 110, y + 2, { align: 'right' });
    doc.text('Group Total', pageWidth - margin - 8, y + 2, { align: 'right' });
    y += 18;

    bSummary.items.forEach((row) => {
      ensureSpace(18);
      const groupVal = Math.round(row.averageInr);
      const perPerson = Math.round(groupVal / travellers);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(51, 51, 51);
      doc.text(row.category, margin + 8, y + 1);
      doc.text(`INR ${perPerson.toLocaleString('en-IN')}`, pageWidth - margin - 110, y + 1, { align: 'right' });
      doc.text(`INR ${groupVal.toLocaleString('en-IN')}`, pageWidth - margin - 8, y + 1, { align: 'right' });
      y += 17;
    });

    doc.setFillColor(30, 58, 95);
    doc.rect(margin, y - 10, contentWidth, 20, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(255, 255, 255);
    doc.text('Total Estimated Budget', margin + 8, y + 3);
    doc.text(`INR ${Math.round(bSummary.perPersonInr).toLocaleString('en-IN')}`, pageWidth - margin - 110, y + 3, { align: 'right' });
    doc.text(`INR ${Math.round(bSummary.estimatedTotalInr || bSummary.averageTotalInr).toLocaleString('en-IN')}`, pageWidth - margin - 8, y + 3, { align: 'right' });
    y += 28;
  }

  // Nearest places
  if (data.nearbyGuide) {
    const ng = data.nearbyGuide;
    const picks = [
      ['Nearest Tourist Place', ng.sections.attractions[0]],
      ['Nearest Viewpoint', ng.sections.viewpoints[0]],
      ['Nearest Shopping Area', ng.sections.shopping[0]],
      ['Nearest Restaurant', ng.sections.restaurants[0]],
    ] as const;
    ensureSpace(80);
    writeLine('Nearest Locations', 12, [30, 58, 95], true, 4);
    picks.forEach(([label, p]) => {
      if (!p) return;
      writeLine(
        `${label}: ${p.name} (${p.distanceKm.toFixed(1)} km · Hours: ${p.openingHours})`,
        9,
        [51, 51, 51],
        false,
        3
      );
    });
    if (ng.route) {
      y += 4;
      writeLine(
        `Route: ${ng.route.origin} to ${ng.route.destination} — ${ng.route.distanceText} (${ng.route.durationText})`,
        9,
        [30, 58, 95],
        true,
        4
      );
    }
  }

  // Standard items (for hotel / PG / advisory PDFs)
  if ((!data.dayPlan || data.dayPlan.length === 0) && data.items.length > 0) {
    y += 6;
    writeLine('Recommendations', 12, [30, 58, 95], true, 4);
    data.items.forEach((it, idx) => {
      writeLine(
        `${idx + 1}. ${it.name}${it.price ? ` — ${it.price}` : ''}`,
        9.5,
        [30, 58, 95],
        true,
        2
      );
      if (it.address) writeLine(`Location: ${it.address}`, 8.5, [75, 85, 99], false, 2);
      if (it.openingHours) writeLine(`Hours: ${it.openingHours}`, 8.5, [75, 85, 99], false, 4);
    });
  }

  y += 8;
  writeLine(`Note: ${data.verificationNotice}`, 8, [107, 114, 128], false, 0);

  const safeName = (data.shortSummary?.destination || data.title || 'travelmate-plan')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  doc.save(`travelmate-${safeName}.pdf`);
}
