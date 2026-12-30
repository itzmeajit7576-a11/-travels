import type { ConsultantCategory, ConsultantResponse } from '../types';

export const CATEGORY_LABELS: Record<ConsultantCategory, string> = {
  hotel: 'Hotel & Resort Recommendations',
  pg: 'PG Accommodation Advisory',
  hostel: 'Hostel Recommendations',
  homestay: 'Homestay Recommendations',
  restaurant: 'Restaurant & Dining Guide',
  destination: 'Tourist Destination Guide',
  transportation: 'Transportation Advisory',
  flights_trains: 'Flights & Rail Advisory',
  package: 'Travel Package Overview',
  budget: 'Budget Planning Advisory',
  adventure: 'Adventure Activities Guide',
  shopping: 'Shopping Locations Guide',
  local_service: 'Local Travel Services',
  general: 'Travel Advisory',
};

export function formatConsultantAsText(data: ConsultantResponse): string {
  const lines: string[] = [];
  lines.push(data.title);
  if (data.location) lines.push(`Location: ${data.location}`);
  lines.push(`Category: ${CATEGORY_LABELS[data.category] || data.category}`);
  lines.push('');
  lines.push(data.summary);

  if (data.shortSummary) {
    const s = data.shortSummary;
    lines.push('');
    lines.push(
      `Summary: ${s.destination} | ${s.daysCount} Day(s) | ${s.travellers} Traveller(s) | Est. INR ${s.totalBudgetInr.toLocaleString('en-IN')} (INR ${s.perPersonBudgetInr.toLocaleString('en-IN')}/person) | Best: ${s.bestSeason}`
    );
  }

  if (data.dayPlan && data.dayPlan.length > 0) {
    lines.push('');
    data.dayPlan.forEach((d) => {
      lines.push(`DAY ${d.day} - ${d.area}`);
      lines.push(`- Time: ${d.timeWindow}`);
      if (d.places.length) lines.push(`- Places: ${d.places.join(', ')}`);
      if (d.viewpoints.length) lines.push(`- Viewpoints: ${d.viewpoints.join(', ')}`);
      if (d.shops.length) lines.push(`- Shops: ${d.shops.join(', ')}`);
      if (d.food.length) lines.push(`- Food: ${d.food.join(', ')}`);
      if (d.dailyBudgetInr > 0) {
        lines.push(`- Budget: INR ${d.dailyBudgetInr.toLocaleString('en-IN')}`);
      }
      lines.push('');
    });
  }

  if (data.needsClarification && data.followUpQuestions.length > 0) {
    lines.push('');
    lines.push('Please provide:');
    data.followUpQuestions.forEach((q, idx) => {
      lines.push(`${idx + 1}. ${q}`);
    });
  }

  if (data.items.length > 0) {
    lines.push('');
    data.items.forEach((item, idx) => {
      lines.push(`${idx + 1}. ${item.name}`);
      if (item.address) lines.push(`   Location/Address: ${item.address}`);
      if (item.categoryLabel) lines.push(`   Category: ${item.categoryLabel}`);
      if (item.accommodationType) lines.push(`   Type: ${item.accommodationType}`);
      if (item.origin || item.destination) {
        lines.push(`   Route: ${item.origin || 'N/A'} to ${item.destination || 'N/A'}`);
      }
      if (item.transportType) lines.push(`   Transport Mode: ${item.transportType}`);
      if (item.cuisine) lines.push(`   Cuisine: ${item.cuisine}`);
      if (item.duration) lines.push(`   Duration: ${item.duration}`);
      if (item.price) lines.push(`   Price: ${item.price}`);
      if (item.securityDeposit) lines.push(`   Security Deposit: ${item.securityDeposit}`);
      if (item.foodAvailability) lines.push(`   Food: ${item.foodAvailability}`);
      if (item.checkInOut) lines.push(`   Check-in/out: ${item.checkInOut}`);
      if (item.openingHours) lines.push(`   Opening Hours: ${item.openingHours}`);
      if (item.bestTime) lines.push(`   Best Time: ${item.bestTime}`);
      if (item.distanceInfo) lines.push(`   Distance: ${item.distanceInfo}`);
      if (item.contact) lines.push(`   Contact: ${item.contact}`);
      if (item.facilities?.length) lines.push(`   Facilities: ${item.facilities.join(', ')}`);
      if (item.roomTypes?.length) lines.push(`   Rooms/Sharing: ${item.roomTypes.join(', ')}`);
      if (item.highlights?.length) lines.push(`   Highlights: ${item.highlights.join(', ')}`);
      if (item.activities?.length) lines.push(`   Activities: ${item.activities.join(', ')}`);
      if (item.options?.length) lines.push(`   Options: ${item.options.join(', ')}`);
      if (item.tips?.length) lines.push(`   Tips: ${item.tips.join(' ')}`);
      if (item.description) lines.push(`   Overview: ${item.description}`);
      if (item.bookingUrl) lines.push(`   Verified Link: ${item.bookingUrl}`);
      if (item.availability) lines.push(`   Availability: ${item.availability}`);
      lines.push('');
    });
  }

  if (data.budgetRows.length > 0) {
    lines.push('Estimated Cost Breakdown:');
    data.budgetRows.forEach((row) => {
      lines.push(`- ${row.label}: ${row.estimate}${row.notes ? ` (${row.notes})` : ''}`);
    });
    lines.push('');
  }

  if (data.notes.length > 0) {
    lines.push('Notes:');
    data.notes.forEach((n) => lines.push(`- ${n}`));
    lines.push('');
  }

  if (data.nearbyGuide) {
    const ng = data.nearbyGuide;
    lines.push('');
    lines.push(`Smart Nearby Guide — ${ng.destinationDisplayName}`);
    if (ng.bestTimeToVisit) lines.push(`Best Time to Visit: ${ng.bestTimeToVisit}`);
    const sectionTitles: Array<[keyof typeof ng.sections, string]> = [
      ['attractions', 'A. Nearby Tourist Attractions'],
      ['viewpoints', 'B. Best Viewpoints & Scenic Places'],
      ['shopping', 'C. Shopping Places & Markets'],
      ['restaurants', 'D. Restaurants & Cafes'],
      ['hotels', 'E. Nearby Hotels & Accommodation'],
    ];
    sectionTitles.forEach(([key, label]) => {
      const list = ng.sections[key] || [];
      if (list.length === 0) return;
      lines.push('');
      lines.push(label);
      list.forEach((p, idx) => {
        lines.push(
          `${idx + 1}. ${p.name} (${p.category}) — ${p.distanceLabel}, ${p.travelTimeText}` +
            (p.openingHoursVerified ? ` | Hours: ${p.openingHours}` : ' | Hours: Not verified') +
            ` | Map: ${p.googleMapsUrl}`
        );
      });
    });
    if (ng.budgetSummary) {
      lines.push('');
      lines.push('H. Estimated Travel Budget (INR)');
      lines.push(
        `Minimum: ₹${ng.budgetSummary.minimumTotalInr.toLocaleString('en-IN')} | Average: ₹${ng.budgetSummary.averageTotalInr.toLocaleString('en-IN')} | Per Person: ₹${ng.budgetSummary.perPersonInr.toLocaleString('en-IN')}`
      );
    }
    if (ng.route) {
      lines.push('');
      lines.push('I. Travel Route & Distance');
      lines.push(`Origin: ${ng.route.origin}`);
      lines.push(`Destination: ${ng.route.destination}`);
      lines.push(`Distance: ${ng.route.distanceText} | Duration: ${ng.route.durationText}`);
      lines.push(`Directions: ${ng.route.googleMapsDirectionsUrl}`);
    }
    lines.push('');
    lines.push(`Live Place Data Source: ${ng.dataSource}`);
  }

  lines.push('');
  lines.push(`Verification: ${data.verificationNotice}`);

  if (data.sources.length > 0) {
    lines.push('');
    lines.push('Sources:');
    data.sources.forEach((s) => lines.push(`- ${s.title}: ${s.url}`));
  }

  return lines.join('\n').trim();
}
