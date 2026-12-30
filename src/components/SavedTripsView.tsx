import { Bookmark, Download, Edit3, ExternalLink, Loader2, Share2, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { TRANSLATIONS } from '../i18n';
import { formatInr } from '../lib/api';
import { downloadItineraryPdf } from '../lib/pdf';
import type { Language, SavedConsultantResponse, SavedTrip, UserProfile } from '../types';
import { ConsultantMessageCard } from './ConsultantMessageCard';

interface SavedTripsViewProps {
  language: Language;
  user: UserProfile | null;
  trips: SavedTrip[];
  savedResponses: SavedConsultantResponse[];
  loading: boolean;
  onOpenAuth: () => void;
  onGoToPlanner: () => void;
  onOpenTrip: (trip: SavedTrip) => void;
  onUpdateTrip: (
    id: string,
    patch: { title: string; startDate: string; endDate: string; travellers: number; budgetInr: number; notes: string }
  ) => Promise<void>;
  onDeleteTrip: (id: string) => Promise<void>;
  onDeleteSavedResponse: (id: string) => Promise<void>;
  onCopyShareLink: (shareId: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function SavedTripsView({
  language,
  user,
  trips,
  savedResponses,
  loading,
  onOpenAuth,
  onGoToPlanner,
  onOpenTrip,
  onUpdateTrip,
  onDeleteTrip,
  onDeleteSavedResponse,
  onCopyShareLink,
  onNotify,
}: SavedTripsViewProps) {
  const [tab, setTab] = useState<'trips' | 'advisories'>('trips');
  const [editing, setEditing] = useState<SavedTrip | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [editTitle, setEditTitle] = useState('');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [editTravellers, setEditTravellers] = useState(2);
  const [editBudget, setEditBudget] = useState(25000);
  const [editNotes, setEditNotes] = useState('');

  const t = TRANSLATIONS[language];

  const startEdit = (trip: SavedTrip) => {
    setEditing(trip);
    setEditTitle(trip.title);
    setEditStart(trip.startDate);
    setEditEnd(trip.endDate);
    setEditTravellers(trip.travellers);
    setEditBudget(trip.budgetInr);
    setEditNotes(trip.notes || '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    try {
      await onUpdateTrip(editing.id, {
        title: editTitle.trim(),
        startDate: editStart,
        endDate: editEnd,
        travellers: editTravellers,
        budgetInr: editBudget,
        notes: editNotes.trim(),
      });
      setEditing(null);
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-5 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-[#102A43] tracking-tight">
            {t.saved.title}
          </h1>
          <p className="mt-2 text-slate-600 text-sm md:text-base">{t.saved.subtitle}</p>
        </div>

        {user && (
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setTab('trips')}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'trips' ? 'bg-white text-[#102A43] shadow-sm' : 'text-slate-600 hover:text-[#102A43]'
              }`}
            >
              Itineraries ({trips.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('advisories')}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'advisories' ? 'bg-white text-[#102A43] shadow-sm' : 'text-slate-600 hover:text-[#102A43]'
              }`}
            >
              Consultant Notes ({savedResponses.length})
            </button>
          </div>
        )}
      </div>

      {!user ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-xl bg-[#102A43]/5 flex items-center justify-center">
            <Bookmark className="w-6 h-6 text-[#102A43]" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#102A43]">Account Needed</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">{t.saved.signInRequired}</p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#102A43] hover:bg-[#1B3B5A] transition-colors cursor-pointer"
          >
            {t.nav.signIn}
          </button>
        </div>
      ) : tab === 'advisories' ? (
        savedResponses.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
            <h2 className="font-display text-xl font-bold text-[#102A43]">
              No saved consultant notes yet
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Use the Save button on any hotel, PG, restaurant, transport, or destination response on the homepage to store it here.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {savedResponses.map((entry) => (
              <ConsultantMessageCard
                key={entry.id}
                data={entry.payload}
                isSaved
                onDelete={() => onDeleteSavedResponse(entry.id)}
                onCopySuccess={(msg) => onNotify('success', msg)}
                onNotify={onNotify}
              />
            ))}
          </div>
        )
      ) : loading ? (
        <div className="flex items-center justify-center py-16 text-slate-500 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading saved trips...</span>
        </div>
      ) : trips.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-4">
          <h2 className="font-display text-xl font-bold text-[#102A43]">{t.saved.emptyTitle}</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">{t.saved.emptySub}</p>
          <button
            type="button"
            onClick={onGoToPlanner}
            className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-[#FF9F43] to-[#E58122] hover:brightness-105 transition-all cursor-pointer"
          >
            Plan a New Trip
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {trips.map((trip) => (
            <article
              key={trip.id}
              className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2 text-xs text-slate-500">
                  <span>
                    {trip.destination} · {trip.travelStyle}
                  </span>
                  <span className="font-mono tabular-nums">{trip.startDate}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#102A43] leading-snug">
                  {trip.title}
                </h3>
                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {trip.itinerary.summary}
                </p>
                {trip.notes && (
                  <p className="text-xs text-slate-500 italic pt-1">Note: {trip.notes}</p>
                )}
                <div className="text-xs font-mono text-[#102A43] pt-2 tabular-nums">
                  {trip.travellers} traveller{trip.travellers > 1 ? 's' : ''} · Target {formatInr(trip.budgetInr)} · Est. {formatInr(trip.itinerary.totalEstimatedCostInr)}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenTrip(trip)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#102A43] text-white hover:bg-[#1B3B5A] transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{t.saved.open}</span>
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(trip)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{t.saved.edit}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadItineraryPdf(trip.itinerary, {
                      destination: trip.destination,
                      startDate: trip.startDate,
                      endDate: trip.endDate,
                      travellers: trip.travellers,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t.saved.pdf}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onCopyShareLink(trip.shareId)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{t.saved.share}</span>
                </button>

                {confirmDeleteId === trip.id ? (
                  <div className="ml-auto flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        await onDeleteTrip(trip.id);
                        setConfirmDeleteId(null);
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(trip.id)}
                    className="ml-auto inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                    aria-label="Delete trip"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Edit Trip Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1B2C]/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 bg-[#102A43] text-white flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Edit Trip Details</h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 rounded hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Title</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#102A43] focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">Start Date</label>
                  <input
                    type="date"
                    value={editStart}
                    onChange={(e) => setEditStart(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">End Date</label>
                  <input
                    type="date"
                    value={editEnd}
                    onChange={(e) => setEditEnd(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">Travellers</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={editTravellers}
                    onChange={(e) => setEditTravellers(Number(e.target.value) || 1)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">Budget (₹)</label>
                  <input
                    type="number"
                    min={1000}
                    value={editBudget}
                    onChange={(e) => setEditBudget(Number(e.target.value) || 1000)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Personal Notes</label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Booking reminders, restaurant names, packing notes..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold text-white bg-[#102A43] hover:bg-[#1B3B5A] cursor-pointer"
                >
                  {savingEdit && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
