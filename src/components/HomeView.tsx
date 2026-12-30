import {
  ArrowRight,
  Calendar,
  CloudSun,
  Compass,
  Globe,
  Map as MapIcon,
  Navigation,
  RotateCcw,
  Send,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { DESTINATIONS } from '../data/destinations';
import { LANGUAGE_LABELS, TRANSLATIONS } from '../i18n';
import { apiRequest } from '../lib/api';
import type {
  ChatMessage,
  ConsultantResponse,
  DestinationInfo,
  GeneratedItinerary,
  Language,
  PageView,
  TripMeta,
} from '../types';
import { ConsultantMessageCard } from './ConsultantMessageCard';
import { DestinationCard } from './DestinationCard';
import { VoiceSearchButton } from './VoiceSearchButton';

interface HomeViewProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onNavigate: (page: PageView) => void;
  onStartPlanning: (destination: string, style?: string, budget?: number, interests?: string[]) => void;
  onInspectDestination: (dest: DestinationInfo) => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
  chatMessages: ChatMessage[];
  onChatMessagesChange: (updater: (prev: ChatMessage[]) => ChatMessage[]) => void;
  onSaveConsultantResponse: (msgId: string, data: ConsultantResponse) => Promise<void>;
  savingMessageId: string | null;
  activeItinerary: GeneratedItinerary | null;
  activeMeta: TripMeta | null;
}

const QUICK_SUGGESTIONS = [
  'Show me places to visit near Goa',
  'Plan a trip to Goa',
  'Explore Karnataka',
  'Budget-friendly destinations',
  'Plan a family vacation',
];

