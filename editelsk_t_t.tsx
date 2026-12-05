import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Shield,
  BatteryCharging,
  Clock,
  CheckCircle2,
  Send,
  Coffee,
  AlertOctagon,
  Moon,
  Sun,
  Award,
  Sparkles,
  UserCheck,
  CalendarOff,
  Play,
  Pause,
  RotateCcw,
  Lock,
  Volume2,
  Plus,
  CalendarDays,
  Copy,
  Mail,
  Check,
  Undo2,
  SlidersHorizontal,
  Info,
  X,
  ArrowRight,
  HeartHandshake,
  FileText,
  UserCog,
  Compass,
  Building2
} from 'lucide-react';

const STORAGE_KEY = 'reditelsky_stit_v2_6_state';
const LEGACY_KEYS = [
  'reditelsky_stit_v2_5_state',
  'reditelsky_stit_v2_4_state',
  'reditelsky_stit_v2_3_state'
];
const MAX_VISIBLE_TRIAGE_CARDS = 3;

const URGENCY_WEIGHT = {
  Kritická: 3,
  Střední: 2,
  Nízká: 1
};

const EFFORT_SENTENCES = [
  {
    id: 'quick',
    sentence: 'Je to rychlovka do 5 minut, vyřídím to hned.',
    label: 'Rychlovka (5 min)',
    urgency: 'Nízká',
    timeEst: '5 min',
    recommendedDelegate: 'Zástupce ředitele',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200'
  },
  {
    id: 'delegate',
    sentence: 'Běžná operativa školy – měl by to převzít někdo z týmu.',
    label: 'Pro tým (delegovat)',
    urgency: 'Střední',
    timeEst: '15 min',
    recommendedDelegate: 'Zástupce ředitele',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200'
  },
  {
    id: 'deep',
    sentence: 'Vyžaduje to můj klid a soustředění, ale nehoří to dnes.',
    label: 'Hluboká práce',
    urgency: 'Střední',
    timeEst: '35 min',
    recommendedDelegate: 'Zástupce ředitele',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200'
  },
  {
    id: 'heavy',
    sentence: 'Náročné jednání nebo kritická věc, po které si musím odpočinout.',
    label: 'Náročná priorita',
    urgency: 'Kritická',
    timeEst: '40 min',
    recommendedDelegate: 'Zástupce ředitele',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-300'
  }
];

// Žádné fiktivní adresy – uživatel si doplní skutečné kontakty nebo využije schránku
const DEFAULT_ROLES = [
  { id: 'Zástupce ředitele', label: 'Zástupce ředitele', email: '' },
  { id: 'Ekonomka', label: 'Ekonomka', email: '' },
  { id: 'Hospodářka', label: 'Hospodářka', email: '' },
  { id: 'Školník', label: 'Školník', email: '' }
];

const INITIAL_TRIAGE_CARDS = [
  {
    id: 'card-1',
    title: 'Schválit a odeslat čtvrtletní výkaz P1-04',
    source: 'E-mail • MŠMT / Zřizovatel',
    urgency: 'Střední',
    timeEst: '15 min',
    description: 'Podklady z účtárny jsou připravené v systému. Stačí finální kontrola součtů a elektronický podpis.',
    recommendedDelegate: 'Ekonomka',
    templates: {
      'Zástupce ředitele': 'Ahoj, prosím o kontrolu podkladů k výkazu P1-04 před finálním odesláním. Díky!',
      'Ekonomka': 'Dobrý den, paní ekonomko, prosím o finální kontrolu čísel ve výkazu P1-04 a přípravu k podpisu. Děkuji.',
      'Hospodářka': 'Dobrý den, prosím o doplnění provozních údajů do výkazu P1-04. Děkuji.',
      'Školník': 'Dobrý den, prosím o součinnost s paní ekonomkou ohledně provozních dat. Děkuji.'
    }
  },
  {
    id: 'card-2',
    title: 'Zajistit suplování za nemocnou učitelku ve 3.B',
    source: 'SMS • Sborovna (06:48)',
    urgency: 'Kritická',
    timeEst: '10 min',
    description: 'Mgr. Nováková má horečku. Od 8:00 je potřeba pokrýt výuku ve 3.B a upravit rozvrh v Bakalářích.',
    recommendedDelegate: 'Zástupce ředitele',
    templates: {
      'Zástupce ředitele': 'Ahoj, Magda Nováková dnes nedorazí (horečka). Prosím o zajištění suplování ve 3.B od 8:00 a zápis do Bakalářů. Díky moc!',
      'Ekonomka': 'Dobrý den, jen pro info – Mgr. Nováková je dnes v pracovní neschopnosti.',
      'Hospodářka': 'Dobrý den, prosím o informování školní družiny ohledně změny rozvrhu ve 3.B. Děkuji.',
      'Školník': 'Dobrý den, prosím o odemčení učebny 3.B pro suplujícího kolegu. Děkuji.'
    }
  },
  {
    id: 'card-3',
    title: 'Objednat pravidelnou revizi plynové kotelny',
    source: 'Datová schránka • Revize',
    urgency: 'Nízká',
    timeEst: '10 min',
    description: 'Blíží se termín roční revize kotelny. Servisní firma čeká na potvrzení termínu v příštím týdnu.',
    recommendedDelegate: 'Školník',
    templates: {
      'Zástupce ředitele': 'Ahoj, prosím o pohlídání termínu revize kotelny se školníkem. Díky.',
      'Ekonomka': 'Dobrý den, počítejme prosím s fakturou za pravidelnou revizi kotelny v příštím týdnu.',
      'Hospodářka': 'Dobrý den, prosím o vystavení objednávky na roční revizi kotelny ve spolupráci se školníkem. Děkuji.',
      'Školník': 'Dobrý den, pane školníku, domluvte prosím se servisem konkrétní termín roční revize kotelny na příští týden. Děkuji.'
    }
  }
];

const INITIAL_HORIZON_EVENTS = [
  {
    id: 'hor-1',
    horizon: 'week',
    whenLabel: 'Středa 14:00',
    title: 'Pedagogická rada – hodnocení čtvrtletí',
    note: 'Podklady od třídních učitelů připravuje zástupce.',
    recommendedDelegate: 'Zástupce ředitele',
    promoted: false
  },
  {
    id: 'hor-2',
    horizon: 'week',
    whenLabel: 'Pátek 10:00',
    title: 'Kontrolní den se zřizovatelem (oprava střechy)',
    note: 'Stačí krátká účast na začátku, technický dozor převezme školník.',
    recommendedDelegate: 'Školník',
    promoted: false
  },
  {
    id: 'hor-3',
    horizon: 'long',
    whenLabel: 'Do 25. v měsíci',
    title: 'Uzávěrka podkladů k odměnám a přesčasům',
    note: 'Připomenout s předstihem ekonomce a zástupci.',
    recommendedDelegate: 'Ekonomka',
    promoted: false
  },
  {
    id: 'hor-4',
    horizon: 'long',
    whenLabel: 'Příští měsíc',
    title: 'Příprava dne otevřených dveří a zápisu do 1. tříd',
    note: 'Rozdělit organizaci mezi sborovnu a hospodářku.',
    recommendedDelegate: 'Zástupce ředitele',
    promoted: false
  }
];

const TUTORIAL_STEPS = [
  {
    title: '1. Ochranný štít místo dalšího úkolovníku',
    text: 'Cílem této aplikace není stihnout víc práce, ale ulevit tvé hlavě. Podle toho, jak ses vyspal, ti aplikace automaticky omezí počet vlastních priorit na 2 až 3 denně.'
  },
  {
    title: '2. Ranní rozdělovna: vždy jen jedna karta',
    text: 'Nikdy neuvidíš desítky úkolů najednou. Rozhoduješ vždy o jediné kartě: předáš ji týmu jedním kliknutím (s připraveným textem a tvým podpisem), necháš si ji na dnešek, nebo ji odložíš.'
  },
  {
    title: '3. Odpolední Pauza 22m a Záchranná brzda',
    text: 'Kdykoli na tebe padne únava, klikni nahoře na „Pauza 22m“ pro řízený odpočinek, nebo na „Brzda“ – ta okamžitě připraví předávací zprávu pro tým, abys mohl vypnout.'
  },
  {
    title: '4. Konec v 16:00 a víkendový trezor',
    text: 'Po 16:00 tě aplikace provede klidným uzavřením dne. O víkendu drží pracovní klid a dovolí ti jen odložit myšlenku do pondělního trezoru.'
  }
];

const PHASES = [
  { id: 'audit', time: '07:00', label: 'Kalibrace' },
  { id: 'triage', time: '07:15', label: 'Rozdělovna' },
  { id: 'sprint', time: '08:00', label: 'Fokus' },
  { id: 'dip', time: '13:15', label: 'Odpočinek' },
  { id: 'curfew', time: '16:00', label: 'Konec dne' },
  { id: 'overtime', time: '16:30+', label: 'Večer' },
  { id: 'weekend', time: 'Víkend', label: 'Trezor' }
];

const getTodayDateString = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const detectPhaseFromDeviceClock = () => {
  const now = new Date();
  const day = now.getDay();
  if (day === 0 || day === 6) return 'weekend';
  const totalMinutes = now.getHours() * 60 + now.getMinutes();
  if (totalMinutes < 7 * 60 + 15) return 'audit';
  if (totalMinutes < 8 * 60) return 'triage';
  if (totalMinutes < 13 * 60) return 'sprint';
  if (totalMinutes < 14 * 60 + 30) return 'dip';
  if (totalMinutes < 16 * 60) return 'sprint';
  if (totalMinutes < 16 * 60 + 30) return 'curfew';
  return 'overtime';
};

const sortByUrgency = (cards) =>
  [...cards].sort((a, b) => (URGENCY_WEIGHT[b.urgency] ?? 0) - (URGENCY_WEIGHT[a.urgency] ?? 0));

