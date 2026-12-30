import type { Language } from './types';

export const LANGUAGE_LABELS: Record<Language, string> = {
  en: 'English',
  hi: 'हिन्दी',
  kn: 'ಕನ್ನಡ',
};

export interface Translations {
  nav: {
    home: string;
    planner: string;
    explorer: string;
    budget: string;
    saved: string;
    signIn: string;
    profile: string;
  };
  hero: {
    heading: string;
    subtitle: string;
    searchPlaceholder: string;
    planButton: string;
    voiceListen: string;
    voiceListening: string;
    quickStart: string;
  };
  home: {
    popularTitle: string;
    popularSub: string;
    trendingTitle: string;
    trendingSub: string;
    experiencesTitle: string;
    experiencesSub: string;
    whyTitle: string;
    whySub: string;
    exploreAll: string;
    planThisTrip: string;
  };
  planner: {
    title: string;
    subtitle: string;
    destination: string;
    startingLocation: string;
    departureDate: string;
    returnDate: string;
    travellers: string;
    budgetInr: string;
    travelStyle: string;
    interests: string;
    transportPref: string;
    accommodationPref: string;
    generateBtn: string;
    generatingTitle: string;
    generatingSub: string;
    saveTrip: string;
    savedLabel: string;
    downloadPdf: string;
    shareTrip: string;
    viewBudget: string;
    morning: string;
    afternoon: string;
    evening: string;
    localFood: string;
    attractions: string;
    travelTips: string;
    packingList: string;
    liveWeather: string;
    routeMap: string;
  };
  explorer: {
    title: string;
    subtitle: string;
    all: string;
    india: string;
    international: string;
    searchPlaceholder: string;
    bestTime: string;
    estBudget: string;
  };
  budget: {
    title: string;
    subtitle: string;
    breakdownTitle: string;
    calculatorTitle: string;
    totalEstimated: string;
    transportation: string;
    accommodation: string;
    food: string;
    activities: string;
    shopping: string;
    other: string;
  };
  saved: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptySub: string;
    signInRequired: string;
    edit: string;
    delete: string;
    open: string;
    share: string;
    pdf: string;
  };
  chat: {
    title: string;
    subtitle: string;
    placeholder: string;
    send: string;
    greeting: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    nav: {
      home: 'Home',
      planner: 'Plan Trip',
      explorer: 'Explore',
      budget: 'Budget',
      saved: 'Saved',
      signIn: 'Sign In',
      profile: 'Profile',
    },
    hero: {
      heading: 'Explore the World with AI.',
      subtitle: 'Your personal AI-powered travel companion.',
      searchPlaceholder: 'Where would you like to go? (e.g., Jaipur, Kyoto, Goa)',
      planButton: 'Plan Trip',
      voiceListen: 'Voice search',
      voiceListening: 'Listening...',
      quickStart: 'Popular:',
    },
    home: {
      popularTitle: 'Popular Destinations',
      popularSub: 'Handpicked Indian and global escapes curated for effortless route planning.',
      trendingTitle: 'Trending Travel Routes',
      trendingSub: 'Seasonal journeys travellers are building right now.',
      experiencesTitle: 'Featured Travel Experiences',
      experiencesSub: 'Choose a mood and let TravelMate AI shape the pacing, dining, and stays.',
      whyTitle: 'Why Choose TravelMate AI',
      whySub: 'Practical planning intelligence built around real weather, budgets in INR, and interactive routes.',
      exploreAll: 'Explore All Destinations',
      planThisTrip: 'Plan This Trip',
    },
    planner: {
      title: 'AI Travel Planner',
      subtitle: 'Tell us your dates, travellers, and budget in INR to receive a tailored day-wise itinerary.',
      destination: 'Destination',
      startingLocation: 'Starting Location',
      departureDate: 'Departure Date',
      returnDate: 'Return Date',
      travellers: 'Number of Travellers',
      budgetInr: 'Total Budget (INR)',
      travelStyle: 'Travel Style',
      interests: 'Personal Interests',
      transportPref: 'Transportation Preference',
      accommodationPref: 'Accommodation Preference',
      generateBtn: 'Generate My Trip with AI',
      generatingTitle: 'Crafting your personalized itinerary',
      generatingSub: 'Organizing day-wise stops, indicative INR budgets, local food picks, and map coordinates.',
      saveTrip: 'Save Trip',
      savedLabel: 'Saved',
      downloadPdf: 'Download PDF',
      shareTrip: 'Share Link',
      viewBudget: 'Budget Chart',
      morning: 'Morning',
      afternoon: 'Afternoon',
      evening: 'Evening',
      localFood: 'Local Food Recommendations',
      attractions: 'Key Attractions',
      travelTips: 'Travel Tips',
      packingList: 'Packing Checklist',
      liveWeather: 'Live Destination Weather',
      routeMap: 'Recommended Route Map',
    },
    explorer: {
      title: 'Destination Explorer',
      subtitle: 'Compare Indian heritage circuits and international getaways with live weather and estimated costs.',
      all: 'All',
      india: 'India',
      international: 'International',
      searchPlaceholder: 'Search cities, states, or countries...',
      bestTime: 'Best time',
      estBudget: 'Indicative budget',
    },
    budget: {
      title: 'Budget Planner',
      subtitle: 'Visualize trip expenses in INR across every category and simulate costs before booking.',
      breakdownTitle: 'Itinerary Expense Breakdown',
      calculatorTitle: 'Travel Expense Calculator',
      totalEstimated: 'Total Estimated Cost',
      transportation: 'Transportation',
      accommodation: 'Accommodation',
      food: 'Food',
      activities: 'Activities',
      shopping: 'Shopping',
      other: 'Other Expenses',
    },
    saved: {
      title: 'Saved Trips',
      subtitle: 'Revisit, edit, share, or export your generated travel itineraries as PDFs.',
      emptyTitle: 'No saved trips yet',
      emptySub: 'Generate a personalized itinerary in the AI Planner and save it here for quick access.',
      signInRequired: 'Sign in to save, edit, and revisit your itineraries across visits.',
      edit: 'Edit',
      delete: 'Delete',
      open: 'Open',
      share: 'Copy Link',
      pdf: 'PDF',
    },
    chat: {
      title: 'TravelMate Assistant',
      subtitle: 'Ask about routes, food, transport, or INR budgets',
      placeholder: 'Ask anything about your trip...',
      send: 'Send',
      greeting: 'Hi! Ask me about tourist attractions, local food, best routes, transport tips, or trip budgets in INR.',
    },
  },
  hi: {
    nav: {
      home: 'होम',
      planner: 'यात्रा योजना',
      explorer: 'गंतव्य देखें',
      budget: 'बजट',
      saved: 'सहेजी यात्राएं',
      signIn: 'साइन इन',
      profile: 'प्रोफ़ाइल',
    },
    hero: {
      heading: 'Explore the World with AI.',
      subtitle: 'आपका व्यक्तिगत एआई-संचालित यात्रा साथी।',
      searchPlaceholder: 'आप कहाँ जाना चाहते हैं? (जैसे जयपुर, गोवा, क्योटो)',
      planButton: 'योजना बनाएं',
      voiceListen: 'वॉइस खोज',
      voiceListening: 'सुन रहे हैं...',
      quickStart: 'लोकप्रिय:',
    },
    home: {
      popularTitle: 'लोकप्रिय गंतव्य',
      popularSub: 'आसान यात्रा योजना के लिए चुने गए भारतीय और अंतर्राष्ट्रीय शहर।',
      trendingTitle: 'ट्रेंडिंग यात्रा रूट',
      trendingSub: 'मौसम के अनुसार यात्री जिनकी योजना अभी बना रहे हैं।',
      experiencesTitle: 'विशेष यात्रा अनुभव',
      experiencesSub: 'अपनी पसंद चुनें और TravelMate AI को आपकी पूरी योजना तैयार करने दें।',
      whyTitle: 'TravelMate AI क्यों चुनें',
      whySub: 'लाइव मौसम, रुपये (INR) में बजट और इंटरैक्टिव मैप के साथ स्मार्ट योजना।',
      exploreAll: 'सभी गंतव्य देखें',
      planThisTrip: 'योजना शुरू करें',
    },
    planner: {
      title: 'एआई ट्रैवल प्लानर',
      subtitle: 'अपनी तारीखें, यात्री संख्या और रुपये (INR) में बजट दर्ज करें और दिन-वार यात्रा कार्यक्रम पाएं।',
      destination: 'गंतव्य',
      startingLocation: 'प्रस्थान शहर',
      departureDate: 'प्रस्थान तारीख',
      returnDate: 'वापसी तारीख',
      travellers: 'यात्रियों की संख्या',
      budgetInr: 'कुल बजट (INR)',
      travelStyle: 'यात्रा शैली',
      interests: 'आपकी रुचियां',
      transportPref: 'परिवहन विकल्प',
      accommodationPref: 'ठहरने की पसंद',
      generateBtn: 'Generate My Trip with AI',
      generatingTitle: 'आपकी यात्रा योजना तैयार हो रही है',
      generatingSub: 'दिन-वार स्थान, अनुमानित बजट (INR), स्थानीय भोजन और मैप रूट जोड़े जा रहे हैं।',
      saveTrip: 'यात्रा सहेजें',
      savedLabel: 'सहेजा गया',
      downloadPdf: 'PDF डाउनलोड',
      shareTrip: 'लिंक साझा करें',
      viewBudget: 'बजट चार्ट',
      morning: 'सुबह',
      afternoon: 'दोपहर',
      evening: 'शाम',
      localFood: 'स्थानीय भोजन सुझाव',
      attractions: 'प्रमुख आकर्षण',
      travelTips: 'यात्रा सुझाव',
      packingList: 'पैकिंग सूची',
      liveWeather: 'लाइव मौसम',
      routeMap: 'सुझाया गया रूट मैप',
    },
    explorer: {
      title: 'गंतव्य एक्सप्लोरर',
      subtitle: 'लाइव मौसम और अनुमानित बजट के साथ भारत और दुनिया के शहर देखें।',
      all: 'सभी',
      india: 'भारत',
      international: 'अंतर्राष्ट्रीय',
      searchPlaceholder: 'शहर, राज्य या देश खोजें...',
      bestTime: 'सबसे अच्छा समय',
      estBudget: 'अनुमानित बजट',
    },
    budget: {
      title: 'बजट प्लानर',
      subtitle: 'बुकिंग से पहले हर श्रेणी में अपने INR खर्च का विश्लेषण करें।',
      breakdownTitle: 'यात्रा खर्च विवरण',
      calculatorTitle: 'ट्रैवल खर्च कैलकुलेटर',
      totalEstimated: 'कुल अनुमानित खर्च',
      transportation: 'परिवहन',
      accommodation: 'ठहराव',
      food: 'भोजन',
      activities: 'गतिविधियां',
      shopping: 'खरीदारी',
      other: 'अन्य खर्च',
    },
    saved: {
      title: 'सहेजी गई यात्राएं',
      subtitle: 'अपनी यात्रा योजनाएं देखें, संपादित करें, साझा करें या PDF में डाउनलोड करें।',
      emptyTitle: 'अभी कोई सहेजी गई यात्रा नहीं है',
      emptySub: 'AI प्लानर में यात्रा बनाएं और यहाँ सहेजें।',
      signInRequired: 'अपनी यात्रा योजनाएं सहेजने और देखने के लिए साइन इन करें।',
      edit: 'संपादित करें',
      delete: 'हटाएं',
      open: 'खोलें',
      share: 'लिंक कॉपी',
      pdf: 'PDF',
    },
    chat: {
      title: 'TravelMate सहायक',
      subtitle: 'रूट, भोजन, परिवहन और INR बजट के बारे में पूछें',
      placeholder: 'अपनी यात्रा के बारे में पूछें...',
      send: 'भेजें',
      greeting: 'नमस्ते! मुझसे पर्यटन स्थलों, स्थानीय भोजन, परिवहन या INR बजट के बारे में कुछ भी पूछें।',
    },
  },
  kn: {
    nav: {
      home: 'ಮುಖಪುಟ',
      planner: 'ಪ್ರವಾಸ ಯೋಜನೆ',
      explorer: 'ಸ್ಥಳಗಳು',
      budget: 'ಬಜೆಟ್',
      saved: 'ಉಳಿಸಿದವು',
      signIn: 'ಸೈನ್ ಇನ್',
      profile: 'ಪ್ರೊಫೈಲ್',
    },
    hero: {
      heading: 'Explore the World with AI.',
      subtitle: 'ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ಎಐ ಆಧಾರಿತ ಪ್ರವಾಸ ಸಂಗಾತಿ.',
      searchPlaceholder: 'ನೀವು ಎಲ್ಲಿಗೆ ಹೋಗಲು ಬಯಸುತ್ತೀರಿ? (ಉದಾ: ಜೈಪುರ, ಗೋವಾ, ಕ್ಯೋಟೋ)',
      planButton: 'ಯೋಜನೆ ರೂಪಿಸಿ',
      voiceListen: 'ಧ್ವನಿ ಹುಡುಕಾಟ',
      voiceListening: 'ಆಲಿಸುತ್ತಿದೆ...',
      quickStart: 'ಜನಪ್ರಿಯ:',
    },
    home: {
      popularTitle: 'ಜನಪ್ರಿಯ ಪ್ರವಾಸಿ ಸ್ಥಳಗಳು',
      popularSub: 'ಸುಲಭ ಮಾರ್ಗ ಯೋಜನೆಗಾಗಿ ಆಯ್ಕೆಮಾಡಿದ ಭಾರತೀಯ ಮತ್ತು ಅಂತರರಾಷ್ಟ್ರೀಯ ಸ್ಥಳಗಳು.',
      trendingTitle: 'ಟ್ರೆಂಡಿಂಗ್ ಪ್ರವಾಸ ಮಾರ್ಗಗಳು',
      trendingSub: 'ಈಗ ಪ್ರಯಾಣಿಕರು ಹೆಚ್ಚು ಯೋಜಿಸುತ್ತಿರುವ ಸ್ಥಳಗಳು.',
      experiencesTitle: 'ವಿಶೇಷ ಪ್ರವಾಸ ಅನುಭವಗಳು',
      experiencesSub: 'ನಿಮ್ಮ ಆಸಕ್ತಿಯನ್ನು ಆಯ್ಕೆ ಮಾಡಿ, TravelMate AI ಸಂಪೂರ್ಣ ವೇಳಾಪಟ್ಟಿ ನೀಡುತ್ತದೆ.',
      whyTitle: 'TravelMate AI ಏಕೆ?',
      whySub: 'ನೈಜ ಹವಾಮಾನ, INR ಬಜೆಟ್ ಮತ್ತು ಇಂಟರಾಕ್ಟಿವ್ ನಕ್ಷೆಯೊಂದಿಗೆ ಸ್ಮಾರ್ಟ್ ಯೋಜನೆ.',
      exploreAll: 'ಎಲ್ಲಾ ಸ್ಥಳಗಳನ್ನು ನೋಡಿ',
      planThisTrip: 'ಯೋಜನೆ ಪ್ರಾರಂಭಿಸಿ',
    },
    planner: {
      title: 'ಎಐ ಟ್ರಾವೆಲ್ ಪ್ಲಾನರ್',
      subtitle: 'ದಿನಾಂಕಗಳು, ಪ್ರಯಾಣಿಕರು ಮತ್ತು INR ಬಜೆಟ್ ನೀಡಿ ದಿನವಾರು ಪ್ರವಾಸ ಯೋಜನೆ ಪಡೆಯಿರಿ.',
      destination: 'ಗಮ್ಯಸ್ಥಾನ',
      startingLocation: 'ಹೊರಡುವ ನಗರ',
      departureDate: 'ಹೊರಡುವ ದಿನಾಂಕ',
      returnDate: 'ಹಿಂತಿರುಗುವ ದಿನಾಂಕ',
      travellers: 'ಪ್ರಯಾಣಿಕರ ಸಂಖ್ಯೆ',
      budgetInr: 'ಒಟ್ಟು ಬಜೆಟ್ (INR)',
      travelStyle: 'ಪ್ರವಾಸ ಶೈಲಿ',
      interests: 'ಆಸಕ್ತಿಗಳು',
      transportPref: 'ಸಾರಿಗೆ ಆಯ್ಕೆ',
      accommodationPref: 'ವಸತಿ ಆಯ್ಕೆ',
      generateBtn: 'Generate My Trip with AI',
      generatingTitle: 'ನಿಮ್ಮ ಪ್ರವಾಸ ಯೋಜನೆ ಸಿದ್ಧವಾಗುತ್ತಿದೆ',
      generatingSub: 'ದಿನವಾರು ಸ್ಥಳಗಳು, INR ಅಂದಾಜು ವೆಚ್ಚ, ಸ್ಥಳೀಯ ಆಹಾರ ಮತ್ತು ನಕ್ಷೆ ಮಾರ್ಗಗಳನ್ನು ಜೋಡಿಸಲಾಗುತ್ತಿದೆ.',
      saveTrip: 'ಉಳಿಸಿ',
      savedLabel: 'ಉಳಿಸಲಾಗಿದೆ',
      downloadPdf: 'PDF ಡೌನ್‌ಲೋಡ್',
      shareTrip: 'ಲಿಂಕ್ ಹಂಚಿಕೊಳ್ಳಿ',
      viewBudget: 'ಬಜೆಟ್ ಚಾರ್ಟ್',
      morning: 'ಬೆಳಿಗ್ಗೆ',
      afternoon: 'ಮಧ್ಯಾಹ್ನ',
      evening: 'ಸಂಜೆ',
      localFood: 'ಸ್ಥಳೀಯ ಆಹಾರ ಸಲಹೆಗಳು',
      attractions: 'ಪ್ರಮುಖ ಆಕರ್ಷಣೆಗಳು',
      travelTips: 'ಪ್ರವಾಸ ಸಲಹೆಗಳು',
      packingList: 'ಪ್ಯಾಕಿಂಗ್ ಪಟ್ಟಿ',
      liveWeather: 'ನೈಜ ಹವಾಮಾನ',
      routeMap: 'ಮಾರ್ಗ ನಕ್ಷೆ',
    },
    explorer: {
      title: 'ಸ್ಥಳ ಅನ್ವೇಷಕ',
      subtitle: 'ನೈಜ ಹವಾಮಾನ ಮತ್ತು ಅಂದಾಜು ವೆಚ್ಚದೊಂದಿಗೆ ಭಾರತೀಯ ಮತ್ತು ವಿದೇಶಿ ನಗರಗಳನ್ನು ಹೋಲಿಸಿ.',
      all: 'ಎಲ್ಲಾ',
      india: 'ಭಾರತ',
      international: 'ಅಂತರರಾಷ್ಟ್ರೀಯ',
      searchPlaceholder: 'ನಗರ, ರಾಜ್ಯ ಅಥವಾ ದೇಶ ಹುಡುಕಿ...',
      bestTime: 'ಉತ್ತಮ ಸಮಯ',
      estBudget: 'ಅಂದಾಜು ಬಜೆಟ್',
    },
    budget: {
      title: 'ಬಜೆಟ್ ಪ್ಲಾನರ್',
      subtitle: 'ಬುಕಿಂಗ್ ಮೊದಲು ಪ್ರತಿ ವಿಭಾಗದಲ್ಲಿ ನಿಮ್ಮ INR ವೆಚ್ಚವನ್ನು ಪರಿಶೀಲಿಸಿ.',
      breakdownTitle: 'ಪ್ರವಾಸ ವೆಚ್ಚ ವಿಂಗಡಣೆ',
      calculatorTitle: 'ಪ್ರವಾಸ ವೆಚ್ಚ ಕ್ಯಾಲ್ಕುಲೇಟರ್',
      totalEstimated: 'ಒಟ್ಟು ಅಂದಾಜು ವೆಚ್ಚ',
      transportation: 'ಸಾರಿಗೆ',
      accommodation: 'ವಸತಿ',
      food: 'ಆಹಾರ',
      activities: 'ಚಟುವಟಿಕೆಗಳು',
      shopping: 'ಶಾಪಿಂಗ್',
      other: 'ಇತರೆ ವೆಚ್ಚ',
    },
    saved: {
      title: 'ಉಳಿಸಿದ ಪ್ರವಾಸಗಳು',
      subtitle: 'ನಿಮ್ಮ ಯೋಜನೆಗಳನ್ನು ವೀಕ್ಷಿಸಿ, ತಿದ್ದುಪಡಿ ಮಾಡಿ, ಹಂಚಿಕೊಳ್ಳಿ ಅಥವಾ PDF ಪಡೆಯಿರಿ.',
      emptyTitle: 'ಇನ್ನೂ ಯಾವುದೇ ಪ್ರವಾಸ ಉಳಿಸಿಲ್ಲ',
      emptySub: 'AI ಪ್ಲಾನರ್‌ನಲ್ಲಿ ಯೋಜನೆ ರಚಿಸಿ ಇಲ್ಲಿ ಉಳಿಸಿ.',
      signInRequired: 'ನಿಮ್ಮ ಪ್ರವಾಸ ಯೋಜನೆಗಳನ್ನು ಉಳಿಸಲು ದಯವಿಟ್ಟು ಸೈನ್ ಇನ್ ಮಾಡಿ.',
      edit: 'ತಿದ್ದುಪಡಿ',
      delete: 'ಅಳಿಸಿ',
      open: 'ತೆರೆಯಿರಿ',
      share: 'ಲಿಂಕ್ ನಕಲಿಸಿ',
      pdf: 'PDF',
    },
    chat: {
      title: 'TravelMate ಸಹಾಯಕ',
      subtitle: 'ಮಾರ್ಗಗಳು, ಆಹಾರ, ಸಾರಿಗೆ ಅಥವಾ INR ಬಜೆಟ್ ಬಗ್ಗೆ ಕೇಳಿ',
      placeholder: 'ನಿಮ್ಮ ಪ್ರವಾಸದ ಬಗ್ಗೆ ಏನಾದರೂ ಕೇಳಿ...',
      send: 'ಕಳುಹಿಸಿ',
      greeting: 'ನಮಸ್ಕಾರ! ಪ್ರವಾಸಿ ಸ್ಥಳಗಳು, ಸ್ಥಳೀಯ ಆಹಾರ, ಸಾರಿಗೆ ಅಥವಾ INR ಬಜೆಟ್ ಬಗ್ಗೆ ನನ್ನನ್ನು ಕೇಳಿ.',
    },
  },
};
