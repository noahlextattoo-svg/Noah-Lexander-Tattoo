const editOpts = (S.adminUsers || []).map(u =>
      `<option value="${esc(u.id)}">${esc(u.username || u.email || u.id)}</option>`
    ).join('');
    const selectedUser = (S.adminUsers || []).find(u => String(u.id) === String(S.editUserId || (S.adminUsers?.[0]?.id || ''))) || null;

    body += `
      <div class="panel">
        <div class="tag">EDITAR PERFIL</div>
        <form id="editProfileForm">
          <label>Seleccionar perfil
            <select id="epUser">${editOpts}</select>
          </label>
          <label>Nombre de cazador (username)
            <input id="epName" type="text" value="${selectedUser ? esc(selectedUser.username || '') : ''}" placeholder="Escribe el nombre">
          </label>
          <div class="res" style="margin-top:10px">
            <label style="margin-top:0">Estado de acceso
              <select id="epStatus">
                <option value="approved" ${selectedUser && norm(selectedUser.access_status) === 'approved' ? 'selected' : ''}>APPROVED</option>
                <option value="pending" ${selectedUser && norm(selectedUser.access_status) === 'pending' ? 'selected' : ''}>PENDING</option>
                <option value="blocked" ${selectedUser && norm(selectedUser.access_status) === 'blocked' ? 'selected' : ''}>BLOCKED</option>
              </select>
            </label>
            <label style="margin-top:0">Rol admin
              <select id="epAdmin">
                <option value="false" ${selectedUser && !selectedUser.is_admin ? 'selected' : ''}>NO</option>
                <option value="true" ${selectedUser && selectedUser.is_admin ? 'selected' : ''}>SÍ (ADMIN)</option>
              </select>
            </label>
          </div>
          <button class="btn sm ok" type="submit" style="margin-top:14px">GUARDAR PERFIL</button>
        </form>
      </div>`;
