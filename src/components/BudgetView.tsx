import { Calculator } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TRANSLATIONS } from '../i18n';
import { formatInr } from '../lib/api';
import type { GeneratedItinerary, Language, TripMeta } from '../types';

interface BudgetViewProps {
  language: Language;
  activeItinerary: GeneratedItinerary | null;
  activeMeta: TripMeta | null;
  onGoToPlanner: () => void;
}

const CHART_COLORS = [
  '#102A43',
  '#0284C7',
  '#38BDF8',
  '#FF9F43',
  '#E58122',
  '#64748B',
];

export function BudgetView({ language, activeItinerary, activeMeta, onGoToPlanner }: BudgetViewProps) {
  const t = TRANSLATIONS[language];

  // Standalone Expense Calculator state
  const [days, setDays] = useState(4);
  const [travellers, setTravellers] = useState(2);
  const [transportTotal, setTransportTotal] = useState(9000);
  const [stayPerNight, setStayPerNight] = useState(3200);
  const [foodPerPersonDay, setFoodPerPersonDay] = useState(750);
  const [activitiesPerPerson, setActivitiesPerPerson] = useState(1800);
  const [shoppingTotal, setShoppingTotal] = useState(3500);
  const [otherTotal, setOtherTotal] = useState(2000);

  const calculated = useMemo(() => {
    const nights = Math.max(1, days - 1);
    const rooms = Math.max(1, Math.ceil(travellers / 2));
    const accommodation = nights * rooms * stayPerNight;
    const food = days * travellers * foodPerPersonDay;
    const activities = travellers * activitiesPerPerson;
    const total = transportTotal + accommodation + food + activities + shoppingTotal + otherTotal;
    return {
      transportation: transportTotal,
      accommodation,
      food,
      activities,
      shopping: shoppingTotal,
      other: otherTotal,
      total,
      perPerson: Math.round(total / Math.max(1, travellers)),
    };
  }, [days, travellers, transportTotal, stayPerNight, foodPerPersonDay, activitiesPerPerson, shoppingTotal, otherTotal]);

  const breakdownSource = activeItinerary?.budgetBreakdown || {
    transportation: calculated.transportation,
    accommodation: calculated.accommodation,
    food: calculated.food,
    activities: calculated.activities,
    shopping: calculated.shopping,
    other: calculated.other,
  };

  const chartData = [
    { name: t.budget.transportation, value: breakdownSource.transportation },
    { name: t.budget.accommodation, value: breakdownSource.accommodation },
    { name: t.budget.food, value: breakdownSource.food },
    { name: t.budget.activities, value: breakdownSource.activities },
    { name: t.budget.shopping, value: breakdownSource.shopping },
    { name: t.budget.other, value: breakdownSource.other },
  ];

  const totalDisplayed = activeItinerary
    ? activeItinerary.totalEstimatedCostInr
    : calculated.total;

  return (
    <div className="max-w-[1200px] mx-auto px-5 py-12 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-[#102A43] tracking-tight">
            {t.budget.title}
          </h1>
          <p className="mt-2 text-slate-600 text-sm md:text-base max-w-2xl">
            {t.budget.subtitle}
          </p>
        </div>

        <div className="text-left md:text-right">
          <div className="text-xs text-slate-500">
            {activeItinerary ? `Active plan: ${activeMeta?.destination || activeItinerary.tripTitle}` : 'Simulated Calculator Total'}
          </div>
          <div className="font-display text-3xl font-extrabold text-[#102A43] tabular-nums">
            {formatInr(totalDisplayed)}
          </div>
        </div>
      </div>

      {!activeItinerary && (
        <div className="rounded-xl bg-sky-50 border border-sky-200/80 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[#102A43]">
            Showing your live calculator simulation below. Generate an itinerary to inspect its AI-estimated expense chart here.
          </p>
          <button
            type="button"
            onClick={onGoToPlanner}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#102A43] text-white hover:bg-[#1B3B5A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open AI Planner
          </button>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-display text-base font-bold text-[#102A43] mb-4">
            {t.budget.breakdownTitle}
          </h2>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={68}
                  outerRadius={105}
                  paddingAngle={2}
                >
                  {chartData.map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => formatInr(Number(value))}
                  contentStyle={{ borderRadius: 10, borderColor: '#E2E8F0', fontSize: 13 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-100">
            {chartData.map((item, idx) => (
              <div key={item.name} className="flex items-center gap-2 text-xs">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                />
                <div className="min-w-0">
                  <div className="text-slate-500 truncate">{item.name}</div>
                  <div className="font-mono font-semibold text-[#102A43] tabular-nums">
                    {formatInr(item.value)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-display text-base font-bold text-[#102A43] mb-4">
            Category Comparison (INR)
          </h2>
          <div className="h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 16, right: 24, top: 8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={108}
                  tick={{ fontSize: 12, fill: '#102A43' }}
                />
                <Tooltip
                  formatter={(value) => formatInr(Number(value))}
                  contentStyle={{ borderRadius: 10, borderColor: '#E2E8F0', fontSize: 13 }}
                />
                <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                  {chartData.map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Standalone Travel Expense Calculator */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8">
        <div className="flex items-center gap-2 mb-6">
          <Calculator className="w-5 h-5 text-[#FF9F43]" />
          <h2 className="font-display text-xl font-bold text-[#102A43]">
            {t.budget.calculatorTitle}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { label: 'Trip Duration (days)', value: days, set: setDays, min: 1, max: 30, step: 1 },
            { label: 'Travellers', value: travellers, set: setTravellers, min: 1, max: 20, step: 1 },
            { label: 'Transport Total (₹)', value: transportTotal, set: setTransportTotal, min: 0, max: 500000, step: 500 },
            { label: 'Stay / Room / Night (₹)', value: stayPerNight, set: setStayPerNight, min: 500, max: 100000, step: 250 },
            { label: 'Food / Person / Day (₹)', value: foodPerPersonDay, set: setFoodPerPersonDay, min: 100, max: 20000, step: 100 },
            { label: 'Activities / Person (₹)', value: activitiesPerPerson, set: setActivitiesPerPerson, min: 0, max: 100000, step: 250 },
            { label: 'Shopping Total (₹)', value: shoppingTotal, set: setShoppingTotal, min: 0, max: 200000, step: 500 },
            { label: 'Other / Buffer (₹)', value: otherTotal, set: setOtherTotal, min: 0, max: 100000, step: 250 },
          ].map((field) => (
            <div key={field.label}>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                {field.label}
              </label>
              <input
                type="number"
                min={field.min}
                max={field.max}
                step={field.step}
                value={field.value}
                onChange={(e) => field.set(Math.max(field.min, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-[#102A43] tabular-nums focus:outline-none focus:border-[#38BDF8]"
              />
            </div>
          ))}
        </div>

        <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-slate-600">
            Rooms assumed: <span className="font-semibold text-[#102A43] tabular-nums">{Math.max(1, Math.ceil(travellers / 2))}</span> (2 guests/room) · Per traveller estimate:{' '}
            <span className="font-mono font-bold text-[#0284C7] tabular-nums">{formatInr(calculated.perPerson)}</span>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-500 mr-2">{t.budget.totalEstimated}:</span>
            <span className="font-display text-2xl font-extrabold text-[#102A43] tabular-nums">
              {formatInr(calculated.total)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
