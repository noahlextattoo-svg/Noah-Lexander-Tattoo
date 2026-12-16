const status = u.access_status || 'pending';
const isApproved = status === 'approved';
const isBlocked = status === 'blocked';

const approveBtn = !isApproved
  ? `<button class="btn ok" data-acc-approve="${esc(u.id)}">ACEPTAR</button>`
  : '';

const blockBtn = !isBlocked
  ? `<button class="btn warn" data-acc-block="${esc(u.id)}">BLOQUEAR</button>`
  : `<button class="btn ok" data-acc-approve="${esc(u.id)}">DESBLOQUEAR</button>`;
