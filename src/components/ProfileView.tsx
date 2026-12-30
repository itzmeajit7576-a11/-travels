import { Check, History, Loader2, LogOut, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { TRAVEL_STYLES } from '../data/destinations';
import { LANGUAGE_LABELS } from '../i18n';
import { apiRequest } from '../lib/api';
import type { Language, TravelHistoryItem, UserProfile } from '../types';

interface ProfileViewProps {
  user: UserProfile;
  token: string;
  savedCount: number;
  onProfileUpdated: (user: UserProfile) => void;
  onLogout: () => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function ProfileView({
  user,
  token,
  savedCount,
  onProfileUpdated,
  onLogout,
  onNotify,
}: ProfileViewProps) {
  const [name, setName] = useState(user.name);
  const [homeCity, setHomeCity] = useState(user.homeCity);
  const [preferredStyle, setPreferredStyle] = useState(user.preferredStyle);
  const [preferredLanguage, setPreferredLanguage] = useState<Language>(user.preferredLanguage);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [history, setHistory] = useState<TravelHistoryItem[]>([]);

  useEffect(() => {
    setName(user.name);
    setHomeCity(user.homeCity);
    setPreferredStyle(user.preferredStyle);
    setPreferredLanguage(user.preferredLanguage);
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    apiRequest<{ history: TravelHistoryItem[] }>('/api/history', {}, token)
      .then((res) => {
        if (!cancelled) setHistory(res.history);
      })
      .catch(() => {
        if (!cancelled) setHistory([]);
      });
    return () => {
      cancelled = true;
    };
  }, [token, savedCount]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      const res = await apiRequest<{ user: UserProfile }>(
        '/api/auth/profile',
        {
          method: 'PATCH',
          body: JSON.stringify({
            name: name.trim(),
            homeCity: homeCity.trim(),
            preferredStyle,
            preferredLanguage,
          }),
        },
        token
      );
      onProfileUpdated(res.user);
      setSavedNotice(true);
      onNotify('success', 'Profile preferences updated.');
      setTimeout(() => setSavedNotice(false), 2500);
    } catch (err) {
      onNotify('error', (err as Error).message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[1000px] mx-auto px-5 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#102A43] text-white flex items-center justify-center">
            <User className="w-7 h-7" />
          </div>
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-bold text-[#102A43]">
              {user.name}
            </h1>
            <p className="text-sm text-slate-500">
              {user.email} · {savedCount} saved trip{savedCount === 1 ? '' : 's'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form
          onSubmit={handleSave}
          className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-[#102A43]">Travel Preferences</h2>
          <div>
            <label htmlFor="prof-name" className="block text-xs font-semibold text-slate-600 mb-1">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#102A43] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>
          <div>
            <label htmlFor="prof-city" className="block text-xs font-semibold text-slate-600 mb-1">
              Default Starting City
            </label>
            <input
              id="prof-city"
              type="text"
              value={homeCity}
              onChange={(e) => setHomeCity(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#102A43] focus:outline-none focus:border-[#38BDF8]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="prof-style" className="block text-xs font-semibold text-slate-600 mb-1">
                Travel Style
              </label>
              <select
                id="prof-style"
                value={preferredStyle}
                onChange={(e) => setPreferredStyle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-[#102A43] bg-white focus:outline-none focus:border-[#38BDF8]"
              >
                {TRAVEL_STYLES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="prof-lang" className="block text-xs font-semibold text-slate-600 mb-1">
                Language
              </label>
              <select
                id="prof-lang"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as Language)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-[#102A43] bg-white focus:outline-none focus:border-[#38BDF8]"
              >
                {(['en', 'hi', 'kn'] as Language[]).map((lang) => (
                  <option key={lang} value={lang}>{LANGUAGE_LABELS[lang]}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#102A43] hover:bg-[#1B3B5A] transition-colors cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : savedNotice ? <Check className="w-4 h-4" /> : null}
            <span>{savedNotice ? 'Saved' : 'Save Preferences'}</span>
          </button>
        </form>

        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#0284C7]" />
            <h2 className="font-display text-lg font-bold text-[#102A43]">Recent Travel History</h2>
          </div>

          {history.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              Your generated and saved trip activity will appear here automatically.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 max-h-[300px] overflow-y-auto">
              {history.map((item) => (
                <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-[#102A43]">{item.destination}</span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{item.summary}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
