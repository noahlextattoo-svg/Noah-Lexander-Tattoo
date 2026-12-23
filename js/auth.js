/* ============ AUTENTICACIÓN Y CONTROL DE ACCESO ============ */
function isAdminEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return false;
  if (typeof ADMIN_EMAILS !== 'undefined' && Array.isArray(ADMIN_EMAILS)) {
    return ADMIN_EMAILS.includes(clean);
  }
  return false;
}

async function resolveAccess(sbClient, user, profile) {
  const status = String(profile?.access_status || profile?.status || 'pending')
    .trim()
    .toLowerCase();

  let isAdmin = profile?.is_admin === true || isAdminEmail(user?.email);

  // Si hay función RPC en Supabase para comprobar rol de admin, la consultamos como respaldo
  if (!isAdmin && sbClient && typeof sbClient.rpc === 'function') {
    try {
      const { data, error } = await sbClient.rpc('is_admin');
      if (!error && data === true) isAdmin = true;
    } catch (_) {
      // Ignoramos si la función RPC no existe en tu proyecto
    }
  }

  if (isAdmin) {
    return { allowed: true, isAdmin: true, status: 'approved' };
  }

  if (status === 'approved') {
    return { allowed: true, isAdmin: false, status: 'approved' };
  }

  return { allowed: false, isAdmin: false, status };
}
