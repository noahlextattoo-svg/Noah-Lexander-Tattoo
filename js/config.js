/* ============ CONFIGURACIÓN ============
   Pega aquí tu URL y tu clave "anon/public" de Supabase.
   NUNCA pongas la clave "service_role" aquí. */
const CFG = {
  URL: 'https://kqqhgueddcppvhaaxaat.supabase.co',
  KEY: 'sb_publishable__1_RF4_kzxZ4xtwEJU-8SA_Fhg8hFca'
};

// Compatibilidad con app.js (por si lee SUPABASE_URL / SUPABASE_ANON_KEY)
const SUPABASE_URL = CFG.URL;
const SUPABASE_ANON_KEY = CFG.KEY;

// Correos de respaldo del administrador (opcional; además se revisa profiles.is_admin)
const ADMIN_EMAILS = [].map(e => String(e || '').trim().toLowerCase());

/* ============ RANGOS ============ */
const RANKS = [
  { k: 'E', r: 'E', n: 'Iniciado',   xp: 0,    ms: 0,  perks: ['Acceso al sistema', 'Misiones diarias'] },
  { k: 'D', r: 'D', n: 'Aprendiz',   xp: 500,  ms: 2,  perks: ['Misiones semanales', 'Primer título'] },
  { k: 'C', r: 'C', n: 'Aventurero', xp: 1500, ms: 5,  perks: ['Misiones secretas', 'Catálogo ampliado'] },
  { k: 'B', r: 'B', n: 'Guerrero',   xp: 3500, ms: 9,  perks: ['Eventos especiales', 'Recompensas de rango B'] },
  { k: 'A', r: 'A', n: 'Élite',      xp: 5000, ms: 14, perks: ['Ediciones limitadas', 'Prioridad de agenda'] },
  { k: 'S', r: 'S', n: 'Leyenda',    xp: 7000, ms: 20, perks: ['Rango máximo', 'Beneficios exclusivos'] }
];

const CATS = ['Diarias', 'Semanales', 'Secretas', 'Eventos', 'Logros', 'Comunidad'];
const CATKEYS = ['diaria', 'semanal', 'secreta', 'evento', 'logro', 'comunidad'];
const ST = {
  disponible: 'DISPONIBLE',
  curso: 'EN PROGRESO',
  pendiente: 'PENDIENTE',
  completada: 'COMPLETADA',
  rechazada: 'RECHAZADA',
  bloqueada: 'BLOQUEADA'
};

const DEMO = !CFG.URL;
let sb = null;
if (!DEMO && window.supabase) {
  sb = window.supabase.createClient(CFG.URL, CFG.KEY);
}

const S = {
  alias: 'Cazador',
  avatarUrl: '',
  manualRank: null,
  xp: 0,
  sp: 0,
  noix: 0,
  isAdmin: false,
  missions: [],
  log: [],
  cat: 0,
  open: null,
  adminTab: 'access',
  editUserId: null,
  editingMissionId: null,
  editingCatalogId: null,
  catalogCat: 'all',
  catalogItems: [],
  catalogInquiries: [],
  adminUsers: [],
  pendingRequests: []
};

if (DEMO) {
  S.missions = [
    { id: 1, cat: 0, name: 'Primer contacto', desc: 'Responde la encuesta de bienvenida.', xp: 50, sp: 0, noix: 0, state: 'disponible' },
    { id: 2, cat: 0, name: 'Señal en las sombras', desc: 'Comparte una publicación en tus historias.', xp: 30, sp: 1, noix: 0, state: 'disponible' },
    { id: 3, cat: 1, name: 'Cazador activo', desc: 'Interactúa con 3 publicaciones esta semana.', xp: 120, sp: 2, noix: 0, state: 'disponible' },
    { id: 4, cat: 2, name: '???', desc: 'Una misión oculta. Descúbrela.', xp: 200, sp: 3, noix: 0, state: 'bloqueada' },
    { id: 5, cat: 3, name: 'Noche de Halloween', desc: 'Evento de tiempo limitado.', xp: 300, sp: 2, noix: 0, state: 'disponible' },
    { id: 6, cat: 4, name: 'Marcado', desc: 'Hazte tu primer tatuaje en el estudio.', xp: 500, sp: 0, noix: 20, state: 'disponible' },
    { id: 7, cat: 5, name: 'Clan de sombras', desc: 'Trae a un amigo que acabe tatuándose.', xp: 400, sp: 5, noix: 0, state: 'disponible' }
  ];
}