export function HomeView({
  language,
  onLanguageChange,
  onNavigate,
  onStartPlanning,
  onInspectDestination,
  onNotify,
  chatMessages,
  onChatMessagesChange,
  onSaveConsultantResponse,
  savingMessageId,
  activeItinerary,
  activeMeta,
}: HomeViewProps) {
  const [chatInput, setChatInput] = useState('');
  const [startingLocation, setStartingLocation] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const responseEndRef = useRef<HTMLDivElement | null>(null);
  const t = TRANSLATIONS[language];

  const popular = DESTINATIONS.slice(0, 5);
  const trending = DESTINATIONS.filter((d) => d.trending).slice(0, 4);

  useEffect(() => {
    if (chatMessages.length > 0 || chatLoading) {
      responseEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [chatMessages, chatLoading]);

  const sendChatMessage = async (rawText: string) => {
    const cleaned = rawText.trim();
    if (!cleaned || chatLoading) return;

    const userMsg: ChatMessage = {
      id: `${Date.now()}-u`,
      role: 'user',
      text: cleaned,
    };

    const nextThread = [...chatMessages, userMsg];
    onChatMessagesChange(() => nextThread);
    setChatInput('');
    setChatLoading(true);

    const tripContext =
      activeItinerary && activeMeta
        ? `Active itinerary destination: ${activeMeta.destination}; Dates: ${activeMeta.startDate} to ${activeMeta.endDate}; Travellers: ${activeMeta.travellers}; Budget INR: ${activeMeta.budgetInr}; Title: ${activeItinerary.tripTitle}`
        : undefined;

    try {
      const apiMessages = nextThread.slice(-16).map((m) => ({ role: m.role, text: m.text }));
      const res = await apiRequest<{ reply: string; consultant?: ConsultantResponse }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          messages: apiMessages,
          language,
          tripContext,
          startingLocation: startingLocation.trim() || undefined,
        }),
      });

      const botMsg: ChatMessage = {
        id: `${Date.now()}-a`,
        role: 'assistant',
        text: res.reply,
        consultant: res.consultant,
      };
      onChatMessagesChange((prev) => [...prev, botMsg]);
    } catch (err) {
      const errText =
        (err as Error).message || 'Could not reach the travel consultant right now. Please retry.';
      onNotify('error', errText);
      onChatMessagesChange((prev) => [
        ...prev,
        {
          id: `${Date.now()}-err`,
          role: 'assistant',
          text: errText,
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendChatMessage(chatInput);
  };

  const handleClearChat = () => {
    onChatMessagesChange(() => []);
    setChatInput('');
  };

  const handleCreateFullItinerary = () => {
    const lastUser = [...chatMessages].reverse().find((m) => m.role === 'user')?.text?.toLowerCase() || '';
    if (lastUser.includes('goa')) {
      onStartPlanning('South Goa', 'Relaxation', 22000, ['Beaches', 'Food', 'Nature']);
      return;
    }
    if (lastUser.includes('karnataka') || lastUser.includes('hampi')) {
      onStartPlanning('Hampi', 'Cultural', 16000, ['History', 'Temples', 'Nature']);
      return;
    }
    if (lastUser.includes('jaipur')) {
      onStartPlanning('Jaipur', 'Cultural', 24000, ['History', 'Food', 'Shopping']);
      return;
    }
    if (lastUser.includes('kerala')) {
      onStartPlanning('Alleppey & Munnar', 'Relaxation', 30000, ['Nature', 'Food', 'Beaches']);
      return;
    }
    if (lastUser.includes('kyoto')) {
      onStartPlanning('Kyoto', 'Cultural', 135000, ['History', 'Temples', 'Food']);
      return;
    }
    if (lastUser.includes('family')) {
      onStartPlanning('Singapore', 'Family', 92000, ['Food', 'Shopping', 'Nature']);
      return;
    }
    onNavigate('planner');
  };

  const experiences = [
    {
      number: '01.',
      title: 'Coastal Slow Travel',
      desc: 'Unrushed beach mornings, seafood kitchens, sunset viewpoints, and calm boutique stays in Goa or Bali.',
      style: 'Relaxation',
      destination: 'South Goa',
      interests: ['Beaches', 'Food', 'Nature'],
      budget: 24000,
    },
    {
      number: '02.',
      title: 'Royal Heritage & Architecture',
      desc: 'Fort openings timed for morning light, old-city walking circuits, stepwells, and local craft markets.',
      style: 'Cultural',
      destination: 'Jaipur',
      interests: ['History', 'Shopping', 'Food'],
      budget: 26000,
    },
    {
      number: '03.',
      title: 'High-Altitude Mountain Trails',
      desc: 'Balanced acclimatization pacing, scenic rail or road passes, alpine lakes, and warm homestays.',
      style: 'Adventure',
      destination: 'Leh & Ladakh',
      interests: ['Mountains', 'Nature'],
      budget: 42000,
    },
    {
      number: '04.',
      title: 'Temple & Cultural Immersion',
      desc: 'Dawn rituals, serene courtyards, regional vegetarian cuisine, and walkable historic quarters.',
      style: 'Cultural',
      destination: 'Kyoto',
      interests: ['Temples', 'History', 'Food'],
      budget: 135000,
    },
  ];

  const pillars = [
    {
      icon: Calendar,
      title: 'Balanced Day-Wise Pacing',
      text: 'Every itinerary sequences morning, afternoon, and evening stops geographically so you spend time exploring instead of backtracking.',
    },
    {
      icon: Wallet,
      title: 'INR Budget Intelligence',
      text: 'Breaks down indicative transport, stay, food, and activity costs in Indian Rupees with interactive Donut and Bar charts.',
    },
    {
      icon: CloudSun,
      title: 'Live Forecast Integration',
      text: 'Pulls real 5-day destination weather directly from Open-Meteo so packing lists and outdoor stops fit actual conditions.',
    },
    {
      icon: MapIcon,
      title: 'Interactive Route Mapping',
      text: 'Plots generated attractions on an interactive OpenStreetMap canvas with numbered stops and connected daily route paths.',
    },
  ];

  return (
    <div>
      {/* Centered AI Travel Chatbot Main Hero Section */}
      <section className="bg-white border-b border-[#E5E7EB] min-h-[calc(100vh-4rem)] flex items-center justify-center px-5 py-12 md:py-16">
        <div
          className={`w-full mx-auto flex flex-col items-center text-center ${
            chatMessages.length > 0 ? 'max-w-5xl' : 'max-w-3xl'
          }`}
        >
          {/* Language Switcher centered above heading */}
          <div className="flex items-center justify-center gap-2 mb-6">
            <Globe className="w-3.5 h-3.5 text-[#1E3A5F]" />
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB]">
              {(['en', 'hi', 'kn'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onLanguageChange(lang)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    language === lang
                      ? 'bg-[#1E3A5F] text-white'
                      : 'text-[#333333] hover:bg-white'
                  }`}
                >
                  {LANGUAGE_LABELS[lang]}
                </button>
              ))}
            </div>
          </div>

          <h1 className="font-display text-[#1E3A5F] font-bold tracking-tight leading-[1.15] text-[clamp(2rem,4vw,3.15rem)] max-w-2xl">
            Where Do You Want to Explore?
          </h1>
          <p className="mt-3 text-base sm:text-lg text-[#333333]/85 leading-relaxed max-w-xl">
            Your AI travel companion is ready to plan your next adventure.
          </p>

          {/* Centered Clean Chatbot Container */}
          <div className="mt-8 w-full rounded-xl bg-white border border-[#E5E7EB] shadow-sm overflow-hidden">
            {/* Simple Navy Blue Header */}
            <div className="px-5 py-3.5 bg-[#1E3A5F] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-left">
                <Sparkles className="w-4 h-4 text-white/90 shrink-0" />
                <span className="font-display text-sm font-semibold">
                  TravelMate AI Travel Consultant
                </span>
              </div>
              {chatMessages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearChat}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-white/90 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            <div className="p-4 sm:p-6 space-y-5">
              {/* Large Centered Chat Input Box */}
              <form
                onSubmit={handleChatSubmit}
                className="w-full flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-1.5 rounded-lg bg-white border border-[#E5E7EB] focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/15 transition-colors"
              >
                <div className="flex items-center flex-1 gap-2 px-2.5 py-1">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    disabled={chatLoading}
                    placeholder="Ask me anything about your next trip..."
                    aria-label="Ask TravelMate AI about your next trip"
                    className="w-full bg-transparent text-[#333333] placeholder:text-slate-400 text-sm sm:text-base py-1.5 focus:outline-none text-left"
                  />
                  <VoiceSearchButton
                    language={language}
                    onResult={(text) => {
                      setChatInput(text);
                      onNotify('success', `Heard: "${text}"`);
                    }}
                    onUnsupported={(msg) => onNotify('info', msg)}
                    ariaLabel={t.hero.voiceListen}
                    className="w-9 h-9"
                  />
                </div>

                <button
                  type="submit"
                  disabled={chatLoading || !chatInput.trim()}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-md text-sm font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-55 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Send</span>
                </button>
              </form>

              {/* Optional Starting Location for Live Route Distance */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2 text-xs text-[#333333]">
                <label
                  htmlFor="home-starting-location"
                  className="inline-flex items-center gap-1.5 text-slate-600 font-medium whitespace-nowrap"
                >
                  <Navigation className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Starting from (optional, for route & distance):</span>
                </label>
                <input
                  id="home-starting-location"
                  type="text"
                  value={startingLocation}
                  onChange={(e) => setStartingLocation(e.target.value)}
                  disabled={chatLoading}
                  placeholder="e.g. Bengaluru, Mumbai, Delhi"
                  className="w-full sm:w-56 px-3 py-1.5 rounded-md bg-[#F3F4F6] border border-[#E5E7EB] text-xs text-[#333333] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#2563EB]"
                />
              </div>

              {/* Centered Quick Suggestion Buttons */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                {QUICK_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    disabled={chatLoading}
                    onClick={() => sendChatMessage(suggestion)}
                    className="px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium text-[#333333] bg-[#F3F4F6] hover:bg-[#E5E7EB] border border-[#E5E7EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>

              {/* AI-Generated Responses & Loading State Below Input */}
              {(chatMessages.length > 0 || chatLoading) && (
                <div className="pt-4 border-t border-[#E5E7EB] text-left">
                  <div className="max-h-[760px] overflow-y-auto space-y-4 pr-1">
                    {chatMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        {msg.role === 'user' ? (
                          <div className="max-w-[85%] rounded-lg px-4 py-2.5 text-sm leading-relaxed bg-[#F3F4F6] text-[#333333] border border-[#E5E7EB]">
                            {msg.text}
                          </div>
                        ) : msg.consultant ? (
                          <ConsultantMessageCard
                            data={msg.consultant}
                            isSaved={Boolean(msg.savedId)}
                            saving={savingMessageId === msg.id}
                            onSave={() => onSaveConsultantResponse(msg.id, msg.consultant!)}
                            onCopySuccess={(m) => onNotify('success', m)}
                            onNotify={onNotify}
                          />
                        ) : (
                          <div className="max-w-[88%] rounded-lg px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap bg-white text-[#333333] border border-[#E5E7EB] shadow-sm">
                            <div className="text-xs font-semibold text-[#1E3A5F] mb-1">
                              TravelMate AI Consultant
                            </div>
                            {msg.text}
                          </div>
                        )}
                      </div>
                    ))}

                    {chatLoading && (
                      <div className="flex justify-start">
                        <div className="inline-flex items-center gap-2 rounded-lg bg-white border border-[#E5E7EB] shadow-sm px-4 py-2.5 text-xs font-medium text-[#333333]">
                          <span className="flex items-center gap-1" aria-hidden="true">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#1E3A5F] animate-pulse" />
                            <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] animate-pulse [animation-delay:150ms]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-[#1E3A5F] animate-pulse [animation-delay:300ms]" />
                          </span>
                          <span>Loading live nearby places, route & travel guide...</span>
                        </div>
                      </div>
                    )}
                    <div ref={responseEndRef} />
                  </div>
                </div>
              )}

              {/* Primary CTA to Existing Travel Planner */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleCreateFullItinerary}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Create Full Travel Itinerary</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('explorer')}
                  className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg text-sm font-medium text-[#1E3A5F] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.home.exploreAll}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Destinations Asymmetric Showcase */}
      <section className="max-w-[1200px] mx-auto px-5 pt-16 md:pt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-[#102A43] tracking-tight">
              {t.home.popularTitle}
            </h2>
            <p className="mt-1.5 text-slate-600 text-sm md:text-base max-w-xl">
              {t.home.popularSub}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explorer')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0284C7] hover:text-[#102A43] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{t.home.exploreAll}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6">
            <DestinationCard
              destination={popular[0]}
              onSelect={onInspectDestination}
              variant="featured"
            />
          </div>
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
            {popular.slice(1, 5).map((dest) => (
              <DestinationCard key={dest.id} destination={dest} onSelect={onInspectDestination} />
            ))}
          </div>
        </div>
      </section>

      {/* Featured Travel Experiences (Editorial Numbered Layout) */}
      <section className="max-w-[1200px] mx-auto px-5 pt-20">
        <div className="mb-10">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-[#102A43] tracking-tight">
            {t.home.experiencesTitle}
          </h2>
          <p className="mt-1.5 text-slate-600 text-sm md:text-base max-w-xl">
            {t.home.experiencesSub}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden">
          {experiences.map((exp) => (
            <div
              key={exp.number}
              className="bg-white p-7 flex flex-col justify-between gap-6 hover:bg-slate-50/70 transition-colors"
            >
              <div>
                <div className="font-mono text-xs text-[#0284C7] mb-2">{exp.number}</div>
                <h3 className="font-display text-xl font-bold text-[#102A43]">{exp.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{exp.desc}</p>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <span className="text-xs text-slate-500 tabular-nums">
                  {exp.destination} · {exp.style} · ₹{exp.budget.toLocaleString('en-IN')}+
                </span>
                <button
                  type="button"
                  onClick={() => onStartPlanning(exp.destination, exp.style, exp.budget, exp.interests)}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-[#102A43] hover:text-[#E58122] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{t.home.planThisTrip}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Trending Routes Strip */}
      <section className="max-w-[1200px] mx-auto px-5 pt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-[#102A43] tracking-tight">
              {t.home.trendingTitle}
            </h2>
            <p className="mt-1.5 text-slate-600 text-sm md:text-base">{t.home.trendingSub}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {trending.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => onStartPlanning(d.name, d.defaultStyle, d.startingBudgetNumber, d.defaultInterests)}
              className="text-left p-5 rounded-xl bg-white border border-slate-200 hover:border-[#38BDF8] transition-colors cursor-pointer flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{d.country}</span>
                  <Compass className="w-3.5 h-3.5 text-[#0284C7]" />
                </div>
                <div className="font-display text-lg font-bold text-[#102A43] mt-1">{d.name}</div>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2">{d.tagline}</p>
              </div>
              <div className="text-xs font-mono text-[#102A43] tabular-nums pt-3 border-t border-slate-100">
                {d.idealDays} · {d.estimatedBudgetInr}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Why Choose TravelMate AI */}
      <section className="max-w-[1200px] mx-auto px-5 pt-20">
        <div className="rounded-2xl bg-[#102A43] text-white p-8 md:p-12">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
              {t.home.whyTitle}
            </h2>
            <p className="mt-2 text-slate-300 text-sm md:text-base">{t.home.whySub}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {pillars.map((p) => {
              const Icon = p.icon;
              return (
                <div key={p.title} className="space-y-3">
                  <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-[#38BDF8]" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-white">{p.title}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">{p.text}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-10 pt-8 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-slate-300">
              Ready to build your custom day-by-day route and INR budget?
            </p>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-[#102A43] bg-[#FF9F43] hover:bg-[#ffb062] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Create Full Travel Itinerary</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
