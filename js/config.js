/* ============ CONFIGURACIÓN ============
   Pega aquí tu URL y tu clave "anon/public" de Supabase.
   NUNCA pongas la clave "service_role" aquí. */
const CFG = {
  URL: 'https://kqqhgueddcppvhaaxaat.supabase.co',
  KEY: 'sb_publishable__1_RF4_kzxZ4xtwEJU-8SA_Fhg8hFca'
};

/* Correo del administrador principal (en minúsculas) */
const ADMIN_EMAIL = 'TU-CORREO-ADMIN@EJEMPLO.COM'.trim().toLowerCase();

/* ============ RANGOS (VALORES PROVISIONALES, por decidir contigo) ============ */
const RANKS = [
  { k: 'E', n: 'Iniciado',   xp: 0,    ms: 0,  perks: ['Acceso al sistema', 'Misiones diarias'] },
  { k: 'D', n: 'Aprendiz',   xp: 500,  ms: 2,  perks: ['Misiones semanales', 'Primer título'] },
  { k: 'C', n: 'Aventurero', xp: 1500, ms: 5,  perks: ['Misiones secretas', 'Catálogo ampliado'] },
  { k: 'B', n: 'Guerrero',   xp: 3500, ms: 9,  perks: ['Eventos especiales', 'Recompensas de rango B'] },
  { k: 'A', n: 'Élite',      xp: 5000, ms: 14, perks: ['Ediciones limitadas', 'Prioridad de agenda'] },
  { k: 'S', n: 'Leyenda',    xp: 7000, ms: 20, perks: ['Rango máximo', 'Beneficios exclusivos'] }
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
if (!DEMO) sb = supabase.createClient(CFG.URL, CFG.KEY);

const S = {
  userId: null,
  email: '',
  alias: 'Cazador',
  avatar: '',
  accessStatus: 'approved',
  xp: 0,
  sp: 0,
  noix: 0,
  isAdmin: false,
  missions: [],
  log: [],
  cat: 0,
  open: null,
  adminTab: 'access',
  editingMissionId: null,
  adminUsers: [],
  pendingRequests: [],
  extras: {
    rules: [
      'Respetar la comunidad y validar las pruebas con claridad.',
      'Los rangos y recompensas pueden ajustarse según el progreso del sistema.'
    ],
    prizes: [
      'Título especial de cazador y prioridad en dinámicas del sistema.',
      'Recompensas en NOIX y puntos de habilidad por hitos.'
    ],
    games: [
      'Reto relámpago semanal: participa en la misión activa de comunidad.',
      'Evento especial del sistema: misiones de tiempo limitado con bonus.'
    ]
  }
};

if (DEMO) {
  S.isAdmin = true;
  S.missions = [
    { id: 1, cat: 0, name: 'Primer contacto', desc: 'Responde la encuesta de bienvenida.', xp: 50, sp: 0, noix: 0, state: 'disponible', active: true, maxPerUser: 1 },
    { id: 2, cat: 0, name: 'Señal en las sombras', desc: 'Comparte una publicación en tus historias.', xp: 30, sp: 1, noix: 0, state: 'disponible', active: true, maxPerUser: 1 },
    { id: 3, cat: 1, name: 'Cazador activo', desc: 'Interactúa con 3 publicaciones esta semana.', xp: 120, sp: 2, noix: 0, state: 'disponible', active: true, maxPerUser: 1 },
    { id: 4, cat: 2, name: '???', desc: 'Una misión oculta. Descúbrela.', xp: 200, sp: 3, noix: 0, state: 'bloqueada', active: true, maxPerUser: 1 },
    { id: 5, cat: 3, name: 'Noche de Halloween', desc: 'Evento de tiempo limitado.', xp: 300, sp: 2, noix: 0, state: 'disponible', active: true, maxPerUser: 1 },
    { id: 6, cat: 4, name: 'Marcado', desc: 'Hazte tu primer tatuaje en el estudio.', xp: 500, sp: 0, noix: 20, state: 'disponible', active: true, maxPerUser: 1 },
    { id: 7, cat: 5, name: 'Clan de sombras', desc: 'Trae a un amigo que acabe tatuándose.', xp: 400, sp: 5, noix: 0, state: 'disponible', active: true, maxPerUser: 1 }
  ];
  S.adminUsers = [
    { id: 'u-101', email: 'aspirante1@correo.com', username: 'Sombras01', access_status: 'pending', xp: 0, skill_points: 0, noix: 0, is_admin: false },
    { id: 'u-102', email: 'aspirante2@correo.com', username: 'Kael', access_status: 'pending', xp: 100, skill_points: 1, noix: 0, is_admin: false },
    { id: 'u-103', email: 'bloqueado@correo.com', username: 'Nyx', access_status: 'blocked', xp: 50, skill_points: 0, noix: 0, is_admin: false }
  ];
  S.pendingRequests = [
    { id: 'req-1', user_id: 'u-102', username: 'Kael', mission_id: 1, mission_title: 'Primer contacto', xp: 50, sp: 0, noix: 0, proof: 'Encuesta enviada', status: 'pending' }
  ];
}
