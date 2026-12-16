const SUPABASE_URL = 'https://kqqhgueddcppvhaaxaat.supabase.co';
const SUPABASE_ANON_KEY = 'PON_AQUI_TU_ANON_KEY';
const ADMIN_EMAIL = 'noahlextattoo@gmail.com';

const CATS = ['DIARIAS', 'SEMANALES', 'ESPECIALES', 'EVENTOS'];

const ST = {
  disponible: 'DISPONIBLE',
  curso: 'EN CURSO',
  pendiente: 'PENDIENTE',
  completada: 'COMPLETADA',
  rechazada: 'RECHAZADA',
  bloqueada: 'BLOQUEADA'
};

const RANKS = [
  { k: 'E', n: 'Iniciado', xp: 0, ms: 0, perks: ['Acceso básico al sistema de misiones'] },
  { k: 'D', n: 'Rastreador', xp: 250, ms: 2, perks: ['Desbloqueo de misiones semanales'] },
  { k: 'C', n: 'Cazador', xp: 600, ms: 5, perks: ['Acceso a recompensas especiales'] },
  { k: 'B', n: 'Veterano', xp: 1200, ms: 9, perks: ['Prioridad en eventos y dinámicas'] },
  { k: 'A', n: 'Élite', xp: 2200, ms: 14, perks: ['Acceso a encargos de alto rango'] },
  { k: 'S', n: 'Soberano', xp: 3500, ms: 20, perks: ['Máximo nivel del sistema'] }
];

const S = {
  userId: null,
  alias: 'Cazador',
  email: '',
  avatar: '',
  xp: 0,
  sp: 0,
  noix: 0,
  isAdmin: false,
  cat: 0,
  open: null,
  adminTab: 'access',
  editingMissionId: null,
  missions: [],
  pendingRequests: [],
  adminUsers: [],
  log: [],
  extras: {
    rules: [],
    prizes: [],
    games: []
  }
};
