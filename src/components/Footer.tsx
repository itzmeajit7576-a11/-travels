import { Globe } from 'lucide-react';
import type { Language, PageView } from '../types';
import { LANGUAGE_LABELS, TRANSLATIONS } from '../i18n';

interface FooterProps {
  onNavigate: (page: PageView) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
}

export function Footer({ onNavigate, language, onLanguageChange }: FooterProps) {
  const t = TRANSLATIONS[language];

  return (
    <footer className="bg-[#102A43] text-slate-300 mt-20">
      <div className="max-w-[1200px] mx-auto px-5 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-white/10">
          <div className="md:col-span-5 space-y-3">
            <div className="font-display text-xl font-extrabold tracking-tight text-white">
              TRAVELMATE AI
            </div>
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              Plan realistic day-wise itineraries, visualize indicative budgets in INR, check live
              weather forecasts, and map every attraction stop across India and worldwide.
            </p>
          </div>

          <div className="md:col-span-2 space-y-2.5 text-sm">
            <div className="font-display font-semibold text-white mb-3">Navigate</div>
            <button type="button" onClick={() => onNavigate('home')} className="block hover:text-white transition-colors cursor-pointer">{t.nav.home}</button>
            <button type="button" onClick={() => onNavigate('planner')} className="block hover:text-white transition-colors cursor-pointer">{t.nav.planner}</button>
            <button type="button" onClick={() => onNavigate('explorer')} className="block hover:text-white transition-colors cursor-pointer">{t.nav.explorer}</button>
            <button type="button" onClick={() => onNavigate('budget')} className="block hover:text-white transition-colors cursor-pointer">{t.nav.budget}</button>
            <button type="button" onClick={() => onNavigate('saved')} className="block hover:text-white transition-colors cursor-pointer">{t.nav.saved}</button>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-sm">
            <div className="font-display font-semibold text-white mb-3">Data Sources</div>
            <p className="text-slate-300">Itineraries powered by Google Gemini</p>
            <p className="text-slate-300">Live weather by Open-Meteo</p>
            <p className="text-slate-300">Maps via OpenStreetMap & Leaflet</p>
          </div>

          <div className="md:col-span-2 space-y-3 text-sm">
            <div className="flex items-center gap-2 font-display font-semibold text-white">
              <Globe className="w-4 h-4 text-[#38BDF8]" />
              <span>Language</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {(['en', 'hi', 'kn'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onLanguageChange(lang)}
                  className={`text-left text-sm transition-colors cursor-pointer ${
                    language === lang ? 'text-[#FF9F43] font-semibold' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {LANGUAGE_LABELS[lang]}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <span>© 2026 TRAVELMATE AI. Indicative estimates only; verify live rates before booking.</span>
          <span>English · हिन्दी · ಕನ್ನಡ</span>
        </div>
      </div>
    </footer>
  );
}
