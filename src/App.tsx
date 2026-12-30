import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { BudgetView } from './components/BudgetView';
import { ExplorerView } from './components/ExplorerView';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { ItineraryView } from './components/ItineraryView';
import { Navbar } from './components/Navbar';
import { PlannerView } from './components/PlannerView';
import { ProfileView } from './components/ProfileView';
import { SavedTripsView } from './components/SavedTripsView';
import { apiRequest } from './lib/api';
import type {
  ChatMessage,
  ConsultantResponse,
  DestinationInfo,
  GeneratedItinerary,
  Language,
  PageView,
  SavedConsultantResponse,
  SavedTrip,
  ToastMessage,
  TripMeta,
  UserProfile,
} from './types';

export default function App() {
  const [activePage, setActivePage] = useState<PageView>('home');
  const [language, setLanguage] = useState<Language>(() => {
    try {
      const saved = window.localStorage.getItem('travelmate_lang');
      if (saved === 'en' || saved === 'hi' || saved === 'kn') return saved;
    } catch {
      // ignore storage restrictions
    }
    return 'en';
  });

  // Session token strictly held in React memory (never localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authOpen, setAuthOpen] = useState(false);

  const [plannerDraft, setPlannerDraft] = useState<Partial<TripMeta> | null>(null);
  const [activeItinerary, setActiveItinerary] = useState<GeneratedItinerary | null>(null);
  const [activeMeta, setActiveMeta] = useState<TripMeta | null>(null);
  const [currentSavedId, setCurrentSavedId] = useState<string | null>(null);
  const [currentShareId, setCurrentShareId] = useState<string | null>(null);
  const [savingTrip, setSavingTrip] = useState(false);

  const [savedTrips, setSavedTrips] = useState<SavedTrip[]>([]);
  const [savedResponses, setSavedResponses] = useState<SavedConsultantResponse[]>([]);
  const [loadingTrips, setLoadingTrips] = useState(false);
  const [selectedDest, setSelectedDest] = useState<DestinationInfo | null>(null);

  const [sharedViewTrip, setSharedViewTrip] = useState<SavedTrip | null>(null);
  const [sharedError, setSharedError] = useState<string | null>(null);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [savingMessageId, setSavingMessageId] = useState<string | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    try {
      window.localStorage.setItem('travelmate_lang', lang);
    } catch {
      // ignore storage errors
    }
  };

  // Support shareable itinerary links (?trip=SHARE_ID)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shareId = params.get('trip');
    if (!shareId) return;

    apiRequest<{ trip: SavedTrip }>(`/api/trips/share/${encodeURIComponent(shareId)}`)
      .then((res) => {
        setSharedViewTrip(res.trip);
      })
      .catch((err) => {
        setSharedError((err as Error).message || 'Shared trip not found.');
      });
  }, []);

  const fetchSavedTrips = useCallback(async (token: string) => {
    setLoadingTrips(true);
    try {
      const [tripsRes, respRes] = await Promise.all([
        apiRequest<{ trips: SavedTrip[] }>('/api/trips', {}, token),
        apiRequest<{ responses: SavedConsultantResponse[] }>('/api/consultant/saved', {}, token),
      ]);
      setSavedTrips(tripsRes.trips);
      setSavedResponses(respRes.responses);
    } catch (err) {
      notify('error', (err as Error).message || 'Failed to load saved trips.');
    } finally {
      setLoadingTrips(false);
    }
  }, [notify]);

  const handleSaveConsultantResponse = async (msgId: string, data: ConsultantResponse) => {
    if (!authToken || !user) {
      setAuthOpen(true);
      notify('info', 'Sign in to save travel consultant advisories.');
      return;
    }
    setSavingMessageId(msgId);
    try {
      const res = await apiRequest<{ response: SavedConsultantResponse }>(
        '/api/consultant/saved',
        {
          method: 'POST',
          body: JSON.stringify({
            category: data.category,
            title: data.title,
            location: data.location,
            payload: data,
          }),
        },
        authToken
      );
      setSavedResponses((prev) => [res.response, ...prev]);
      setChatMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, savedId: res.response.id } : m))
      );
      notify('success', 'Advisory saved to your account.');
    } catch (err) {
      notify('error', (err as Error).message || 'Could not save advisory.');
    } finally {
      setSavingMessageId(null);
    }
  };

  const handleDeleteSavedResponse = async (id: string) => {
    if (!authToken) return;
    try {
      await apiRequest(`/api/consultant/saved/${encodeURIComponent(id)}`, { method: 'DELETE' }, authToken);
      setSavedResponses((prev) => prev.filter((r) => r.id !== id));
      setChatMessages((prev) =>
        prev.map((m) => (m.savedId === id ? { ...m, savedId: undefined } : m))
      );
      notify('success', 'Saved advisory removed.');
    } catch (err) {
      notify('error', (err as Error).message || 'Could not remove saved advisory.');
    }
  };

  const handleAuthenticated = (token: string, nextUser: UserProfile) => {
    setAuthToken(token);
    setUser(nextUser);
    if (nextUser.preferredLanguage) {
      handleLanguageChange(nextUser.preferredLanguage);
    }
    fetchSavedTrips(token);
  };

  const handleLogout = async () => {
    if (authToken) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }
    setAuthToken(null);
    setUser(null);
    setSavedTrips([]);
    setSavedResponses([]);
    setCurrentSavedId(null);
    setActivePage('home');
    notify('info', 'Signed out successfully.');
  };

  const navigate = (page: PageView) => {
    setSharedViewTrip(null);
    setSharedError(null);
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartPlanning = (
    destination: string,
    style?: string,
    budget?: number,
    interests?: string[]
  ) => {
    setPlannerDraft({
      destination,
      startingLocation: user?.homeCity || 'Bengaluru',
      travelStyle: style || user?.preferredStyle || 'Cultural',
      budgetInr: budget || 28000,
      interests: interests || ['History', 'Food'],
    });
    navigate('planner');
  };

  const handlePlanFromExplorer = (dest: DestinationInfo) => {
    setSelectedDest(null);
    handleStartPlanning(dest.name, dest.defaultStyle, dest.startingBudgetNumber, dest.defaultInterests);
  };

  const handleGenerated = (itinerary: GeneratedItinerary, meta: TripMeta) => {
    setActiveItinerary(itinerary);
    setActiveMeta(meta);
    setCurrentSavedId(null);
    setCurrentShareId(null);
  };

  const saveCurrentTripInternal = async (): Promise<SavedTrip | null> => {
    if (!authToken || !user) {
      setAuthOpen(true);
      notify('info', 'Sign in to save your trip to the database.');
      return null;
    }
    if (!activeItinerary || !activeMeta) return null;

    setSavingTrip(true);
    try {
      const res = await apiRequest<{ trip: SavedTrip }>(
        '/api/trips',
        {
          method: 'POST',
          body: JSON.stringify({
            title: activeItinerary.tripTitle,
            destination: activeMeta.destination,
            startingLocation: activeMeta.startingLocation,
            startDate: activeMeta.startDate,
            endDate: activeMeta.endDate,
            travellers: activeMeta.travellers,
            budgetInr: activeMeta.budgetInr,
            travelStyle: activeMeta.travelStyle,
            interests: activeMeta.interests,
            transportPref: activeMeta.transportPref,
            accommodationPref: activeMeta.accommodationPref,
            language: activeMeta.language,
            itinerary: activeItinerary,
          }),
        },
        authToken
      );
      setCurrentSavedId(res.trip.id);
      setCurrentShareId(res.trip.shareId);
      setSavedTrips((prev) => [res.trip, ...prev]);
      notify('success', 'Trip saved to your account.');
      return res.trip;
    } catch (err) {
      notify('error', (err as Error).message || 'Could not save trip.');
      return null;
    } finally {
      setSavingTrip(false);
    }
  };

  const copyShareUrl = async (shareId: string) => {
    const url = `${window.location.origin}/?trip=${encodeURIComponent(shareId)}`;
    try {
      await navigator.clipboard.writeText(url);
      notify('success', 'Shareable itinerary link copied to clipboard.');
    } catch {
      notify('info', `Share link: ${url}`);
    }
  };

  const handleShareActive = async () => {
    if (currentShareId) {
      await copyShareUrl(currentShareId);
      return;
    }
    const saved = await saveCurrentTripInternal();
    if (saved) {
      await copyShareUrl(saved.shareId);
    }
  };

  const handleOpenSavedTrip = (trip: SavedTrip) => {
    setActiveItinerary(trip.itinerary);
    setActiveMeta({
      destination: trip.destination,
      startingLocation: trip.startingLocation,
      startDate: trip.startDate,
      endDate: trip.endDate,
      travellers: trip.travellers,
      budgetInr: trip.budgetInr,
      travelStyle: trip.travelStyle,
      interests: trip.interests,
      transportPref: trip.transportPref,
      accommodationPref: trip.accommodationPref,
      language: trip.language,
    });
    setCurrentSavedId(trip.id);
    setCurrentShareId(trip.shareId);
    navigate('planner');
  };

  const handleUpdateSavedTrip = async (
    id: string,
    patch: { title: string; startDate: string; endDate: string; travellers: number; budgetInr: number; notes: string }
  ) => {
    if (!authToken) return;
    try {
      const res = await apiRequest<{ trip: SavedTrip }>(
        `/api/trips/${encodeURIComponent(id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify(patch),
        },
        authToken
      );
      setSavedTrips((prev) => prev.map((t) => (t.id === id ? res.trip : t)));
      notify('success', 'Trip updated.');
    } catch (err) {
      notify('error', (err as Error).message || 'Failed to update trip.');
    }
  };

  const handleDeleteSavedTrip = async (id: string) => {
    if (!authToken) return;
    try {
      await apiRequest(`/api/trips/${encodeURIComponent(id)}`, { method: 'DELETE' }, authToken);
      setSavedTrips((prev) => prev.filter((t) => t.id !== id));
      if (currentSavedId === id) {
        setCurrentSavedId(null);
        setCurrentShareId(null);
      }
      notify('success', 'Trip deleted.');
    } catch (err) {
      notify('error', (err as Error).message || 'Failed to delete trip.');
    }
  };

  const activeShareUrl = currentShareId
    ? `${window.location.origin}/?trip=${encodeURIComponent(currentShareId)}`
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#102A43]">
      <Navbar
        activePage={activePage}
        onNavigate={navigate}
        user={user}
        onOpenAuth={() => setAuthOpen(true)}
        language={language}
      />

      <main className="flex-1">
        {sharedViewTrip ? (
          <div className="max-w-[1200px] mx-auto px-5 py-10 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div className="text-sm text-slate-600">
                Viewing shared itinerary · <span className="font-semibold text-[#102A43]">{sharedViewTrip.title}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  window.history.replaceState({}, '', '/');
                  setSharedViewTrip(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#102A43] text-white cursor-pointer"
              >
                Plan Your Own Trip
              </button>
            </div>
            <ItineraryView
              itinerary={sharedViewTrip.itinerary}
              meta={{
                destination: sharedViewTrip.destination,
                startingLocation: sharedViewTrip.startingLocation,
                startDate: sharedViewTrip.startDate,
                endDate: sharedViewTrip.endDate,
                travellers: sharedViewTrip.travellers,
                budgetInr: sharedViewTrip.budgetInr,
                travelStyle: sharedViewTrip.travelStyle,
                interests: sharedViewTrip.interests,
                transportPref: sharedViewTrip.transportPref,
                accommodationPref: sharedViewTrip.accommodationPref,
                language: sharedViewTrip.language,
              }}
              language={language}
              readOnly
              onOpenBudget={() => {
                setActiveItinerary(sharedViewTrip.itinerary);
                setActiveMeta({
                  destination: sharedViewTrip.destination,
                  startingLocation: sharedViewTrip.startingLocation,
                  startDate: sharedViewTrip.startDate,
                  endDate: sharedViewTrip.endDate,
                  travellers: sharedViewTrip.travellers,
                  budgetInr: sharedViewTrip.budgetInr,
                  travelStyle: sharedViewTrip.travelStyle,
                  interests: sharedViewTrip.interests,
                  transportPref: sharedViewTrip.transportPref,
                  accommodationPref: sharedViewTrip.accommodationPref,
                  language: sharedViewTrip.language,
                });
                navigate('budget');
              }}
            />
          </div>
        ) : sharedError ? (
          <div className="max-w-lg mx-auto px-5 py-20 text-center space-y-4">
            <h1 className="font-display text-2xl font-bold text-[#102A43]">Itinerary Unavailable</h1>
            <p className="text-sm text-slate-600">{sharedError}</p>
            <button
              type="button"
              onClick={() => {
                window.history.replaceState({}, '', '/');
                setSharedError(null);
              }}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#102A43] text-white cursor-pointer"
            >
              Return Home
            </button>
          </div>
        ) : (
          <>
            {activePage === 'home' && (
              <HomeView
                language={language}
                onLanguageChange={handleLanguageChange}
                onNavigate={navigate}
                onStartPlanning={handleStartPlanning}
                onInspectDestination={(dest) => {
                  setSelectedDest(dest);
                  navigate('explorer');
                }}
                onNotify={notify}
                chatMessages={chatMessages}
                onChatMessagesChange={setChatMessages}
                onSaveConsultantResponse={handleSaveConsultantResponse}
                savingMessageId={savingMessageId}
                activeItinerary={activeItinerary}
                activeMeta={activeMeta}
              />
            )}

            {activePage === 'planner' && (
              <PlannerView
                language={language}
                token={authToken}
                initialDraft={plannerDraft}
                defaultHomeCity={user?.homeCity || 'Bengaluru'}
                activeItinerary={activeItinerary}
                activeMeta={activeMeta}
                isCurrentSaved={Boolean(currentSavedId)}
                shareUrl={activeShareUrl}
                onGenerated={handleGenerated}
                onSaveTrip={saveCurrentTripInternal}
                savingTrip={savingTrip}
                onShareTrip={handleShareActive}
                onOpenBudget={() => navigate('budget')}
                onNotify={notify}
              />
            )}

            {activePage === 'explorer' && (
              <ExplorerView
                language={language}
                selectedDestination={selectedDest}
                onSelectDestination={setSelectedDest}
                onPlanDestination={handlePlanFromExplorer}
                onNotify={notify}
              />
            )}

            {activePage === 'budget' && (
              <BudgetView
                language={language}
                activeItinerary={activeItinerary}
                activeMeta={activeMeta}
                onGoToPlanner={() => navigate('planner')}
              />
            )}

            {activePage === 'saved' && (
              <SavedTripsView
                language={language}
                user={user}
                trips={savedTrips}
                savedResponses={savedResponses}
                loading={loadingTrips}
                onOpenAuth={() => setAuthOpen(true)}
                onGoToPlanner={() => navigate('planner')}
                onOpenTrip={handleOpenSavedTrip}
                onUpdateTrip={handleUpdateSavedTrip}
                onDeleteTrip={handleDeleteSavedTrip}
                onDeleteSavedResponse={handleDeleteSavedResponse}
                onCopyShareLink={copyShareUrl}
                onNotify={notify}
              />
            )}

            {activePage === 'profile' && user && authToken && (
              <ProfileView
                user={user}
                token={authToken}
                savedCount={savedTrips.length}
                onProfileUpdated={(updated) => {
                  setUser(updated);
                  handleLanguageChange(updated.preferredLanguage);
                }}
                onLogout={handleLogout}
                onNotify={notify}
              />
            )}
          </>
        )}
      </main>

      <Footer
        onNavigate={navigate}
        language={language}
        onLanguageChange={handleLanguageChange}
      />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        language={language}
        onAuthenticated={handleAuthenticated}
        onNotify={notify}
      />

      {/* Toast Notifications */}
      <div className="fixed top-20 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm bg-white ${
              toast.type === 'success'
                ? 'border-emerald-200 text-emerald-900'
                : toast.type === 'error'
                  ? 'border-red-200 text-red-900'
                  : 'border-sky-200 text-[#102A43]'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
            )}
            <span className="leading-snug flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