const deduplicateById = (items) => {
  const seen = new Set();
  return items.filter((item) => {
    if (!item || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
};

const buildVaultCards = (vaultItems) =>
  vaultItems.map((item, idx) => ({
    id: `vault-${item.id}-${idx}`,
    title: item.text,
    source: `Víkendový trezor (${item.time})`,
    urgency: 'Střední',
    timeEst: '10 min',
    description: 'Myšlenka uložená mimo pracovní dobu, aby nerušila tvůj odpočinek.',
    recommendedDelegate: 'Zástupce ředitele',
    templates: {
      'Zástupce ředitele': `Ahoj, posílám podnět z víkendového trezoru: "${item.text}". Prosím o zařazení do agendy. Díky!`,
      'Ekonomka': `Dobrý den, posílám podnět: "${item.text}". Děkuji.`,
      'Hospodářka': `Dobrý den, prosím o zaevidování: "${item.text}". Děkuji.`,
      'Školník': `Dobrý den, pane školníku, prosím o prověření: "${item.text}". Děkuji.`
    }
  }));

export default function App() {
  // --- INICIALIZACE STAVU Z LOCALSTORAGE ---
  const initRef = useRef(null);
  if (!initRef.current) {
    const initialToday = getTodayDateString();
    let parsed = null;
    try {
      const raw =
        localStorage.getItem(STORAGE_KEY) ||
        LEGACY_KEYS.map((k) => localStorage.getItem(k)).find(Boolean);
      if (raw) parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }

    const isNewDay = Boolean(parsed && parsed.lastActiveDate && parsed.lastActiveDate !== initialToday);
    const detectedNow = detectPhaseFromDeviceClock();

    let initialQueue = parsed?.triageQueue ?? INITIAL_TRIAGE_CARDS;
    let initialDeferred = parsed?.deferredTomorrow ?? [];
    let initialVault = parsed?.vaultItems ?? [];

    if (isNewDay && detectedNow !== 'weekend') {
      const incomingFromVault = buildVaultCards(initialVault);
      const allPool = sortByUrgency(
        deduplicateById([...initialQueue, ...incomingFromVault, ...initialDeferred])
      );
      initialQueue = allPool.slice(0, MAX_VISIBLE_TRIAGE_CARDS);
      initialDeferred = allPool.slice(MAX_VISIBLE_TRIAGE_CARDS);
      initialVault = [];
    } else {
      const capped = sortByUrgency(deduplicateById(initialQueue));
      if (capped.length > MAX_VISIBLE_TRIAGE_CARDS) {
        initialQueue = capped.slice(0, MAX_VISIBLE_TRIAGE_CARDS);
        initialDeferred = deduplicateById([...capped.slice(MAX_VISIBLE_TRIAGE_CARDS), ...initialDeferred]);
      } else {
        initialQueue = capped;
      }
    }

    // Úkoly předané brzdou zůstávají jako delegace, nikdy se neoživují jako vlastní priority
    const preservedMyTasks = parsed?.myTasks
      ? parsed.myTasks.filter((t) => !t.done && !t.handedOverByBrake)
      : [
          {
            id: 'init-1',
            title: 'Koncepce DVPP (další vzdělávání pedagogů) na 2. pololetí',
            source: 'Strategický plán',
            urgency: 'Střední',
            done: false,
            handedOverByBrake: false
          }
        ];

    const preservedDelegations = parsed?.delegatedTasks
      ? parsed.delegatedTasks
          .filter((d) => !d.confirmedByColleague)
          .map((d) => (isNewDay ? { ...d, carriedOver: true } : d))
      : [];

    const hasActiveRest = Boolean(parsed?.dipEndTime && parsed.dipEndTime > Date.now());
    const startPhase = hasActiveRest ? 'dip' : detectedNow;

    initRef.current = {
      activeDate: initialToday,
      useRealTime: true,
      currentPhase: startPhase,
      previousPhaseBeforeDip: parsed?.previousPhaseBeforeDip ?? 'sprint',
      sleepHours: isNewDay ? 6 : (parsed?.sleepHours ?? 6),
      energyLevel: isNewDay ? 3 : (parsed?.energyLevel ?? 3),
      triageQueue: initialQueue,
      deferredTomorrow: initialDeferred,
      myTasks: preservedMyTasks,
      delegatedTasks: preservedDelegations,
      quickDoneTasks: isNewDay ? [] : (parsed?.quickDoneTasks ?? []),
      dipActivity: hasActiveRest ? (parsed?.dipActivity ?? 'nap') : null,
      dipEndTime: hasActiveRest ? parsed.dipEndTime : null,
      dipFinished: false,
      brakeActivated: isNewDay ? false : (parsed?.brakeActivated ?? false),
      brakeSnapshot: isNewDay ? null : (parsed?.brakeSnapshot ?? null),
      lastBrakeReport: isNewDay ? '' : (parsed?.lastBrakeReport ?? ''),
      vaultItems: initialVault,
      points: parsed?.points ?? 0,
      timelyCloseStreak: parsed?.timelyCloseStreak ?? 0,
      totalRestMinutes: parsed?.totalRestMinutes ?? 0,
      totalConfirmedDelegations: parsed?.totalConfirmedDelegations ?? 0,
      dayClosedToday: isNewDay ? false : (parsed?.dayClosedToday ?? false),
      lastClosedDate: parsed?.lastClosedDate ?? null,
      roles: parsed?.roles ?? DEFAULT_ROLES,
      horizonEvents: parsed?.horizonEvents ?? INITIAL_HORIZON_EVENTS,
      directorName: parsed?.directorName ?? '',
      schoolName: parsed?.schoolName ?? '',
      tutorialCompleted: parsed?.tutorialCompleted ?? false
    };
  }

  const init = initRef.current;

  // --- STAVY APLIKACE ---
  const [activeDate, setActiveDate] = useState(init.activeDate);
  const [useRealTime, setUseRealTime] = useState(init.useRealTime);
  const [currentPhase, setCurrentPhase] = useState(init.currentPhase);
  const [previousPhaseBeforeDip, setPreviousPhaseBeforeDip] = useState(init.previousPhaseBeforeDip);
  const [showSimulatorBar, setShowSimulatorBar] = useState(false);
  const [weekendUnlockedOverride, setWeekendUnlockedOverride] = useState(false);

  const [sleepHours, setSleepHours] = useState(init.sleepHours);
  const [energyLevel, setEnergyLevel] = useState(init.energyLevel);

  const isOnTheEdgeMode = sleepHours <= 4 || energyLevel === 1;
  const isProtectiveMode = sleepHours <= 5 || energyLevel <= 2;
  const maxDailyTasks = isProtectiveMode ? 2 : 3;

  const [triageQueue, setTriageQueue] = useState(init.triageQueue);
  const [deferredTomorrow, setDeferredTomorrow] = useState(init.deferredTomorrow);
  const [myTasks, setMyTasks] = useState(init.myTasks);
  const [delegatedTasks, setDelegatedTasks] = useState(init.delegatedTasks);
  const [quickDoneTasks, setQuickDoneTasks] = useState(init.quickDoneTasks);
  const [roles, setRoles] = useState(init.roles);

  const [delegatingItem, setDelegatingItem] = useState(null);
  const [selectedDelegateRole, setSelectedDelegateRole] = useState('Zástupce ředitele');
  const [delegateMessage, setDelegateMessage] = useState('');
  const [pendingManualConfirm, setPendingManualConfirm] = useState(false);
  const [pendingMailConfirmAddr, setPendingMailConfirmAddr] = useState('');

  const [sprintEndTime, setSprintEndTime] = useState(null);
  const [sprintPausedRemaining, setSprintPausedRemaining] = useState(45 * 60);

  const [dipActivity, setDipActivity] = useState(init.dipActivity);
  const [dipEndTime, setDipEndTime] = useState(init.dipEndTime);
  const [dipFinished, setDipFinished] = useState(init.dipFinished);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const [brakeModalOpen, setBrakeModalOpen] = useState(false);
  const [brakeActivated, setBrakeActivated] = useState(init.brakeActivated);
  const [brakeSnapshot, setBrakeSnapshot] = useState(init.brakeSnapshot);
  const [lastBrakeReport, setLastBrakeReport] = useState(init.lastBrakeReport);
  const [handoverReport, setHandoverReport] = useState('');

  const [vaultNote, setVaultNote] = useState('');
  const [vaultItems, setVaultItems] = useState(init.vaultItems);

  const [points, setPoints] = useState(init.points);
  const [timelyCloseStreak, setTimelyCloseStreak] = useState(init.timelyCloseStreak);
  const [totalRestMinutes, setTotalRestMinutes] = useState(init.totalRestMinutes);
  const [totalConfirmedDelegations, setTotalConfirmedDelegations] = useState(init.totalConfirmedDelegations);
  const [dayClosedToday, setDayClosedToday] = useState(init.dayClosedToday);
  const [lastClosedDate, setLastClosedDate] = useState(init.lastClosedDate);

  const [toastMessage, setToastMessage] = useState(null);
  const [showDashboardModal, setShowDashboardModal] = useState(false);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const [showContactsModal, setShowContactsModal] = useState(false);
  const [confirmResetArmed, setConfirmResetArmed] = useState(false);

  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskEffortId, setNewTaskEffortId] = useState('delegate');
  const [newTaskTarget, setNewTaskTarget] = useState('triage');
  const [newTaskWhenLabel, setNewTaskWhenLabel] = useState('');

  const [showHorizonModal, setShowHorizonModal] = useState(false);
  const [horizonTab, setHorizonTab] = useState('week');
  const [horizonEvents, setHorizonEvents] = useState(init.horizonEvents);

  const [directorName, setDirectorName] = useState(init.directorName);
  const [schoolName, setSchoolName] = useState(init.schoolName);
  const [showProfileModal, setShowProfileModal] = useState(false);

  const [showTutorialModal, setShowTutorialModal] = useState(!init.tutorialCompleted);
  const [tutorialStep, setTutorialStep] = useState(0);

  const audioCtxRef = useRef(null);
  const actionLockRef = useRef(false);

  const showToast = useCallback((text, type = 'info') => {
    setToastMessage({ text, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 4200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  // --- ŽIVÝ PŮLNOČNÍ ROLLOVER (PŘI OTEVŘENÉ ZÁLOŽCE I NÁVRATU DO APLIKACE) ---
  const rolloverIfNeeded = useCallback(() => {
    const currentToday = getTodayDateString();
    if (currentToday === activeDate) return;

    const detected = detectPhaseFromDeviceClock();
    setActiveDate(currentToday);
    setSleepHours(6);
    setEnergyLevel(3);
    setDayClosedToday(false);
    setBrakeActivated(false);
    setBrakeSnapshot(null);
    setLastBrakeReport('');
    setQuickDoneTasks([]);
    setWeekendUnlockedOverride(false);

    // Úkoly předané brzdou se nikdy nevracejí zpět do osobních priorit
    setMyTasks((prev) => prev.filter((t) => !t.done && !t.handedOverByBrake));
    setDelegatedTasks((prev) =>
      prev.filter((d) => !d.confirmedByColleague).map((d) => ({ ...d, carriedOver: true }))
    );

    if (detected !== 'weekend') {
      const fromVault = buildVaultCards(vaultItems);
      const merged = sortByUrgency(deduplicateById([...triageQueue, ...fromVault, ...deferredTomorrow]));
      setTriageQueue(merged.slice(0, MAX_VISIBLE_TRIAGE_CARDS));
      setDeferredTomorrow(merged.slice(MAX_VISIBLE_TRIAGE_CARDS));
      if (vaultItems.length > 0) setVaultItems([]);
    }

    if (useRealTime && !(dipEndTime && dipEndTime > Date.now())) {
      setCurrentPhase(detected);
    }
    showToast('Nový den: agenda byla bezpečně přenesena a kapacita obnovena.', 'info');
  }, [activeDate, vaultItems, triageQueue, deferredTomorrow, useRealTime, dipEndTime, showToast]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible') rolloverIfNeeded();
    };
    document.addEventListener('visibilitychange', onVisibility);
    const interval = setInterval(rolloverIfNeeded, 30000);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(interval);
    };
  }, [rolloverIfNeeded]);

  // Zavírání otevřených modálů klávesou Escape
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (showTutorialModal) {
        setShowTutorialModal(false);
      } else if (showProfileModal) {
        setShowProfileModal(false);
      } else if (showContactsModal) {
        setShowContactsModal(false);
      } else if (delegatingItem) {
        setDelegatingItem(null);
        setPendingManualConfirm(false);
        setPendingMailConfirmAddr('');
      } else if (brakeModalOpen) {
        setBrakeModalOpen(false);
      } else if (showAddTaskModal) {
        setShowAddTaskModal(false);
      } else if (showHorizonModal) {
        setShowHorizonModal(false);
      } else if (showHistoryDrawer) {
        setShowHistoryDrawer(false);
      } else if (showDashboardModal) {
        setShowDashboardModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    showTutorialModal,
    showProfileModal,
    showContactsModal,
    delegatingItem,
    brakeModalOpen,
    showAddTaskModal,
    showHorizonModal,
    showHistoryDrawer,
    showDashboardModal
  ]);

  // Ukládání stavu do localStorage (zapisuje activeDate až po případném rolloveru)
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          lastActiveDate: activeDate,
          useRealTime,
          currentPhase,
          previousPhaseBeforeDip,
          sleepHours,
          energyLevel,
          triageQueue,
          deferredTomorrow,
          myTasks,
          delegatedTasks,
          quickDoneTasks,
          dipActivity,
          dipEndTime,
          dipFinished,
          brakeActivated,
          brakeSnapshot,
          lastBrakeReport,
          vaultItems,
          points,
          timelyCloseStreak,
          totalRestMinutes,
          totalConfirmedDelegations,
          dayClosedToday,
          lastClosedDate,
          roles,
          horizonEvents,
          directorName,
          schoolName,
          tutorialCompleted: true
        })
      );
    } catch {
      // Ignorovat při omezení úložiště
    }
  }, [
    activeDate,
    useRealTime,
    currentPhase,
    previousPhaseBeforeDip,
    sleepHours,
    energyLevel,
    triageQueue,
    deferredTomorrow,
    myTasks,
    delegatedTasks,
    quickDoneTasks,
    dipActivity,
    dipEndTime,
    dipFinished,
    brakeActivated,
    brakeSnapshot,
    lastBrakeReport,
    vaultItems,
    points,
    timelyCloseStreak,
    totalRestMinutes,
    totalConfirmedDelegations,
    dayClosedToday,
    lastClosedDate,
    roles,
    horizonEvents,
    directorName,
    schoolName
  ]);

  // Průběžná synchronizace reálného času zařízení (nepřeruší běžící pauzu)
  useEffect(() => {
    if (!useRealTime) return;
    const syncClock = () => {
      if (dipEndTime && dipEndTime > Date.now()) return;
      const detected = detectPhaseFromDeviceClock();
      setCurrentPhase((prev) => (prev === detected ? prev : detected));
    };
    const interval = setInterval(syncClock, 20000);
    return () => clearInterval(interval);
  }, [useRealTime, dipEndTime]);

  // Automatická ochrana kapacity při snížení spánku nebo energie
  useEffect(() => {
    const activeOnes = myTasks.filter((t) => !t.done && !t.handedOverByBrake);
    if (activeOnes.length > maxDailyTasks) {
      const keepIds = new Set(activeOnes.slice(0, maxDailyTasks).map((t) => t.id));
      const overflow = activeOnes.filter((t) => !keepIds.has(t.id));
      setMyTasks((prev) => prev.filter((t) => t.done || t.handedOverByBrake || keepIds.has(t.id)));
      setDeferredTomorrow((prev) =>
        deduplicateById([
          ...overflow.map((o) => ({
            id: o.id,
            title: o.title,
            source: 'Ochranný limit kapacity',
            urgency: o.urgency || 'Střední',
            timeEst: '20 min',
            description: 'Automaticky uvolněno z dnešních priorit kvůli nízké energii.',
            recommendedDelegate: 'Zástupce ředitele',
            templates: {
              'Zástupce ředitele': `Ahoj, prosím o převzetí úkolu "${o.title}". Dnes držím ochranný režim. Díky!`,
              'Ekonomka': `Dobrý den, prosím o součinnost k úkolu "${o.title}". Děkuji.`,
              'Hospodářka': `Dobrý den, prosím o zajištění úkolu "${o.title}". Děkuji.`,
              'Školník': `Dobrý den, prosím o prověření úkolu "${o.title}". Děkuji.`
            }
          })),
          ...prev
        ])
      );
      showToast(
        `Ochranný režim snížil limit na ${maxDailyTasks} vlastní priority. Přebytek byl bezpečně odložen.`,
        'info'
      );
    }
  }, [maxDailyTasks, myTasks, showToast]);

  // Audio pro jemné probuzení
  const initAudioContext = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  };

  const playGentleWakeChime = useCallback(() => {
    const ctx = initAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.25);
        gain.gain.setValueAtTime(0.001, now + idx * 0.25);
        gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.25 + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.25 + 1.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.25);
        osc.stop(now + idx * 0.25 + 1.25);
      });
    } catch {
      // Ignorovat při blokování zvuku
    }
  }, []);

  // Společný 1s tik pro přesné timestamp časovače (sprint i odpočinek)
  useEffect(() => {
    if (!sprintEndTime && !dipEndTime) return;
    const interval = setInterval(() => {
      const now = Date.now();
      setNowTick(now);

      if (sprintEndTime && now >= sprintEndTime) {
        setSprintEndTime(null);
        setSprintPausedRemaining(45 * 60);
        playGentleWakeChime();
        showToast('45minutový blok skončil. Dej si 5 minut pauzu a protáhni se.', 'info');
      }

      if (dipEndTime && now >= dipEndTime) {
        const addedMins = dipActivity === 'nap' ? 22 : 15;
        setDipEndTime(null);
        setDipFinished(true);
        setTotalRestMinutes((m) => m + addedMins);
        playGentleWakeChime();
        try {
          if (navigator.vibrate) navigator.vibrate([250, 120, 250, 120, 400]);
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            new Notification('Ředitelský Štít – Čas vstávat', {
              body: `Tvůj ${addedMins}minutový odpočinek skončil. Vítej zpět s čistou hlavou.`
            });
          }
        } catch {
          // Ignorovat na platformách vyžadujících SW
        }
        showToast(`Odpočinek dokončen (+${addedMins} min regenerace). Vítej zpět!`, 'success');
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [sprintEndTime, dipEndTime, dipActivity, playGentleWakeChime, showToast]);

  const pauseSprintTimer = () => {
    if (!sprintEndTime) return;
    const rem = Math.max(1, Math.ceil((sprintEndTime - Date.now()) / 1000));
    setSprintPausedRemaining(rem);
    setSprintEndTime(null);
  };

  const toggleSprintTimer = () => {
    initAudioContext();
    if (sprintEndTime) {
      pauseSprintTimer();
    } else {
      const now = Date.now();
      setNowTick(now);
      setSprintEndTime(now + sprintPausedRemaining * 1000);
    }
  };

  const handlePhaseSwitch = (targetPhase) => {
    initAudioContext();
    pauseSprintTimer();
    setUseRealTime(false);
    setCurrentPhase(targetPhase);
  };

  const enableDeviceRealTime = () => {
    setUseRealTime(true);
    setWeekendUnlockedOverride(false);
    const detected = detectPhaseFromDeviceClock();
    setCurrentPhase(detected);
    showToast('Zapnuto automatické řízení podle skutečných hodin zařízení.', 'info');
  };

  const confirmCloseDayRitual = () => {
    if (dayClosedToday || lastClosedDate === activeDate) {
      showToast('Dnešní den už máš bezpečně uzavřený.', 'info');
      return;
    }
    setDayClosedToday(true);
    setLastClosedDate(activeDate);
    setTimelyCloseStreak((s) => s + 1);
    setPoints((p) => p + 50);
    pauseSprintTimer();
    showToast('Dnešek je uzavřený (+50 bodů za zdravé hranice). Užij si volný večer!', 'success');
  };

  const launchInstantPowerNap = () => {
    initAudioContext();
    pauseSprintTimer();

    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }

    if (dipEndTime && dipEndTime > Date.now() && dipActivity === 'nap') {
      setCurrentPhase('dip');
      showToast('22minutový odpolední odpočinek už běží.', 'info');
      return;
    }

    if (currentPhase !== 'dip') {
      setPreviousPhaseBeforeDip(currentPhase);
    }
    setCurrentPhase('dip');
    setDipActivity('nap');
    setDipFinished(false);
    const now = Date.now();
    setNowTick(now);
    setDipEndTime(now + 22 * 60 * 1000);
    showToast('22minutový odpočinek spuštěn. Zavři oči a vypni hlavu.', 'success');
  };

  const startRestActivity = (type, minutes) => {
    initAudioContext();
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
    setDipActivity(type);
    setDipFinished(false);
    const now = Date.now();
    setNowTick(now);
    setDipEndTime(now + minutes * 60 * 1000);
  };

  const cancelOrFinishRest = () => {
    setDipEndTime(null);
    setDipActivity(null);
    setDipFinished(false);
    const fallback = useRealTime ? detectPhaseFromDeviceClock() : previousPhaseBeforeDip || 'sprint';
    setCurrentPhase(fallback === 'dip' ? 'sprint' : fallback);
  };

  const pullOneFromReserve = () => {
    if (deferredTomorrow.length === 0) return;
    if (triageQueue.length >= MAX_VISIBLE_TRIAGE_CARDS) {
      showToast('Nejdřív odbav aktuální kartu v rozdělovně, ať se ti nehromadí.', 'info');
      return;
    }
    const [nextCard, ...rest] = deferredTomorrow;
    setDeferredTomorrow(rest);
    setTriageQueue((prev) => sortByUrgency(deduplicateById([...prev, nextCard])));
    showToast('Do rozdělovny byla doplněna 1 další karta ze zásobníku.', 'info');
  };

  // --- DELEGOVÁNÍ ---
  const buildSignature = useCallback(() => {
    const parts = [directorName.trim(), schoolName.trim()].filter(Boolean);
    return parts.length > 0 ? `\n\nS pozdravem\n${parts.join(', ')}` : '';
  }, [directorName, schoolName]);

  const openDelegateModal = (item, origin = 'triage') => {
    initAudioContext();
    const defaultRole = item.recommendedDelegate || 'Zástupce ředitele';
    setDelegatingItem({ item, origin });
    setSelectedDelegateRole(defaultRole);
    setPendingManualConfirm(false);
    setPendingMailConfirmAddr('');
    const baseText =
      item.templates?.[defaultRole] ||
      `Dobrý den, prosím o vyřízení následující záležitosti: ${item.title}. Děkuji.`;
    setDelegateMessage(`${baseText}${buildSignature()}`);
  };

  const handleSelectDelegateRole = (roleId) => {
    setSelectedDelegateRole(roleId);
    setPendingManualConfirm(false);
    setPendingMailConfirmAddr('');
    if (delegatingItem?.item) {
      const tpl = delegatingItem.item.templates?.[roleId];
      const baseText =
        tpl || `Dobrý den (${roleId}), prosím o vyřízení: ${delegatingItem.item.title}. Děkuji.`;
      setDelegateMessage(`${baseText}${buildSignature()}`);
    }
  };

  const finalizeDelegationRecord = (channelLabel) => {
    if (!delegatingItem || actionLockRef.current) return;
    actionLockRef.current = true;
    const { item, origin } = delegatingItem;

    const alreadyDelegated = delegatedTasks.some((d) => d.id === item.id);
    if (!alreadyDelegated) {
      setDelegatedTasks((prev) => [
        ...prev,
        {
          ...item,
          delegatedTo: selectedDelegateRole,
          message: delegateMessage,
          status: channelLabel,
          confirmedByColleague: false,
          delegatedAt: new Date().toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      // Odměna za zdravé hranice (delegování operativy týmu)
      setPoints((p) => p + 30);
    }

    if (origin === 'triage') {
      setTriageQueue((prev) => prev.filter((c) => c.id !== item.id));
    } else if (origin === 'myTasks') {
      setMyTasks((prev) => prev.filter((t) => t.id !== item.id));
    }

    setDelegatingItem(null);
    setPendingManualConfirm(false);
    setPendingMailConfirmAddr('');
    showToast(`Předáno (${selectedDelegateRole}, +30 bodů za ochranu kapacity).`, 'success');
    setTimeout(() => {
      actionLockRef.current = false;
    }, 300);
  };

  const returnDelegationToTriage = (taskId) => {
    const target = delegatedTasks.find((d) => d.id === taskId);
    if (!target) return;

    setDelegatedTasks((prev) => prev.filter((d) => d.id !== taskId));
    if (target.confirmedByColleague) {
      setTotalConfirmedDelegations((c) => Math.max(0, c - 1));
    }

    const restoredCard = {
      id: target.id,
      title: target.title,
      source: target.source || 'Vráceno z delegací',
      urgency: target.urgency || 'Střední',
      timeEst: target.timeEst || '15 min',
      description: target.description || 'Položka byla vrácena zpět do rozdělovny.',
      recommendedDelegate: target.delegatedTo || 'Zástupce ředitele',
      templates: target.templates || {
        'Zástupce ředitele': `Ahoj, prosím o převzetí: ${target.title}. Díky!`,
        'Ekonomka': `Dobrý den, prosím o vyřízení: ${target.title}. Děkuji.`,
        'Hospodářka': `Dobrý den, prosím o zajištění: ${target.title}. Děkuji.`,
        'Školník': `Dobrý den, prosím o prověření: ${target.title}. Děkuji.`
      }
    };

    if (triageQueue.length >= MAX_VISIBLE_TRIAGE_CARDS) {
      setDeferredTomorrow((prev) => deduplicateById([restoredCard, ...prev]));
      showToast('Vráceno do zásobníku rozdělovny (aktuálně držíme limit 3 karet).', 'info');
    } else {
      setTriageQueue((prev) => sortByUrgency(deduplicateById([restoredCard, ...prev])));
      showToast('Úkol vrácen zpět do rozdělovny.', 'info');
    }
  };

  const copyReminderForDelegation = async (d) => {
    const reminderText = `Dobrý den (${d.delegatedTo}), jen krátce připomínám dřívější zadání: "${d.title}". Prosím o krátké potvrzení, že se na tom pracuje. Děkuji.`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(reminderText);
        showToast('Text urgence zkopírován do schránky.', 'success');
      } else {
        showToast('Schránka není dostupná – zkopíruj zadání ručně.', 'warning');
      }
    } catch {
      showToast('Schránka není dostupná – zkopíruj zadání ručně.', 'warning');
    }
  };

  const confirmColleagueAccepted = (taskId) => {
    if (actionLockRef.current) return;
    const target = delegatedTasks.find((d) => d.id === taskId);
    if (!target || target.confirmedByColleague) return;

    actionLockRef.current = true;
    setDelegatedTasks((prev) =>
      prev.map((d) => (d.id === taskId ? { ...d, confirmedByColleague: true, status: 'Potvrzeno kolegou' } : d))
    );
    setTotalConfirmedDelegations((c) => c + 1);
    showToast('Převzetí potvrzeno. Tento úkol má tým pevně v rukou.', 'success');
    setTimeout(() => {
      actionLockRef.current = false;
    }, 300);
  };

  const handleDelegateAction = async (mode) => {
    if (!delegatingItem) return;
    const roleObj = roles.find((r) => r.id === selectedDelegateRole);

    if (mode === 'mailto') {
      const emailAddr = roleObj?.email?.trim() || '';
      if (!emailAddr) {
        showToast('U této role ještě nemáš uložený e-mail. Doplň ho v Kontaktech týmu nebo zkopíruj text.', 'warning');
        setPendingManualConfirm(true);
        return;
      }
      const subject = encodeURIComponent(`[Ředitelna] ${delegatingItem.item.title}`);
      const body = encodeURIComponent(delegateMessage);
      window.location.href = `mailto:${emailAddr}?subject=${subject}&body=${body}`;
      // Nezapíše se jako předané dřív, než uživatel potvrdí, že e-mail skutečně odeslal
      setPendingMailConfirmAddr(emailAddr);
      return;
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(delegateMessage);
        finalizeDelegationRecord('Zkopírováno do schránky');
      } else {
        setPendingManualConfirm(true);
        showToast('Automatické kopírování není povoleno – zkopíruj text ručně a potvrď.', 'warning');
      }
    } catch {
      setPendingManualConfirm(true);
      showToast('Schránka nebyla dostupná – zkopíruj text ručně (Ctrl+C) a potvrď.', 'warning');
    }
  };

  const handleQuickDone = (item) => {
    if (item.urgency === 'Kritická') {
      showToast('Kritickou záležitost doporučujeme delegovat týmu, ať máš jistotu vyřízení.', 'warning');
      openDelegateModal(item, 'triage');
      return;
    }
    setTriageQueue((prev) => prev.filter((c) => c.id !== item.id));
    setQuickDoneTasks((prev) => [
      ...prev,
      { ...item, doneAt: new Date().toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' }) }
    ]);
    showToast('Vyřízeno na místě. Jedna položka z krku!', 'success');
  };

  const activeMyTasks = myTasks.filter((t) => !t.done && !t.handedOverByBrake);

  const handleKeepForToday = (item) => {
    if (activeMyTasks.length >= maxDailyTasks) {
      showToast(
        `Denní ochranný limit (${maxDailyTasks} priority) je plný. Deleguj tuto kartu týmu nebo ji odlož.`,
        'warning'
      );
      return;
    }
    setTriageQueue((prev) => prev.filter((c) => c.id !== item.id));
    setMyTasks((prev) =>
      deduplicateById([
        ...prev,
        {
          id: item.id,
          title: item.title,
          source: item.source,
          urgency: item.urgency,
          done: false,
          handedOverByBrake: false
        }
      ])
    );
    showToast(`Zařazeno do tvých priorit (${activeMyTasks.length + 1}/${maxDailyTasks}).`, 'info');
  };

  const handleDeferTomorrow = (item) => {
    if (item.urgency === 'Kritická') {
      showToast('Kritická položka vyžaduje zajištění dnes – předej ji prosím týmu.', 'warning');
      openDelegateModal(item, 'triage');
      return;
    }
    setTriageQueue((prev) => prev.filter((c) => c.id !== item.id));
    setDeferredTomorrow((prev) => deduplicateById([...prev, item]));
    showToast('Bezpečně uloženo do zásobníku na zítřejší ráno.', 'info');
  };

  const completeMyTask = (taskId) => {
    if (actionLockRef.current) return;
    const target = myTasks.find((t) => t.id === taskId);
    if (!target || target.done) return;

    actionLockRef.current = true;
    setMyTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, done: true } : t)));
    showToast('Priorita splněna! Pokračuj klidným tempem.', 'success');
    setTimeout(() => {
      actionLockRef.current = false;
    }, 300);
  };

  // --- ZÁCHRANNÁ BRZDA ---
  const openEmergencyBrake = () => {
    initAudioContext();
    const lines = [
      'Ahoj, dnes potřebuji včas vypnout a předávám zbývající operativu týmu:',
      ...activeMyTasks.map((t) => `• [Osobní priorita] ${t.title}`),
      ...triageQueue.map((c) => `• [${c.urgency}] ${c.title} (doporučeno: ${c.recommendedDelegate})`)
    ];
    if (activeMyTasks.length === 0 && triageQueue.length === 0) {
      lines.push('• Všechny dnešní hlavní body jsou už rozdělené – přecházím do klidového režimu.');
    }
    lines.push(`\nDěkuji za převzetí, zítra v 07:00 jsem opět k dispozici.${buildSignature()}`);
    setHandoverReport(lines.join('\n'));
    setBrakeModalOpen(true);
  };

  const confirmEmergencyBrake = async () => {
    if (brakeActivated) {
      setBrakeModalOpen(false);
      showToast('Záchranná brzda už je aktivní.', 'info');
      return;
    }

    let copiedOk = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(handoverReport);
        copiedOk = true;
      }
    } catch {
      copiedOk = false;
    }

    const handedIds = activeMyTasks.map((t) => t.id);
    const snapshot = {
      handedTaskIds: handedIds,
      triageQueue: [...triageQueue]
    };

    const nowTime = new Date().toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });
    const newlyHanded = [
      ...activeMyTasks.map((t) => ({
        id: t.id,
        title: t.title,
        urgency: t.urgency || 'Střední',
        delegatedTo: 'Zástupce ředitele',
        status: 'Předáno brzdou',
        confirmedByColleague: false,
        delegatedAt: nowTime
      })),
      ...triageQueue.map((c) => ({
        id: c.id,
        title: c.title,
        urgency: c.urgency || 'Střední',
        delegatedTo: c.recommendedDelegate || 'Zástupce ředitele',
        status: 'Předáno brzdou',
        confirmedByColleague: false,
        delegatedAt: nowTime
      }))
    ];

    setLastBrakeReport(handoverReport);
    setBrakeSnapshot(snapshot);
    setMyTasks((prev) => prev.map((t) => (handedIds.includes(t.id) ? { ...t, handedOverByBrake: true } : t)));
    setDelegatedTasks((prev) => deduplicateById([...prev, ...newlyHanded]));
    setTriageQueue([]);
    pauseSprintTimer();
    setBrakeActivated(true);
    setBrakeModalOpen(false);
    showToast(
      copiedOk
        ? 'Zpráva zkopírována a agenda bezpečně předána. Teď odpočívej.'
        : 'Agenda předána (text zprávy najdeš uložený v banneru brzdy). Teď odpočívej.',
      'success'
    );
  };

  const restoreHandedOverTasks = () => {
    if (brakeSnapshot) {
      const handedSet = new Set(brakeSnapshot.handedTaskIds || []);
      const restoredQueueIds = new Set((brakeSnapshot.triageQueue || []).map((c) => c.id));
      setMyTasks((prev) => prev.map((t) => (handedSet.has(t.id) ? { ...t, handedOverByBrake: false } : t)));

      setTriageQueue((prev) => {
        const merged = sortByUrgency(deduplicateById([...(brakeSnapshot.triageQueue || []), ...prev]));
        const visible = merged.slice(0, MAX_VISIBLE_TRIAGE_CARDS);
        const overflow = merged.slice(MAX_VISIBLE_TRIAGE_CARDS);
        if (overflow.length > 0) {
          setDeferredTomorrow((dPrev) => deduplicateById([...overflow, ...dPrev]));
        }
        return visible;
      });

      setDelegatedTasks((prev) =>
        prev.filter(
          (d) =>
            !(
              d.status === 'Předáno brzdou' &&
              (handedSet.has(d.id) || restoredQueueIds.has(d.id))
            )
        )
      );
      setBrakeSnapshot(null);
    } else {
      const handedIds = new Set(myTasks.filter((t) => t.handedOverByBrake).map((t) => t.id));
      setMyTasks((prev) => prev.map((t) => (t.handedOverByBrake ? { ...t, handedOverByBrake: false } : t)));
      setDelegatedTasks((prev) =>
        prev.filter((d) => !(d.status === 'Předáno brzdou' && handedIds.has(d.id)))
      );
    }
    setBrakeActivated(false);
    setLastBrakeReport('');
    showToast('Osobní priority i fronta rozdělovny byly bez duplicit obnoveny.', 'info');
  };

  // --- PŘIDÁNÍ ÚKOLU POMOCÍ JEDNÉ VĚTY ---
  const openSmartAddModal = () => {
    const isAfterHours = currentPhase === 'curfew' || currentPhase === 'overtime' || currentPhase === 'weekend';
    setNewTaskTarget(isAfterHours ? 'tomorrow' : 'triage');
    setShowAddTaskModal(true);
  };

  const handleCreateSmartTask = (e) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;

    const effort = EFFORT_SENTENCES.find((s) => s.id === newTaskEffortId) || EFFORT_SENTENCES[1];
    const newId = `custom-${Date.now()}`;

    if (newTaskTarget === 'week' || newTaskTarget === 'long') {
      setHorizonEvents((prev) => [
        {
          id: newId,
          horizon: newTaskTarget,
          whenLabel: newTaskWhenLabel.trim() || (newTaskTarget === 'week' ? 'Tento týden' : 'Delší horizont'),
          title: trimmed,
          note: effort.sentence,
          recommendedDelegate: effort.recommendedDelegate,
          promoted: false
        },
        ...prev
      ]);
      setNewTaskTitle('');
      setNewTaskWhenLabel('');
      setShowAddTaskModal(false);
      showToast('Akce uložena do klidného výhledu. Nebude tě dnes rušit.', 'success');
      return;
    }

    const newCard = {
      id: newId,
      title: trimmed,
      source: 'Rychlý zápis • Ředitel',
      urgency: effort.urgency,
      timeEst: effort.timeEst,
      description: `Náročnost: ${effort.sentence}`,
      recommendedDelegate: effort.recommendedDelegate,
      templates: {
        'Zástupce ředitele': `Ahoj, prosím o zajištění: "${trimmed}". Díky moc!`,
        'Ekonomka': `Dobrý den, prosím o prověření: "${trimmed}". Děkuji.`,
        'Hospodářka': `Dobrý den, prosím o zařazení a vyřízení: "${trimmed}". Děkuji.`,
        'Školník': `Dobrý den, pane školníku, prosím o kontrolu: "${trimmed}". Děkuji.`
      }
    };

    if (newTaskTarget === 'tomorrow' || triageQueue.length >= MAX_VISIBLE_TRIAGE_CARDS) {
      setDeferredTomorrow((prev) => deduplicateById([newCard, ...prev]));
      showToast(
        triageQueue.length >= MAX_VISIBLE_TRIAGE_CARDS
          ? 'Rozdělovna má plný strop 3 karet – úkol čeká v klidném zásobníku.'
          : 'Úkol bezpečně uložen na zítřejší ráno.',
        'info'
      );
    } else {
      setTriageQueue((prev) => sortByUrgency(deduplicateById([newCard, ...prev])));
      showToast('Úkol zařazen do rozdělovny a seřazen podle náročnosti.', 'success');
    }

    setNewTaskTitle('');
    setNewTaskWhenLabel('');
    setShowAddTaskModal(false);
  };

  const promoteHorizonEventToTriage = (ev) => {
    const newCard = {
      id: `hor-card-${ev.id}`,
      title: ev.title,
      source: `Výhled (${ev.whenLabel})`,
      urgency: 'Střední',
      timeEst: '15 min',
      description: ev.note,
      recommendedDelegate: ev.recommendedDelegate || 'Zástupce ředitele',
      templates: {
        'Zástupce ředitele': `Ahoj, blíží se termín "${ev.title}" (${ev.whenLabel}). Prosím o přípravu podkladů. Díky!`,
        'Ekonomka': `Dobrý den, připomínám blížící se termín "${ev.title}" (${ev.whenLabel}). Děkuji.`,
        'Hospodářka': `Dobrý den, prosím o organizační zajištění k akci "${ev.title}" (${ev.whenLabel}). Děkuji.`,
        'Školník': `Dobrý den, pane školníku, prosím o technickou přípravu k akci "${ev.title}" (${ev.whenLabel}). Děkuji.`
      }
    };

    setHorizonEvents((prev) => prev.map((item) => (item.id === ev.id ? { ...item, promoted: true } : item)));

    if (currentPhase === 'weekend' || currentPhase === 'curfew' || currentPhase === 'overtime') {
      setDeferredTomorrow((prev) => deduplicateById([newCard, ...prev]));
      setShowHorizonModal(false);
      showToast('Připraveno na příští pracovní ráno v 07:15, aby tě to teď nerušilo.', 'success');
      return;
    }

    if (triageQueue.length >= MAX_VISIBLE_TRIAGE_CARDS) {
      setDeferredTomorrow((prev) => deduplicateById([newCard, ...prev]));
      setShowHorizonModal(false);
      showToast('Přesunuto do zásobníku rozdělovny (aktuálně držíme limit 3 karet).', 'info');
    } else {
      setTriageQueue((prev) => sortByUrgency(deduplicateById([newCard, ...prev])));
      setShowHorizonModal(false);
      setCurrentPhase('triage');
      showToast('Akce přesunuta do rozdělovny k rychlému delegování.', 'success');
    }
  };

  // --- VÍKENDOVÝ TREZOR ---
  const saveToVault = (e) => {
    e.preventDefault();
    const trimmed = vaultNote.trim();
    if (!trimmed) return;
    setVaultItems((prev) => [
      {
        id: `v-${Date.now()}`,
        text: trimmed,
        time: new Date().toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })
      },
      ...prev
    ]);
    setVaultNote('');
    showToast('Myšlenka bezpečně uzamčena do trezoru na pondělí 07:15.', 'success');
  };

  const removeVaultItem = (id) => {
    setVaultItems((prev) => prev.filter((v) => v.id !== id));
  };

  const handleFullReset = () => {
    if (!confirmResetArmed) {
      setConfirmResetArmed(true);
      setTimeout(() => setConfirmResetArmed(false), 4000);
      return;
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
      LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
    } catch {
      // Ignorovat
    }
    window.location.reload();
  };

  // --- POMOCNÉ VÝPOČTY PRO UI ---
  const currentCard = triageQueue[0] || null;
  const activeFocusTask = activeMyTasks[0] || null;
  const pendingConfirmationsCount = delegatedTasks.filter((d) => !d.confirmedByColleague).length;

  const remainingDipSeconds = dipEndTime ? Math.max(0, Math.ceil((dipEndTime - nowTick) / 1000)) : 0;
  const remainingSprintSeconds = sprintEndTime
    ? Math.max(0, Math.ceil((sprintEndTime - nowTick) / 1000))
    : sprintPausedRemaining;

  const formatSeconds = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const currentPhaseMeta = PHASES.find((p) => p.id === currentPhase) || PHASES[0];

  const getMilestoneTitle = () => {
    if (points >= 400) return 'Udržitelný lídr školy';
    if (points >= 200) return 'Ochránce vlastních hranic';
    if (points >= 80) return 'Vědomý delegátor';
    return 'Začínající ochránce energie';
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-teal-100">
      {/* --- HORNÍ LIŠTA --- */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200/80 shadow-2xs">
        <div className="max-w-4xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2">
          {/* Identita + tlačítko pro simulátor času */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#1E3A8A] text-white flex items-center justify-center shrink-0 shadow-2xs">
              <Shield className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm sm:text-base font-bold text-[#1E3A8A] truncate">
                  {schoolName.trim() ? schoolName.trim() : 'Ředitelský Štít'}
                </h1>
                {isProtectiveMode && (
                  <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-900">
                    Ochranný režim
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowSimulatorBar((v) => !v)}
                  className="flex items-center gap-1 text-xs text-slate-500 hover:text-[#1E3A8A] transition"
                  title="Klikni pro přepnutí denní fáze nebo hodin"
                >
                  <Clock className="w-3 h-3 text-[#0D9488]" />
                  <span>
                    {currentPhaseMeta.time} • {currentPhaseMeta.label}
                  </span>
                  <SlidersHorizontal className="w-3 h-3 ml-0.5 opacity-70" />
                </button>
                {directorName.trim() && (
                  <span className="hidden md:inline text-xs text-slate-400 truncate max-w-[160px]">
                    • {directorName.trim()}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Hlavní akční tlačítka (vždy dosažitelná 1 kliknutím) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={openSmartAddModal}
              className="px-2.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center gap-1 transition"
              title="Zapsat nový úkol jednou větou"
            >
              <Plus className="w-4 h-4 text-[#1E3A8A]" />
              <span className="hidden sm:inline">Úkol</span>
            </button>

            <button
              type="button"
              onClick={() => setShowHorizonModal(true)}
              className="px-2.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center gap-1 transition"
              title="Týdenní a dlouhodobý výhled akcí"
            >
              <CalendarDays className="w-4 h-4 text-[#0D9488]" />
              <span className="hidden sm:inline">Výhled</span>
            </button>

            <button
              type="button"
              onClick={launchInstantPowerNap}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-[#0D9488] hover:bg-teal-700 text-white flex items-center gap-1.5 shadow-2xs transition"
              title="Okamžitý 22minutový odpočinek"
            >
              <Coffee className="w-4 h-4" />
              <span>Pauza 22m</span>
            </button>

            <button
              type="button"
              onClick={openEmergencyBrake}
              className="px-2.5 py-2 rounded-xl text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-[#B91C1C] border border-rose-200 flex items-center gap-1 transition"
              title="Záchranná brzda – předat zbytek dne týmu"
            >
              <AlertOctagon className="w-4 h-4" />
              <span className="hidden md:inline">Brzda</span>
            </button>
          </div>
        </div>

        {/* Volitelný přepínač denních fází (po kliknutí na čas v hlavičce) */}
        {showSimulatorBar && (
          <div className="bg-slate-100 border-t border-slate-200 px-3 py-2">
            <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                {PHASES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handlePhaseSwitch(p.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                      currentPhase === p.id
                        ? 'bg-[#1E3A8A] text-white shadow-2xs'
                        : 'bg-white text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {p.time} {p.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={enableDeviceRealTime}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                  useRealTime
                    ? 'bg-teal-50 text-[#0D9488] border-teal-300'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {useRealTime ? '● Reálný čas zapnut' : 'Zapnout reálný čas'}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* --- HLAVNÍ PRACOVNÍ PLOCHA --- */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Banner aktivní Záchranné brzdy (včetně uloženého textu reportu) */}
        {brakeActivated && (
          <div className="p-4 sm:p-5 rounded-2xl bg-teal-50 border border-teal-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <HeartHandshake className="w-6 h-6 text-[#0D9488] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-bold text-teal-950">Záchranná brzda je aktivní – agenda je v bezpečí</h2>
                  <p className="text-xs text-teal-800 mt-0.5">
                    Zbývající položky byly připraveny k předání týmu. Teď máš prostor vypnout a regenerovat.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                {lastBrakeReport && (
                  <button
                    type="button"
                    onClick={() => {
                      setHandoverReport(lastBrakeReport);
                      setBrakeModalOpen(true);
                    }}
                    className="px-3 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-teal-100 text-teal-900 border border-teal-300 flex items-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Zobrazit zprávu</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={restoreHandedOverTasks}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-teal-100 text-teal-900 border border-teal-300 flex items-center gap-1.5"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>Vrátit moje úkoly</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Lišta čekajících delegací (nikdy nezmizí přes noc) */}
        {pendingConfirmationsCount > 0 && currentPhase !== 'weekend' && (
          <div className="px-4 py-3 rounded-2xl bg-white border border-slate-200 shadow-2xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <UserCheck className="w-4 h-4 text-[#0D9488] shrink-0" />
              <p className="text-xs sm:text-sm text-slate-700 truncate">
                Čekáš na potvrzení u <strong className="text-slate-900">{pendingConfirmationsCount}</strong>{' '}
                {pendingConfirmationsCount === 1 ? 'delegovaného úkolu' : 'delegovaných úkolů'}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowHistoryDrawer(true)}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-teal-50 hover:bg-teal-100 text-[#0D9488] shrink-0"
            >
              Zkontrolovat
            </button>
          </div>
        )}

        {/* ============================================================
            MODUL A: RANNÍ SPÁNKOVÝ AUDIT A KALIBRACE (07:00 – 07:15)
           ============================================================ */}
        {currentPhase === 'audit' && (
          <section className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-[#1E3A8A]">
                <Sun className="w-3.5 h-3.5" /> Ranní start • 07:00 – 07:15
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                {directorName.trim()
                  ? `Dobré ráno, ${directorName.trim()}. Jak jsi na tom dnes s energií?`
                  : 'Dobré ráno. Jak jsi na tom dnes s energií?'}
              </h2>
              <p className="text-sm text-slate-600">
                Podle spánku upravím dnešní strop vlastních úkolů, aby ses nepřetížil hned dopoledne.
              </p>
            </div>

            {/* Posuvník spánku */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <label htmlFor="sleep-slider" className="text-sm font-semibold text-slate-800">
                  Kolik hodin jsi dnes spal?
                </label>
                <span
                  className={`text-lg font-extrabold px-3 py-0.5 rounded-xl ${
                    sleepHours <= 5 ? 'bg-amber-100 text-amber-900' : 'bg-teal-100 text-teal-900'
                  }`}
                >
                  {sleepHours} h
                </span>
              </div>
              <input
                id="sleep-slider"
                type="range"
                min={3}
                max={9}
                step={0.5}
                value={sleepHours}
                onChange={(e) => setSleepHours(parseFloat(e.target.value))}
                className="w-full accent-[#1E3A8A] cursor-pointer"
              />
              <div className="flex justify-between text-xs text-slate-400">
                <span>3 h (kritický deficit)</span>
                <span>5 h (hranice)</span>
                <span>7–9 h (regenerace)</span>
              </div>
            </div>

            {/* Energie 1–5 */}
            <div className="space-y-2.5">
              <div className="text-sm font-semibold text-slate-800">
                Jaká je tvoje ranní energie? (1 = vyčerpaný, 5 = plná síla)
              </div>
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setEnergyLevel(lvl)}
                    className={`py-3 rounded-2xl text-sm font-bold border transition ${
                      energyLevel === lvl
                        ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Krizový režim „Jsem na hraně“ vs. Standardní / Ochranný verdikt */}
            {isOnTheEdgeMode ? (
              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-300 space-y-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-900">
                    Režim „Jsem na hraně“ aktivován
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    Dnes nemusíš zvládnout všechno. Vybereme maximálně 2 priority, zbytek předáme týmu.
                  </h3>
                  <p className="text-xs text-slate-700">
                    Po obědě si naplánuj 22minutový odpočinek. Při dlouhodobém spánku pod 5 hodin doporučujeme i konzultaci s lékařem.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setCurrentPhase('triage')}
                    className="py-3 px-4 rounded-xl text-xs font-bold bg-[#1E3A8A] text-white hover:bg-blue-900 transition"
                  >
                    Vybrat max. 2 priority
                  </button>
                  <button
                    type="button"
                    onClick={openEmergencyBrake}
                    className="py-3 px-4 rounded-xl text-xs font-bold bg-white text-slate-900 border border-amber-300 hover:bg-amber-100 transition"
                  >
                    Předat operativu týmu
                  </button>
                  <button
                    type="button"
                    onClick={launchInstantPowerNap}
                    className="py-3 px-4 rounded-xl text-xs font-bold bg-[#0D9488] text-white hover:bg-teal-700 transition"
                  >
                    Dát si hned pauzu 22m
                  </button>
                </div>
              </div>
            ) : (
              <div
                className={`p-4 rounded-2xl border ${
                  isProtectiveMode ? 'bg-amber-50/80 border-amber-200' : 'bg-teal-50/70 border-teal-200'
                }`}
              >
                <p className="text-sm font-semibold text-slate-900">
                  {isProtectiveMode
                    ? 'Ochranný režim: Dnes si necháš maximálně 2 vlastní priority. Ostatní karty předáme týmu.'
                    : 'Standardní kapacita: Dnes máš prostor na 3 vlastní priority a odpolední regeneraci.'}
                </p>
              </div>
            )}

            {!isOnTheEdgeMode && (
              <button
                type="button"
                onClick={() => setCurrentPhase('triage')}
                className="w-full py-3.5 px-6 rounded-2xl bg-[#1E3A8A] hover:bg-blue-900 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition"
              >
                <span>
                  Přejít do ranní rozdělovny ({triageQueue.length} {triageQueue.length === 1 ? 'karta' : 'karty'})
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </section>
        )}

        {/* ============================================================
            MODUL B: RANNÍ ROZDĚLOVNA / TRIAGE (07:15 – 08:00)
           ============================================================ */}
        {currentPhase === 'triage' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">Ranní rozdělovna agendy</h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  Vidíš vždy jen jednu kartu. Rozhodni v klidu – bez stopek a bez stresu.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700">
                  Moje priority: {activeMyTasks.length} / {maxDailyTasks}
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-blue-50 text-[#1E3A8A]">
                  Fronta: {triageQueue.length} / {MAX_VISIBLE_TRIAGE_CARDS}
                </span>
              </div>
            </div>

            {currentCard ? (
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-500">{currentCard.source}</span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        currentCard.urgency === 'Kritická'
                          ? 'bg-rose-100 text-[#B91C1C]'
                          : currentCard.urgency === 'Střední'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      Naléhavost: {currentCard.urgency}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                      ~ {currentCard.timeEst}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">{currentCard.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{currentCard.description}</p>
                </div>

                <div className="space-y-3 pt-2">
                  <button
                    type="button"
                    onClick={() => openDelegateModal(currentCard, 'triage')}
                    className="w-full py-4 px-5 rounded-2xl bg-[#0D9488] hover:bg-teal-700 text-white font-bold text-sm sm:text-base flex items-center justify-between shadow-sm transition"
                  >
                    <span className="flex items-center gap-2.5">
                      <Send className="w-5 h-5" />
                      <span>Delegovat týmu ({currentCard.recommendedDelegate})</span>
                    </span>
                    <span className="text-xs font-semibold bg-white/20 px-2.5 py-1 rounded-lg">
                      Doporučená volba
                    </span>
                  </button>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleQuickDone(currentCard)}
                      className="py-3 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center justify-center gap-1.5 transition"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      <span>Vyřídit hned ({currentCard.timeEst})</span>
                    </button>

                    <button
                      type="button"
                      disabled={activeMyTasks.length >= maxDailyTasks}
                      onClick={() => handleKeepForToday(currentCard)}
                      className={`py-3 px-4 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 border transition ${
                        activeMyTasks.length >= maxDailyTasks
                          ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed'
                          : 'bg-blue-50/70 hover:bg-blue-100 text-[#1E3A8A] border-blue-200'
                      }`}
                    >
                      <BatteryCharging className="w-4 h-4" />
                      <span>Nechat si na dnešek</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeferTomorrow(currentCard)}
                      className="py-3 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 flex items-center justify-center gap-1.5 transition"
                    >
                      <CalendarOff className="w-4 h-4 text-slate-500" />
                      <span>Odložit na zítra</span>
                    </button>
                  </div>

                  {activeMyTasks.length >= maxDailyTasks && (
                    <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
                      Svůj dnešní ochranný limit <strong>{maxDailyTasks} vlastních priorit</strong> už máš naplněný.
                      Tuto kartu proto předej týmu nebo ji odlož na zítřek.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 text-[#0D9488] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-slate-900">Ranní rozdělovna je čistá</h3>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    Všechny příchozí věci jsou rozdělené. Můžeš se v klidu pustit do svých {activeMyTasks.length} vlastních priorit.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setCurrentPhase('sprint')}
                    className="px-5 py-3 rounded-2xl bg-[#1E3A8A] hover:bg-blue-900 text-white text-sm font-bold flex items-center gap-2 transition"
                  >
                    <span>Přejít do fokus bloku</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  {deferredTomorrow.length > 0 && (
                    <button
                      type="button"
                      onClick={pullOneFromReserve}
                      className="px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition"
                    >
                      Doplnit 1 kartu ze zásobníku ({deferredTomorrow.length})
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {/* ============================================================
            MODUL C: DOPOLEDNÍ FOKUS BLOK (08:00 – 13:00)
           ============================================================ */}
        {currentPhase === 'sprint' && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">Dopolední fokus blok</h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  Pracuješ vždy jen na jedné své prioritě. Zbytek světa počká.
                </p>
              </div>
              <span className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700">
                Zbývá priorit: {activeMyTasks.length} / {maxDailyTasks}
              </span>
            </div>

            {activeFocusTask ? (
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-[#1E3A8A]">
                    Aktuální priorita #1
                  </span>
                  <span className="text-xs text-slate-500">{activeFocusTask.source}</span>
                </div>

                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                  {activeFocusTask.title}
                </h3>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-500">Blok hlubokého soustředění</div>
                    <div className="text-2xl font-mono font-extrabold text-[#1E3A8A] mt-0.5">
                      {formatSeconds(remainingSprintSeconds)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleSprintTimer}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#1E3A8A] text-white hover:bg-blue-900 flex items-center gap-1.5 transition"
                    >
                      {sprintEndTime ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      <span>{sprintEndTime ? 'Pozastavit' : 'Spustit blok'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSprintEndTime(null);
                        setSprintPausedRemaining(45 * 60);
                      }}
                      className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                      title="Obnovit 45 minut"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => completeMyTask(activeFocusTask.id)}
                    className="flex-1 py-3.5 px-5 rounded-2xl bg-[#0D9488] hover:bg-teal-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-2xs transition"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Hotovo – splněno!</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openDelegateModal(activeFocusTask, 'myTasks')}
                    className="py-3.5 px-5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm flex items-center justify-center gap-2 transition"
                  >
                    <Send className="w-4 h-4 text-[#0D9488]" />
                    <span>Přece jen delegovat</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 text-[#0D9488] flex items-center justify-center mx-auto">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-slate-900">Všechny dnešní vlastní priority jsou hotové!</h3>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    Skvělá práce. Nevymýšlej si další práci navíc – dopřej si odpolední odpočinek nebo v klidu uzavři den.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={launchInstantPowerNap}
                    className="px-5 py-3 rounded-2xl bg-[#0D9488] hover:bg-teal-700 text-white text-sm font-bold flex items-center gap-2"
                  >
                    <Coffee className="w-4 h-4" />
                    <span>Dát si 22min odpočinek</span>
                  </button>
                  {triageQueue.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCurrentPhase('triage')}
                      className="px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold"
                    >
                      Zpět do rozdělovny ({triageQueue.length})
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {/* ============================================================
            MODUL D: ODPOLEDNÍ REGENERACE / POWER NAP (13:00 – 14:30)
           ============================================================ */}
        {currentPhase === 'dip' && (
          <section className="bg-white rounded-3xl border border-teal-200 shadow-sm p-6 sm:p-8 space-y-6">
            {dipEndTime ? (
              <div className="text-center py-6 space-y-6">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-[#0D9488]">
                  <Volume2 className="w-3.5 h-3.5" /> Režim hlubokého klidu
                </span>
                <div className="space-y-2">
                  <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Teď je čas vypnout.</h2>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    Tvoje agenda počká. Zavři oči nebo se projdi – jemný tón a vibrace tě včas probudí, než upadneš do hlubokého spánku.
                  </p>
                </div>

                <div className="text-5xl sm:text-6xl font-mono font-extrabold text-[#0D9488] tracking-tight">
                  {formatSeconds(remainingDipSeconds)}
                </div>

                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Tip: Pokud zamykáš mobilní telefon, nastav si pro jistotu i systémový budík za 22 minut.
                </p>

                <button
                  type="button"
                  onClick={cancelOrFinishRest}
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                >
                  Ukončit pauzu dříve a vrátit se
                </button>
              </div>
            ) : dipFinished ? (
              <div className="text-center py-6 space-y-5">
                <div className="w-14 h-14 rounded-2xl bg-teal-50 text-[#0D9488] flex items-center justify-center mx-auto">
                  <Sparkles className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-xl font-bold text-slate-900">Vítej zpět s čistou hlavou</h2>
                  <p className="text-sm text-slate-600">
                    Krátký řízený odpočinek může pomoci překonat odpolední útlum bez ztráty celého odpoledne.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={cancelOrFinishRest}
                  className="px-6 py-3 rounded-2xl bg-[#1E3A8A] hover:bg-blue-900 text-white text-sm font-bold transition"
                >
                  Pokračovat v klidném tempu
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-[#0D9488]">
                    <Coffee className="w-3.5 h-3.5" /> Odpolední útlumová zóna
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                    Ochrana před 90minutovým vyčerpáním
                  </h2>
                  <p className="text-sm text-slate-600">
                    Teď nedělej těžkou administrativu. Vyber si jednu ze dvou forem krátké regenerace:
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => startRestActivity('nap', 22)}
                    className="p-5 rounded-2xl bg-[#0D9488] hover:bg-teal-700 text-white text-left space-y-1.5 shadow-sm transition"
                  >
                    <div className="text-base font-bold">Power Nap (22 minut)</div>
                    <p className="text-xs text-teal-50">
                      Krátký spánek s jemným probuzením dříve, než nastoupí hluboká spánková fáze.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => startRestActivity('walk', 15)}
                    className="p-5 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-900 border border-slate-200 text-left space-y-1.5 transition"
                  >
                    <div className="text-base font-bold">Pochůzka po škole (15 minut)</div>
                    <p className="text-xs text-slate-600">
                      Bez mobilu a papírů – projít chodby, vyvětrat hlavu a vrátit se s nadhledem.
                    </p>
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* ============================================================
            MODUL E: UZAVŘENÍ DNE V 16:00 A VEČERNÍ OCHRANA (16:30+)
           ============================================================ */}
        {(currentPhase === 'curfew' || currentPhase === 'overtime') && (
          <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                  currentPhase === 'overtime'
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-teal-50 text-[#0D9488]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                {currentPhase === 'overtime' ? 'Je po 16:30 • Večerní ochrana hranic' : '16:00 • Čas uzavřít pracovní den'}
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                {currentPhase === 'overtime'
                  ? 'Je po 16:30. Chceš dnešní den vědomě uzavřít?'
                  : 'Dnešní pracovní blok je u konce. Můžeš jít domů.'}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Škola bude stát i zítra v 7:00. Nedodělané neurgentní věci bezpečně počkají do zítřejší ranní rozdělovny – bez výčitek a bez penalizací.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 grid grid-cols-2 sm:grid-cols-3 gap-3 text-center">
              <div>
                <div className="text-xs text-slate-500">Předáno týmu</div>
                <div className="text-lg font-extrabold text-[#0D9488]">{delegatedTasks.length}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Dnešní regenerace</div>
                <div className="text-lg font-extrabold text-[#1E3A8A]">{totalRestMinutes} min</div>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <div className="text-xs text-slate-500">Dny uzavřené včas</div>
                <div className="text-lg font-extrabold text-slate-900">{timelyCloseStreak}×</div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={confirmCloseDayRitual}
                className={`flex-1 py-3.5 px-5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition ${
                  dayClosedToday
                    ? 'bg-teal-50 text-[#0D9488] border border-teal-200'
                    : 'bg-[#1E3A8A] hover:bg-blue-900 text-white shadow-sm'
                }`}
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>{dayClosedToday ? 'Dnešek je uzavřen – užij si volný večer' : 'Uzavřít dnešek a odejít domů'}</span>
              </button>

              <button
                type="button"
                onClick={openEmergencyBrake}
                className="py-3.5 px-5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm transition"
              >
                Předat zbytek týmu
              </button>
            </div>
          </section>
        )}

        {/* ============================================================
            MODUL F: VÍKENDOVÝ ŠTÍT A TREZOR MYŠLENEK
           ============================================================ */}
        {currentPhase === 'weekend' && (
          <section className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-[#0D9488]">
                <Lock className="w-3.5 h-3.5" /> Víkendový štít • Režim odpočinku
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                Je víkend. Pracovní agenda může počkat.
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Pokud tě napadla důležitá pracovní věc, bezpečně ji ulož do trezoru níže. Nemusíš ji dnes řešit – v pondělí v 07:15 se ti sama připomene.
              </p>
            </div>

            <form onSubmit={saveToVault} className="space-y-3">
              <label htmlFor="vault-input" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Vyložit myšlenku z hlavy do pondělního trezoru
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="vault-input"
                  type="text"
                  value={vaultNote}
                  onChange={(e) => setVaultNote(e.target.value)}
                  placeholder="Např. Připomenout v pondělí objednávku učebnic..."
                  className="flex-1 px-4 py-3 rounded-2xl border border-slate-300 text-sm focus:outline-none focus:border-[#0D9488]"
                />
                <button
                  type="submit"
                  className="px-5 py-3 rounded-2xl bg-[#0D9488] hover:bg-teal-700 text-white font-bold text-sm shrink-0 transition"
                >
                  Uzamknout do trezoru
                </button>
              </div>
            </form>

            {vaultItems.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500">
                  Bezpečně uloženo pro pondělí 07:15 ({vaultItems.length}):
                </div>
                <ul className="space-y-2">
                  {vaultItems.map((v) => (
                    <li
                      key={v.id}
                      className="px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800 truncate">{v.text}</p>
                        <span className="text-[11px] text-slate-400">Uloženo v {v.time}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeVaultItem(v.id)}
                        className="text-xs text-slate-400 hover:text-rose-600 px-2 py-1"
                        title="Odstranit poznámku"
                      >
                        Smazat
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
              <span>O víkendu neposíláme pracovní e-maily.</span>
              {!weekendUnlockedOverride ? (
                <button
                  type="button"
                  onClick={() => setWeekendUnlockedOverride(true)}
                  className="underline hover:text-slate-600"
                >
                  Nouzový pohled do rozdělovny
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handlePhaseSwitch('triage')}
                  className="font-semibold text-[#1E3A8A] underline"
                >
                  Otevřít rozdělovnu
                </button>
              )}
            </div>
          </section>
        )}

        {/* --- SPODNÍ NENÁPADNÁ NAVIGACE --- */}
        <footer className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHistoryDrawer(true)}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold flex items-center gap-1.5 transition"
            >
              <UserCheck className="w-4 h-4 text-[#0D9488]" />
              <span>Předáno týmu ({delegatedTasks.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setShowDashboardModal(true)}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold flex items-center gap-1.5 transition"
            >
              <Award className="w-4 h-4 text-[#1E3A8A]" />
              <span>Přehled hranic</span>
            </button>

            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold flex items-center gap-1.5 transition"
            >
              <UserCog className="w-4 h-4 text-slate-600" />
              <span>{directorName.trim() || schoolName.trim() ? 'Profil a škola' : 'Nastavit jméno a školu'}</span>
            </button>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                setTutorialStep(0);
                setShowTutorialModal(true);
              }}
              className="text-slate-500 hover:text-[#0D9488] font-medium flex items-center gap-1"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Průvodce</span>
            </button>

            <button
              type="button"
              onClick={() => setShowContactsModal(true)}
              className="text-slate-500 hover:text-[#1E3A8A] underline"
            >
              Kontakty týmu
            </button>
          </div>
        </footer>
      </main>

      {/* ============================================================
          MODÁL 1: DELEGOVÁNÍ TÝMU
         ============================================================ */}
      {delegatingItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Delegovat úkol týmu"
        >
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">Delegování jedním krokem</span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">{delegatingItem.item.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDelegatingItem(null);
                  setPendingManualConfirm(false);
                  setPendingMailConfirmAddr('');
                }}
                aria-label="Zavřít okno delegování"
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-600">Komu předat:</div>
              <div className="grid grid-cols-2 gap-2">
                {roles.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleSelectDelegateRole(r.id)}
                    className={`px-3 py-2.5 rounded-xl text-xs font-bold border text-left transition ${
                      selectedDelegateRole === r.id
                        ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div>{r.label}</div>
                    <div
                      className={`text-[10px] font-normal truncate ${
                        selectedDelegateRole === r.id ? 'text-blue-200' : 'text-slate-400'
                      }`}
                    >
                      {r.email || 'doplň e-mail v kontaktech'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="delegate-msg" className="text-xs font-semibold text-slate-600">
                Připravený text zadání (můžeš upravit):
              </label>
              <textarea
                id="delegate-msg"
                rows={4}
                value={delegateMessage}
                onChange={(e) => setDelegateMessage(e.target.value)}
                className="w-full p-3.5 rounded-2xl border border-slate-300 text-sm text-slate-800 focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleDelegateAction('copy')}
                className="py-3.5 px-4 rounded-2xl bg-[#0D9488] hover:bg-teal-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition"
              >
                <Copy className="w-4 h-4" />
                <span>Zkopírovat a předat</span>
              </button>

              <button
                type="button"
                onClick={() => handleDelegateAction('mailto')}
                className="py-3.5 px-4 rounded-2xl bg-[#1E3A8A] hover:bg-blue-900 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition"
              >
                <Mail className="w-4 h-4" />
                <span>Otevřít v e-mailu</span>
              </button>
            </div>

            {pendingMailConfirmAddr && (
              <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs text-blue-950">
                  Odeslal jsi e-mail na <strong>{pendingMailConfirmAddr}</strong>?
                </span>
                <button
                  type="button"
                  onClick={() => finalizeDelegationRecord(`Odesláno e-mailem (${pendingMailConfirmAddr})`)}
                  className="px-3 py-1.5 rounded-lg bg-[#1E3A8A] text-white text-xs font-bold shrink-0"
                >
                  Ano, zapsat jako předané
                </button>
              </div>
            )}

            {pendingManualConfirm && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs text-amber-900">Zkopíroval jsi text ručně a předal kolegovi?</span>
                <button
                  type="button"
                  onClick={() => finalizeDelegationRecord('Ručně předáno')}
                  className="px-3 py-1.5 rounded-lg bg-amber-900 text-white text-xs font-bold shrink-0"
                >
                  Ano, zapsat jako předané
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================
          MODÁL 2: ZÁCHRANNÁ BRZDA (1 POTVRZENÍ BEZ PSANÍ)
         ============================================================ */}
      {brakeModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Záchranná brzda"
        >
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">Ochrana před přetížením</span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {brakeActivated ? 'Uložená předávací zpráva' : 'Předat zbytek dne týmu'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBrakeModalOpen(false)}
                aria-label="Zavřít záchrannou brzdu"
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600">
              {brakeActivated
                ? 'Zde je zpráva připravená při spuštění brzdy. Můžeš ji kdykoli znovu zkopírovat.'
                : 'Nemusíš nic vymýšlet. Připravil jsem souhrnnou zprávu pro zástupce/sekretariát, zkopíruji ji do schránky a uvolním ti ruce.'}
            </p>

            <textarea
              rows={6}
              value={handoverReport}
              onChange={(e) => setHandoverReport(e.target.value)}
              className="w-full p-3.5 rounded-2xl bg-slate-50 border border-slate-300 text-xs sm:text-sm text-slate-800 focus:outline-none"
            />

            <div className="flex flex-col sm:flex-row gap-2.5">
              {!brakeActivated ? (
                <button
                  type="button"
                  onClick={confirmEmergencyBrake}
                  className="flex-1 py-3.5 px-5 rounded-2xl bg-[#B91C1C] hover:bg-red-800 text-white font-bold text-sm transition"
                >
                  Zkopírovat zprávu a vypnout agendu
                </button>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(handoverReport);
                      showToast('Zpráva znovu zkopírována do schránky.', 'success');
                    } catch {
                      showToast('Zkopíruj text z pole výše (Ctrl+C).', 'info');
                    }
                  }}
                  className="flex-1 py-3.5 px-5 rounded-2xl bg-[#0D9488] hover:bg-teal-700 text-white font-bold text-sm transition"
                >
                  Zkopírovat text znovu
                </button>
              )}
              <button
                type="button"
                onClick={() => setBrakeModalOpen(false)}
                className="py-3.5 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm"
              >
                Zavřít
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          MODÁL 3: RYCHLÉ PŘIDÁNÍ ÚKOLU JEDNOU VĚTOU
         ============================================================ */}
      {showAddTaskModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Zapsat nový úkol"
        >
          <form
            onSubmit={handleCreateSmartTask}
            className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#1E3A8A]">Vyložit z hlavy</span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">Nový úkol nebo akce</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddTaskModal(false)}
                aria-label="Zavřít formulář"
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="new-task-title" className="text-xs font-semibold text-slate-700">
                Co je potřeba zařídit?
              </label>
              <input
                id="new-task-title"
                type="text"
                required
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Např. Schválit vyúčtování lyžařského kurzu..."
                className="w-full px-4 py-3 rounded-2xl border border-slate-300 text-sm focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">Vyber jednu větu, jak je to náročné:</div>
              <div className="space-y-2">
                {EFFORT_SENTENCES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setNewTaskEffortId(item.id)}
                    className={`w-full p-3 rounded-2xl border text-left transition flex items-center justify-between gap-3 ${
                      newTaskEffortId === item.id
                        ? 'bg-blue-50/80 border-[#1E3A8A] ring-1 ring-[#1E3A8A]'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-xs sm:text-sm font-medium text-slate-800">{item.sentence}</span>
                    <span className={`px-2 py-0.5 rounded-lg text-[11px] font-bold border shrink-0 ${item.badgeClass}`}>
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">Kam s tím?</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'triage', label: 'Dnes rozdělit' },
                  { id: 'tomorrow', label: 'Zítra ráno' },
                  { id: 'week', label: 'Tento týden' },
                  { id: 'long', label: 'Delší horizont' }
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setNewTaskTarget(t.id)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition ${
                      newTaskTarget === t.id
                        ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {(newTaskTarget === 'week' || newTaskTarget === 'long') && (
              <div className="space-y-1.5">
                <label htmlFor="new-task-when" className="text-xs font-semibold text-slate-700">
                  Přibližný termín (volitelné):
                </label>
                <input
                  id="new-task-when"
                  type="text"
                  value={newTaskWhenLabel}
                  onChange={(e) => setNewTaskWhenLabel(e.target.value)}
                  placeholder="Např. Čtvrtek dopoledne / Konec měsíce"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3.5 px-5 rounded-2xl bg-[#1E3A8A] hover:bg-blue-900 text-white font-bold text-sm transition"
            >
              Uložit a pustit z hlavy
            </button>
          </form>
        </div>
      )}

      {/* ============================================================
          MODÁL 4: TÝDENNÍ A DLOUHODOBÝ VÝHLED
         ============================================================ */}
      {showHorizonModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Klidný výhled akcí"
        >
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">Klidný přehled</span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">Výhled školních akcí</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowHorizonModal(false)}
                aria-label="Zavřít výhled"
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100">
              <button
                type="button"
                onClick={() => setHorizonTab('week')}
                className={`py-2 rounded-xl text-xs font-bold transition ${
                  horizonTab === 'week' ? 'bg-white text-[#1E3A8A] shadow-2xs' : 'text-slate-600'
                }`}
              >
                Tento týden
              </button>
              <button
                type="button"
                onClick={() => setHorizonTab('long')}
                className={`py-2 rounded-xl text-xs font-bold transition ${
                  horizonTab === 'long' ? 'bg-white text-[#1E3A8A] shadow-2xs' : 'text-slate-600'
                }`}
              >
                Delší horizont
              </button>
            </div>

            <div className="space-y-3">
              {horizonEvents
                .filter((ev) => ev.horizon === horizonTab)
                .map((ev) => (
                  <div key={ev.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-blue-50 text-[#1E3A8A]">
                        {ev.whenLabel}
                      </span>
                      <span className="text-xs text-slate-500">Doporučeno: {ev.recommendedDelegate}</span>
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{ev.title}</h4>
                      <p className="text-xs text-slate-600 mt-0.5">{ev.note}</p>
                    </div>
                    <button
                      type="button"
                      disabled={ev.promoted}
                      onClick={() => promoteHorizonEventToTriage(ev)}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition ${
                        ev.promoted
                          ? 'bg-teal-50 text-[#0D9488] border border-teal-200'
                          : 'bg-white hover:bg-teal-50 text-[#0D9488] border border-teal-300'
                      }`}
                    >
                      {ev.promoted ? '✓ Připraveno k delegování' : 'Připomenout včas (přenést do rozdělovny)'}
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          MODÁL 5: PŘEHLED PŘEDANÝCH ÚKOLŮ TÝMU (S URGENCÍ I VRÁCENÍM)
         ============================================================ */}
      {showHistoryDrawer && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Předáno týmu"
        >
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">Sdílená odpovědnost</span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">Úkoly předané týmu ({delegatedTasks.length})</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowHistoryDrawer(false)}
                aria-label="Zavřít přehled delegací"
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {delegatedTasks.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Zatím jsi dnes žádné úkoly nepředal. V ranní rozdělovně to zvládneš jedním kliknutím.
              </p>
            ) : (
              <div className="space-y-3">
                {delegatedTasks.map((d) => (
                  <div key={d.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#1E3A8A]">{d.delegatedTo}</span>
                      <span className="text-[11px] text-slate-500">
                        {d.status} • {d.delegatedAt}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-slate-900">{d.title}</div>

                    {!d.confirmedByColleague ? (
                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={() => confirmColleagueAccepted(d.id)}
                          className="w-full py-2 px-3 rounded-xl bg-[#0D9488] hover:bg-teal-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Kolega potvrdil převzetí</span>
                        </button>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => copyReminderForDelegation(d)}
                            className="py-1.5 px-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold flex items-center justify-center gap-1"
                          >
                            <Copy className="w-3 h-3" />
                            <span>Zkopírovat urgenci</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => returnDelegationToTriage(d.id)}
                            className="py-1.5 px-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold flex items-center justify-center gap-1"
                          >
                            <Undo2 className="w-3 h-3" />
                            <span>Vrátit do rozdělovny</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-xs font-semibold text-emerald-700">
                        <span className="flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Potvrzeno a vyřešeno týmem</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => returnDelegationToTriage(d.id)}
                          className="text-slate-400 hover:text-slate-600 underline font-normal"
                        >
                          Vrátit
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================
          MODÁL 6: POCTIVÝ PŘEHLED HRANIC A REGENERACE
         ============================================================ */}
      {showDashboardModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Přehled zdravých hranic"
        >
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#1E3A8A]">Měřené návyky</span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">{getMilestoneTitle()}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDashboardModal(false)}
                aria-label="Zavřít přehled"
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200">
                <div className="text-xs font-semibold text-blue-900">Body za zdravé hranice</div>
                <div className="text-2xl font-extrabold text-[#1E3A8A] mt-1">{points}</div>
                <div className="text-[11px] text-blue-800 mt-0.5">Za delegování a včasný odchod</div>
              </div>

              <div className="p-4 rounded-2xl bg-teal-50/60 border border-teal-200">
                <div className="text-xs font-semibold text-teal-900">Dny zakončené včas</div>
                <div className="text-2xl font-extrabold text-[#0D9488] mt-1">{timelyCloseStreak}×</div>
                <div className="text-[11px] text-teal-800 mt-0.5">Vědomé uzavření dne v 16:00</div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-semibold text-slate-700">Skutečná regenerace</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">{totalRestMinutes} min</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Dokončené pauzy a Power Napy</div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-semibold text-slate-700">Potvrzené delegace</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">{totalConfirmedDelegations}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Úkoly převzaté kolegy</div>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Poznámka: Tato aplikace slouží jako každodenní opora pro ochranu energie a delegování. Nenahrazuje odbornou lékařskou ani psychologickou péči při dlouhodobém spánkovém deficitu.
            </p>

            <div className="pt-2 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={handleFullReset}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                  confirmResetArmed
                    ? 'bg-[#B91C1C] text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                {confirmResetArmed ? 'Klikni znovu pro potvrzení resetu' : 'Obnovit výchozí ukázková data'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          MODÁL 7: KONTAKTY TÝMU
         ============================================================ */}
      {showContactsModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Kontakty týmu"
        >
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#1E3A8A]">Nastavení adres</span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">E-maily klíčových kolegů</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowContactsModal(false)}
                aria-label="Zavřít kontakty"
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {roles.map((r, idx) => (
                <div key={r.id} className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">{r.label}</label>
                  <input
                    type="email"
                    value={r.email}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRoles((prev) => prev.map((item, i) => (i === idx ? { ...item, email: val } : item)));
                    }}
                    placeholder="jmeno@skola.cz"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0D9488]"
                  />
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setShowContactsModal(false);
                showToast('Kontakty týmu uloženy.', 'success');
              }}
              className="w-full py-3 rounded-2xl bg-[#1E3A8A] text-white font-bold text-sm"
            >
              Hotovo
            </button>
          </div>
        </div>
      )}

      {/* ============================================================
          MODÁL 8: NASTAVENÍ JMÉNA ŘEDITELE A ŠKOLY
         ============================================================ */}
      {showProfileModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Nastavení jména a školy"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setShowProfileModal(false);
              showToast('Jméno a název školy byly uloženy do záhlaví i podpisů.', 'success');
            }}
            className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#1E3A8A]">Osobní nastavení</span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">Tvé jméno a základní škola</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                aria-label="Zavřít profil"
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-slate-600">
              Údaje se zobrazí v záhlaví aplikace a automaticky se doplní do podpisu při delegování úkolů týmu.
            </p>

            <div className="space-y-3">
              <div className="space-y-1">
                <label htmlFor="director-name-input" className="text-xs font-semibold text-slate-700">
                  Tvé jméno / oslovení nebo podpis
                </label>
                <input
                  id="director-name-input"
                  type="text"
                  value={directorName}
                  onChange={(e) => setDirectorName(e.target.value)}
                  placeholder="Např. Mgr. Jan Novák"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="school-name-input" className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#0D9488]" />
                  <span>Název základní školy</span>
                </label>
                <input
                  id="school-name-input"
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="Např. ZŠ Komenského, Praha"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0D9488]"
                />
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="submit"
                className="flex-1 py-3 rounded-2xl bg-[#1E3A8A] hover:bg-blue-900 text-white font-bold text-sm transition"
              >
                Uložit údaje
              </button>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm"
              >
                Zavřít
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================
          MODÁL 9: KLIDNÝ 4KROKOVÝ TUTORIÁL (PRŮVODCE)
         ============================================================ */}
      {showTutorialModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Průvodce aplikací Ředitelský Štít"
        >
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#0D9488]">
                  Rychlý průvodce • Krok {tutorialStep + 1} z {TUTORIAL_STEPS.length}
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1">
                  {TUTORIAL_STEPS[tutorialStep].title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTutorialModal(false)}
                aria-label="Zavřít průvodce"
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              {TUTORIAL_STEPS[tutorialStep].text}
            </p>

            {/* Rychlé vyplnění jména a školy přímo v prvním kroku průvodce */}
            {tutorialStep === 0 && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <div className="text-xs font-semibold text-slate-700">
                  Chceš si rovnou doplnit své jméno a školu? (volitelné)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={directorName}
                    onChange={(e) => setDirectorName(e.target.value)}
                    placeholder="Tvé jméno (např. Mgr. Jan Novák)"
                    className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs focus:outline-none focus:border-[#1E3A8A]"
                  />
                  <input
                    type="text"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder="Název školy (např. ZŠ Lipová)"
                    className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs focus:outline-none focus:border-[#0D9488]"
                  />
                </div>
              </div>
            )}

            {/* Indikátor kroků */}
            <div className="flex items-center gap-1.5">
              {TUTORIAL_STEPS.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setTutorialStep(idx)}
                  aria-label={`Krok ${idx + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    idx === tutorialStep ? 'w-8 bg-[#1E3A8A]' : 'w-2 bg-slate-200 hover:bg-slate-300'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowTutorialModal(false)}
                className="px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100"
              >
                Přeskočit
              </button>

              <div className="flex items-center gap-2">
                {tutorialStep > 0 && (
                  <button
                    type="button"
                    onClick={() => setTutorialStep((s) => s - 1)}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700"
                  >
                    Zpět
                  </button>
                )}

                {tutorialStep < TUTORIAL_STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setTutorialStep((s) => s + 1)}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#1E3A8A] hover:bg-blue-900 text-white flex items-center gap-1.5"
                  >
                    <span>Další</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setShowTutorialModal(false);
                      showToast('Průvodce dokončen. Kdykoli ho najdeš dole pod tlačítkem Průvodce.', 'success');
                    }}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#0D9488] hover:bg-teal-700 text-white"
                  >
                    Začít používat Štít
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- RESPONZIVNÍ TOAST OZNÁMENÍ --- */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-50 px-4 py-3.5 rounded-2xl shadow-lg border bg-slate-900 text-white border-slate-700 flex items-center gap-3 text-xs sm:text-sm"
        >
          <Info className="w-4 h-4 text-teal-400 shrink-0" />
          <span className="leading-snug">{toastMessage.text}</span>
        </div>
      )}
    </div>
  );
}