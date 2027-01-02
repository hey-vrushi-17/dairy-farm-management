const state = {
  user: null,
  page: 'dashboard',
  uiState: 'data'
};

const PAGE_TITLES = {
  dashboard: 'Dashboard',
  livestock: 'Livestock',
  milk: 'Milk Records',
  health: 'Health & Vaccinations',
  feed: 'Feed Records',
  breeding: 'Breeding & Calving',
  reminders: 'Reminders',
  sales: 'Milk Sales & Customers',
  expenses: 'Expenses & Income',
  reports: 'Reports',
  users: 'User Management',
  settings: 'Farm Settings'
};

const STATIC_SAMPLE_PAGES = {};

function showLogin() {
  document.getElementById('app-shell').hidden = true;
  document.getElementById('login-screen').hidden = false;
}

function showApp() {
  document.getElementById('login-screen').hidden = true;
  document.getElementById('app-shell').hidden = false;
  document.getElementById('role-badge').textContent = state.user.role;
  document.getElementById('user-name').textContent = `Signed in as ${state.user.fullName}`;

  document.querySelectorAll('.nav-item[data-roles]').forEach((btn) => {
    const allowed = btn.getAttribute('data-roles').split(',');
    btn.hidden = !allowed.includes(state.user.role);
  });
}

async function fetchProtected(endpoint) {
  const res = await fetch(endpoint, { credentials: 'same-origin' });
  const data = await res.json();
  if (res.status === 401) {
    state.user = null;
    showLogin();
    throw new Error(data.error || 'Please sign in.');
  }
  if (!res.ok) {
    throw new Error(data.error || 'Request failed.');
  }
  return data;
}

async function renderPage() {
  if (!state.user) return showLogin();

  document.getElementById('page-title').textContent = PAGE_TITLES[state.page] || 'Dashboard';
  document.querySelectorAll('.nav-item, .bottom-item').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-page') === state.page);
  });

  const container = document.getElementById('page-content');
  if (state.uiState === 'loading') {
    container.innerHTML = `<div class="state-box"><p><strong>Loading ${PAGE_TITLES[state.page]}...</strong></p></div>`;
    return;
  }
  if (state.uiState === 'empty') {
    container.innerHTML = `<div class="state-box"><p><strong>No records yet</strong></p></div>`;
    return;
  }
  if (state.uiState === 'error') {
    container.innerHTML = `<div class="state-box error"><p><strong>Unable to load ${PAGE_TITLES[state.page]}</strong></p></div>`;
    return;
  }

  try {
    if (state.page === 'dashboard') {
      const d = await fetchProtected('/api/dashboard');
      container.innerHTML = `
        <div class="stats-grid">
          <div class="card"><div class="muted small">Today's Milk</div><div class="stat-value">${d.todaysMilk}</div></div>
          <div class="card"><div class="muted small">Active Herd</div><div class="stat-value">${d.activeHerd}</div></div>
          <div class="card"><div class="muted small">Upcoming Reminders</div><div class="stat-value">${d.upcomingReminders}</div></div>
          ${d.outstandingBalance !== null ? `<div class="card"><div class="muted small">Outstanding Balance</div><div class="stat-value">${d.outstandingBalance}</div></div>` : ''}
        </div>
        <div class="card" style="margin-bottom:1rem;">
          <h3>Animals by Status</h3>
          ${Object.keys(d.animalsByStatus || {}).length ? Object.entries(d.animalsByStatus).map(([st, cnt]) => `<span class="badge" style="margin-right:0.5rem;margin-bottom:0.25rem;">${st}: ${cnt}</span>`).join('') : '<p class="muted small">No active animals.</p>'}
        </div>
        <div class="card">
          <h3>Upcoming Health Follow-ups</h3>
          ${d.upcomingFollowUps && d.upcomingFollowUps.length ? d.upcomingFollowUps.map((f) => `<p class="small"><strong>${f.animalTag}</strong>: ${f.issue} &mdash; Due ${f.followUpDate}</p>`).join('') : '<p class="muted small">No upcoming health follow-ups.</p>'}
        </div>
        <div class="card" style="margin-top:1rem;">
          <h3>Upcoming Expected Calvings</h3>
          ${d.upcomingCalvings && d.upcomingCalvings.length ? d.upcomingCalvings.map((c) => `<p class="small"><strong>${c.animalTag}</strong> &mdash; Expected ${c.expectedCalvingDate}</p>`).join('') : '<p class="muted small">No upcoming expected calvings.</p>'}
        </div>
        <div class="card" style="margin-top:1rem;">
          <h3>Recent Activity</h3>
          ${d.recentActivity && d.recentActivity.length ? d.recentActivity.map((a) => `<p class="small"><strong>${a.date}</strong>: ${a.text}</p>`).join('') : '<p class="muted small">No recent activity recorded.</p>'}
        </div>
        <div class="card" style="margin-top:1rem;">
          <h3>All Management Modules</h3>
          <div class="toolbar" style="margin-bottom:0;">
            ${Object.entries(PAGE_TITLES).filter(([k]) => k !== 'dashboard').map(([k, label]) => {
              const navBtn = document.querySelector(`.nav-item[data-page="${k}"]`);
              if (navBtn && navBtn.hidden) return '';
              return `<button class="btn btn-secondary small dash-jump" data-page="${k}">${label}</button>`;
            }).join('')}
          </div>
        </div>
      `;
      container.querySelectorAll('.dash-jump').forEach((b) => {
        b.onclick = () => { state.page = b.dataset.page; renderPage(); };
      });
      return;
    }

    if (state.page === 'livestock') {
      await renderLivestockPage(container);
      return;
    }

    if (state.page === 'milk') {
      await renderMilkPage(container);
      return;
    }

    if (state.page === 'health') {
      await renderHealthPage(container);
      return;
    }

    if (state.page === 'feed') {
      await renderFeedPage(container);
      return;
    }

    if (state.page === 'breeding') {
      await renderBreedingPage(container);
      return;
    }

    if (state.page === 'reminders') {
      await renderRemindersPage(container);
      return;
    }

    if (state.page === 'sales') {
      await renderSalesPage(container);
      return;
    }

    if (state.page === 'expenses') {
      await renderExpensesPage(container);
      return;
    }

    if (state.page === 'reports') {
      await renderReportsPage(container);
      return;
    }

    if (state.page === 'users') {
      await renderUsersPage(container);
      return;
    }

    if (state.page === 'settings') {
      await renderSettingsPage(container);
      return;
    }

    container.innerHTML = STATIC_SAMPLE_PAGES[state.page]();
  } catch (err) {
    container.innerHTML = `<div class="state-box error"><p><strong>${err.message}</strong></p></div>`;
  }
}

async function renderLivestockPage(container, search = '', includeInactive = false, flash = null, species = '', status = '') {
  const canEdit = state.user.role === 'owner' || state.user.role === 'manager';
  const params = new URLSearchParams({ q: search, includeInactive, species, status });
  const data = await fetchProtected(`/api/livestock?${params.toString()}`);

  container.innerHTML = `
    ${flash ? `<div class="state-box ${flash.type}" style="padding:0.75rem;margin-bottom:1rem;">${flash.text}</div>` : ''}
    <div class="toolbar">
      <input id="herd-search" type="search" value="${search}" placeholder="Search by tag, name, species, or breed..." />
      <select id="herd-species" class="role-select">
        <option value="">All species</option>
        ${['cow', 'buffalo', 'goat', 'other'].map((sp) => `<option value="${sp}" ${species === sp ? 'selected' : ''}>${sp}</option>`).join('')}
      </select>
      <select id="herd-status" class="role-select">
        <option value="">All statuses</option>
        ${['lactating', 'dry', 'pregnant', 'calf', 'sold', 'deceased'].map((st) => `<option value="${st}" ${status === st ? 'selected' : ''}>${st}</option>`).join('')}
      </select>
      <label class="small"><input id="herd-inactive" type="checkbox" ${includeInactive ? 'checked' : ''} /> Show inactive</label>
      <button id="herd-reset" class="btn btn-secondary small">Reset</button>
      ${canEdit ? `<button id="add-animal-btn" class="btn btn-primary">+ Add Animal</button>` : ''}
    </div>
    <div id="animal-form-wrap" hidden></div>
    <div class="card">
      <div class="table-wrap">
        <table>
          <thead><tr><th>Tag ID</th><th>Name</th><th>Species / Breed</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            ${data.animals.length === 0 ? '<tr><td colspan="5" class="muted">No animals found.</td></tr>' : data.animals.map((a) => `
              <tr>
                <td><strong>${a.tagNumber}</strong></td>
                <td>${a.name || '&mdash;'}</td>
                <td style="text-transform:capitalize;">${a.species || 'cow'}${a.breed ? ' (' + a.breed + ')' : ''}</td>
                <td><span class="badge ${a.isActive ? '' : 'inactive'}">${a.isActive ? a.status : 'Inactive (' + a.status + ')'}</span></td>
                <td>
                  <button class="btn btn-secondary small view-animal" data-id="${a.id}">Profile</button>
                  ${canEdit ? `<button class="btn btn-secondary small edit-animal" data-id="${a.id}">Edit</button>` : ''}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  const applyHerdFilters = () => renderLivestockPage(
    container,
    document.getElementById('herd-search').value,
    document.getElementById('herd-inactive').checked,
    null,
    document.getElementById('herd-species').value,
    document.getElementById('herd-status').value
  );
  ['herd-search', 'herd-species', 'herd-status', 'herd-inactive'].forEach((id) => {
    document.getElementById(id).addEventListener('change', applyHerdFilters);
  });
  document.getElementById('herd-reset').onclick = () => renderLivestockPage(container);

  if (canEdit) {
    document.getElementById('add-animal-btn').addEventListener('click', () => {
      showAnimalForm(container, null, search, includeInactive);
    });
    container.querySelectorAll('.edit-animal').forEach((btn) => {
      btn.addEventListener('click', () => {
        const animal = data.animals.find((a) => a.id === btn.dataset.id);
        showAnimalForm(container, animal, search, includeInactive);
      });
    });
  }

  container.querySelectorAll('.view-animal').forEach((btn) => {
    btn.addEventListener('click', () => renderAnimalProfile(container, btn.dataset.id, search, includeInactive));
  });
}

function showAnimalForm(container, animal, search, includeInactive) {
  const wrap = document.getElementById('animal-form-wrap');
  wrap.hidden = false;
  wrap.innerHTML = `
    <form id="animal-form" class="card" style="margin-bottom:1rem;">
      <h3>${animal ? 'Edit Animal: ' + animal.tagNumber : 'Add New Animal'}</h3>
      <div class="form-grid">
        <div><label>Tag Number *</label><input name="tagNumber" required value="${animal ? animal.tagNumber : ''}" /></div>
        <div><label>Name</label><input name="name" value="${animal ? animal.name : ''}" /></div>
        <div><label>Species *</label>
          <select name="species">
            ${['cow', 'buffalo', 'goat', 'other'].map((sp) => `<option value="${sp}" ${animal?.species === sp ? 'selected' : ''}>${sp}</option>`).join('')}
          </select>
        </div>
        <div><label>Breed</label><input name="breed" value="${animal ? animal.breed : ''}" /></div>
        <div><label>Sex *</label>
          <select name="sex">
            <option value="female" ${animal?.sex === 'female' ? 'selected' : ''}>Female</option>
            <option value="male" ${animal?.sex === 'male' ? 'selected' : ''}>Male</option>
          </select>
        </div>
        <div><label>Date of Birth</label><input name="birthDate" type="date" value="${animal ? animal.birthDate : ''}" /></div>
        <div><label>Status *</label>
          <select name="status">
            ${['lactating', 'dry', 'pregnant', 'calf', 'sold', 'deceased'].map((s) =>
              `<option value="${s}" ${animal?.status === s ? 'selected' : ''}>${s}</option>`
            ).join('')}
          </select>
        </div>
      </div>
      <div style="margin-top:0.75rem;"><label class="small">Notes</label><textarea name="notes" rows="2" style="width:100%;padding:0.5rem;border:1px solid var(--border);border-radius:6px;">${animal ? animal.notes : ''}</textarea></div>
      <div id="animal-form-err" class="state-box error" hidden style="margin-top:0.75rem;padding:0.6rem;"></div>
      <div class="toolbar" style="margin-top:0.85rem;margin-bottom:0;">
        <button type="submit" class="btn btn-primary">${animal ? 'Save Changes' : 'Add Animal'}</button>
        <button type="button" id="cancel-animal-form" class="btn btn-secondary">Cancel</button>
        ${animal && animal.isActive ? `<button type="button" id="deactivate-animal" class="btn btn-secondary">Mark Inactive</button>` : ''}
      </div>
    </form>
  `;

  document.getElementById('cancel-animal-form').addEventListener('click', () => { wrap.hidden = true; });

  if (animal && animal.isActive) {
    document.getElementById('deactivate-animal').addEventListener('click', async () => {
      await fetch(`/api/livestock/${animal.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ isActive: false })
      });
      renderLivestockPage(container, search, includeInactive, { type: 'success', text: `${animal.tagNumber} marked inactive (history preserved).` });
    });
  }

  document.getElementById('animal-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = Object.fromEntries(fd.entries());
    const res = await fetch(animal ? `/api/livestock/${animal.id}` : '/api/livestock', {
      method: animal ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(payload)
    });
    const out = await res.json();
    if (!res.ok) {
      const err = document.getElementById('animal-form-err');
      err.textContent = out.error || 'Could not save animal.';
      err.hidden = false;
      return;
    }
    renderLivestockPage(container, search, includeInactive, {
      type: 'success',
      text: animal ? `Updated ${out.animal.tagNumber}.` : `Added ${out.animal.tagNumber}.`
    });
  });
}

async function renderAnimalProfile(container, id, search, includeInactive) {
  const { animal, history } = await fetchProtected(`/api/livestock/${id}`);
  const canEdit = state.user.role === 'owner' || state.user.role === 'manager';
  container.innerHTML = `
    <div class="toolbar">
      <button id="back-to-herd" class="btn btn-secondary">&larr; Back to Livestock</button>
      <button id="prof-add-milk" class="btn btn-primary">+ Log Milk</button>
      ${canEdit ? `<button id="prof-add-health" class="btn btn-secondary">+ Add Health</button>` : ''}
      <button id="prof-add-feed" class="btn btn-secondary">+ Log Feed</button>
    </div>
    <div id="prof-quick-form" hidden></div>
    <div class="card" style="margin-bottom:1rem;">
      <h2>${animal.tagNumber} ${animal.name ? '— ' + animal.name : ''}</h2>
      <p class="muted">Species: ${animal.species || 'cow'} &bull; Breed: ${animal.breed || 'N/A'} &bull; Sex: ${animal.sex} &bull; DOB: ${animal.birthDate || 'N/A'} &bull; Status: <strong>${animal.status}</strong></p>
      ${animal.notes ? `<p><strong>Notes:</strong> ${animal.notes}</p>` : ''}
    </div>
    <div class="stats-grid">
      <div class="card"><h3>Milk Production</h3>${history.milk.length ? history.milk.map((m) => `<p class="small">${m.date} (${m.session}): <strong>${m.qty}</strong></p>`).join('') : '<p class="muted small">No milk records.</p>'}</div>
      <div class="card"><h3>Health History</h3>${history.health.length ? history.health.map((h) => `<p class="small">${h.date} (${h.type}): ${h.notes}</p>`).join('') : '<p class="muted small">No health records.</p>'}</div>
      <div class="card"><h3>Breeding &amp; Calving</h3>${history.breeding.length ? history.breeding.map((b) => `<p class="small">${b.date} (${b.status}): ${b.notes}</p>`).join('') : '<p class="muted small">No breeding records.</p>'}</div>
      <div class="card"><h3>Feed History</h3>${history.feed && history.feed.length ? history.feed.map((f) => `<p class="small">${f.date}: <strong>${f.feedType}</strong> (${f.quantity} ${f.unit || 'kg'})</p>`).join('') : '<p class="muted small">No feed records.</p>'}</div>
    </div>
  `;
  document.getElementById('back-to-herd').addEventListener('click', () => renderLivestockPage(container, search, includeInactive));
  document.getElementById('prof-add-milk').onclick = () => { state.page = 'milk'; renderPage(); };
  document.getElementById('prof-add-feed').onclick = () => { state.page = 'feed'; renderPage(); };
  if (canEdit) {
    document.getElementById('prof-add-health').onclick = () => { state.page = 'health'; renderPage(); };
  }
}

async function renderMilkPage(container, filters = { from: '', to: '', session: '', q: '' }, flash = null) {
  const params = new URLSearchParams(filters);
  const [milkData, herdData] = await Promise.all([
    fetchProtected(`/api/milk?${params.toString()}`),
    fetchProtected('/api/livestock?includeInactive=false')
  ]);

  const today = new Date().toISOString().slice(0, 10);
  container.innerHTML = `
    ${flash ? `<div class="state-box ${flash.type}" style="padding:0.75rem;margin-bottom:1rem;">${flash.text}</div>` : ''}
    <div class="stats-grid">
      <div class="card"><div class="muted small">Today's Total</div><div class="stat-value">${milkData.todayLiters} ${milkData.unit}</div></div>
      <div class="card"><div class="muted small">Date-Range / Filtered Total</div><div class="stat-value">${milkData.totalLiters} ${milkData.unit}</div></div>
      <div class="card"><div class="muted small">Records Shown</div><div class="stat-value">${milkData.logs.length}</div></div>
    </div>

    <form id="milk-form" class="card" style="margin-bottom:1rem;">
      <h3>Record Daily Milk</h3>
      <div class="form-grid">
        <div><label>Date *</label><input name="date" type="date" required value="${today}" /></div>
        <div><label>Session *</label>
          <select name="session" required>
            <option value="morning">Morning</option>
            <option value="evening">Evening</option>
          </select>
        </div>
        <div><label>Animal or Group *</label>
          <select name="animalId" required>
            <option value="">Select animal or group</option>
            <option value="group:Herd Bulk">Group: Herd Bulk</option>
            <option value="group:Lactating Group">Group: Lactating Group</option>
            ${herdData.animals.map((a) => `<option value="${a.id}">${a.tagNumber} ${a.name ? '(' + a.name + ')' : ''}</option>`).join('')}
          </select>
        </div>
        <div><label>Quantity (${milkData.unit}) *</label><input name="quantity" type="number" step="0.1" min="0.1" required placeholder="e.g., 12.5" /></div>
      </div>
      <div style="margin-top:0.75rem;"><label class="small">Notes (optional)</label><input name="notes" type="text" placeholder="Optional milking notes" style="width:100%;padding:0.5rem;border:1px solid var(--border);border-radius:6px;" /></div>
      <div id="milk-form-err" class="state-box error" hidden style="margin-top:0.75rem;padding:0.6rem;"></div>
      <button type="submit" class="btn btn-primary" style="margin-top:0.85rem;">Save Milk Record</button>
    </form>

    <div class="toolbar">
      <input id="milk-q" type="search" value="${filters.q}" placeholder="Search animal tag or notes..." />
      <input id="milk-from" type="date" value="${filters.from}" title="From date" />
      <input id="milk-to" type="date" value="${filters.to}" title="To date" />
      <select id="milk-session" class="role-select">
        <option value="">All sessions</option>
        <option value="morning" ${filters.session === 'morning' ? 'selected' : ''}>Morning</option>
        <option value="evening" ${filters.session === 'evening' ? 'selected' : ''}>Evening</option>
      </select>
      <button id="milk-reset" class="btn btn-secondary small">Reset</button>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table>
          <thead><tr><th>Date</th><th>Session</th><th>Animal</th><th>Quantity</th><th>Notes</th></tr></thead>
          <tbody>
            ${milkData.logs.length === 0 ? '<tr><td colspan="5" class="muted">No milk records match your filter.</td></tr>' : milkData.logs.map((m) => `
              <tr>
                <td>${m.date}</td>
                <td style="text-transform:capitalize;">${m.session}</td>
                <td><strong>${m.animalTag}</strong> ${m.animalName ? '(' + m.animalName + ')' : ''}</td>
                <td>${m.quantity} ${milkData.unit}</td>
                <td>${m.notes || '&mdash;'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  const applyFilters = () => renderMilkPage(container, {
    q: document.getElementById('milk-q').value,
    from: document.getElementById('milk-from').value,
    to: document.getElementById('milk-to').value,
    session: document.getElementById('milk-session').value
  });

  ['milk-q', 'milk-from', 'milk-to', 'milk-session'].forEach((id) => {
    document.getElementById(id).addEventListener('change', applyFilters);
  });
  document.getElementById('milk-reset').onclick = () => renderMilkPage(container);

  document.getElementById('milk-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    const res = await fetch('/api/milk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(payload)
    });
    const out = await res.json();
    if (!res.ok) {
      const err = document.getElementById('milk-form-err');
      err.textContent = out.error || 'Could not save milk record.';
      err.hidden = false;
      return;
    }
    renderMilkPage(container, filters, { type: 'success', text: `Saved ${out.log.quantity} ${milkData.unit} for ${out.log.date} (${out.log.session}).` });
  });
}

async function renderHealthPage(container, q = '', flash = null) {
  const canEdit = state.user.role === 'owner' || state.user.role === 'manager';
  const [data, herd] = await Promise.all([
    fetchProtected(`/api/health?q=${encodeURIComponent(q)}`),
    fetchProtected('/api/livestock?includeInactive=false')
  ]);

  container.innerHTML = `
    ${flash ? `<div class="state-box ${flash.type}" style="padding:0.75rem;margin-bottom:1rem;">${flash.text}</div>` : ''}
    <div class="card" style="margin-bottom:1rem;background:#fff8e6;border-color:#f0d58c;">
      <p class="small" style="margin:0;"><strong>Disclaimer:</strong> These records are for farm tracking only and do not substitute for professional veterinary advice.</p>
    </div>
    ${data.upcoming.length ? `<div class="card" style="margin-bottom:1rem;"><strong>Upcoming Follow-ups:</strong> ${data.upcoming.map((u) => `${u.animalTag} (${u.issue} on ${u.followUpDate})`).join(' &bull; ')}</div>` : ''}
    <div class="toolbar">
      <input id="health-q" type="search" value="${q}" placeholder="Search animal tag, issue, or treatment..." />
      <button id="health-reset" class="btn btn-secondary small">Reset</button>
      ${canEdit ? `<button id="add-health-btn" class="btn btn-primary">+ Add Health Record</button>` : ''}
    </div>
    <div id="health-form-wrap" hidden></div>
    <div class="card"><div class="table-wrap"><table>
      <thead><tr><th>Date</th><th>Animal</th><th>Issue &amp; Symptoms</th><th>Treatment / Medicine</th><th>Vet</th><th>Follow-up</th><th>Outcome</th><th>Notes</th>${canEdit ? '<th></th>' : ''}</tr></thead>
      <tbody>${data.records.map((r) => `
        <tr>
          <td>${r.date}</td><td><strong>${r.animalTag}</strong></td><td>${r.issue}${r.symptoms ? '<br><span class="muted small">' + r.symptoms + '</span>' : ''}</td>
          <td>${r.treatment || '&mdash;'} ${r.medicine ? '(' + r.medicine + ')' : ''}</td>
          <td>${r.vet || '&mdash;'}</td><td>${r.followUpDate || '&mdash;'}</td><td>${r.outcome}</td><td>${r.notes || '&mdash;'}</td>
          ${canEdit ? `<td><button class="btn btn-secondary small edit-health" data-id="${r.id}">Edit</button></td>` : ''}
        </tr>`).join('')}
      </tbody>
    </table></div></div>
  `;

  document.getElementById('health-q').addEventListener('change', (e) => renderHealthPage(container, e.target.value));
  document.getElementById('health-reset').onclick = () => renderHealthPage(container);
  if (canEdit) {
    const openForm = (rec) => {
      const wrap = document.getElementById('health-form-wrap');
      wrap.hidden = false;
      wrap.innerHTML = `<form id="health-form" class="card" style="margin-bottom:1rem;"><h3>${rec ? 'Edit Health Record' : 'Add Health Record'}</h3>
        <div class="form-grid">
          <div><label>Animal *</label><select name="animalId" required>${herd.animals.map((a) => `<option value="${a.id}" ${rec?.animalId === a.id ? 'selected' : ''}>${a.tagNumber}</option>`).join('')}</select></div>
          <div><label>Date *</label><input name="date" type="date" required value="${rec ? rec.date : new Date().toISOString().slice(0, 10)}" /></div>
          <div><label>Issue *</label><input name="issue" required value="${rec ? rec.issue : ''}" /></div>
          <div><label>Symptoms</label><input name="symptoms" value="${rec ? (rec.symptoms || '') : ''}" /></div>
          <div><label>Treatment</label><input name="treatment" value="${rec ? rec.treatment : ''}" /></div>
          <div><label>Medicine</label><input name="medicine" value="${rec ? rec.medicine : ''}" /></div>
          <div><label>Veterinarian</label><input name="vet" value="${rec ? rec.vet : ''}" /></div>
          <div><label>Follow-up Date</label><input name="followUpDate" type="date" value="${rec ? rec.followUpDate : ''}" /></div>
          <div><label>Outcome</label><select name="outcome">${['ongoing', 'monitoring', 'recovered'].map((o) => `<option value="${o}" ${rec?.outcome === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
          <div><label>Notes</label><input name="notes" value="${rec ? (rec.notes || '') : ''}" /></div>
        </div>
        <div id="health-err" class="state-box error" hidden style="margin-top:0.75rem;padding:0.6rem;"></div>
        <div class="toolbar" style="margin-top:0.85rem;margin-bottom:0;"><button type="submit" class="btn btn-primary">Save</button><button type="button" id="cancel-health" class="btn btn-secondary">Cancel</button></div>
      </form>`;
      document.getElementById('cancel-health').onclick = () => { wrap.hidden = true; };
      document.getElementById('health-form').onsubmit = async (ev) => {
        ev.preventDefault();
        const res = await fetch(rec ? `/api/health/${rec.id}` : '/api/health', {
          method: rec ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
          body: JSON.stringify(Object.fromEntries(new FormData(ev.target).entries()))
        });
        const out = await res.json();
        if (!res.ok) { const err = document.getElementById('health-err'); err.textContent = out.error; err.hidden = false; return; }
        renderHealthPage(container, q, { type: 'success', text: 'Health record saved.' });
      };
    };
    document.getElementById('add-health-btn').onclick = () => openForm(null);
    container.querySelectorAll('.edit-health').forEach((b) => { b.onclick = () => openForm(data.records.find((r) => r.id === b.dataset.id)); });
  }
}

async function renderFeedPage(container, filters = { q: '', from: '', to: '' }, flash = null) {
  const params = new URLSearchParams(filters);
  const data = await fetchProtected(`/api/feed?${params.toString()}`);
  container.innerHTML = `
    ${flash ? `<div class="state-box ${flash.type}" style="padding:0.75rem;margin-bottom:1rem;">${flash.text}</div>` : ''}
    <div class="stats-grid"><div class="card"><div class="muted small">Filtered Feed Total</div><div class="stat-value">${data.totalQuantity}</div></div></div>
    <div class="toolbar">
      <input id="feed-q" type="search" value="${filters.q}" placeholder="Search animal/group or feed type..." />
      <input id="feed-from" type="date" value="${filters.from}" />
      <input id="feed-to" type="date" value="${filters.to}" />
      <button id="add-feed-btn" class="btn btn-primary">+ Log Feed</button>
    </div>
    <div id="feed-form-wrap" hidden></div>
    <div class="card"><div class="table-wrap"><table>
      <thead><tr><th>Date</th><th>Animal / Group</th><th>Feed Type</th><th>Quantity</th><th>Notes</th><th></th></tr></thead>
      <tbody>${data.records.map((r) => `<tr><td>${r.date}</td><td><strong>${r.target}</strong></td><td>${r.feedType}</td><td>${r.quantity} ${r.unit || 'kg'}</td><td>${r.notes || '&mdash;'}</td><td><button class="btn btn-secondary small edit-feed" data-id="${r.id}">Edit</button></td></tr>`).join('')}</tbody>
    </table></div></div>
  `;
  const apply = () => renderFeedPage(container, { q: document.getElementById('feed-q').value, from: document.getElementById('feed-from').value, to: document.getElementById('feed-to').value });
  ['feed-q', 'feed-from', 'feed-to'].forEach((id) => { document.getElementById(id).onchange = apply; });
  const openForm = (rec) => {
    const wrap = document.getElementById('feed-form-wrap');
    wrap.hidden = false;
    wrap.innerHTML = `<form id="feed-form" class="card" style="margin-bottom:1rem;"><h3>${rec ? 'Edit Feed Record' : 'Log Feed'}</h3>
      <div class="form-grid">
        <div><label>Date *</label><input name="date" type="date" required value="${rec ? rec.date : new Date().toISOString().slice(0, 10)}" /></div>
        <div><label>Animal or Group *</label><input name="target" required placeholder="e.g., Lactating Group or COW-101" value="${rec ? rec.target : ''}" /></div>
        <div><label>Feed Type *</label><input name="feedType" required placeholder="e.g., Green Fodder" value="${rec ? rec.feedType : ''}" /></div>
        <div><label>Quantity *</label><input name="quantity" type="number" step="0.5" min="0.5" required value="${rec ? rec.quantity : ''}" /></div>
        <div><label>Unit *</label><select name="unit">${['kg', 'bales', 'L'].map((u) => `<option value="${u}" ${rec?.unit === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
        <div><label>Notes</label><input name="notes" value="${rec ? rec.notes : ''}" /></div>
      </div>
      <div id="feed-err" class="state-box error" hidden style="margin-top:0.75rem;padding:0.6rem;"></div>
      <div class="toolbar" style="margin-top:0.85rem;margin-bottom:0;"><button type="submit" class="btn btn-primary">Save</button><button type="button" id="cancel-feed" class="btn btn-secondary">Cancel</button></div>
    </form>`;
    document.getElementById('cancel-feed').onclick = () => { wrap.hidden = true; };
    document.getElementById('feed-form').onsubmit = async (ev) => {
      ev.preventDefault();
      const res = await fetch(rec ? `/api/feed/${rec.id}` : '/api/feed', {
        method: rec ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
        body: JSON.stringify(Object.fromEntries(new FormData(ev.target).entries()))
      });
      const out = await res.json();
      if (!res.ok) { const err = document.getElementById('feed-err'); err.textContent = out.error; err.hidden = false; return; }
      renderFeedPage(container, filters, { type: 'success', text: 'Feed record saved.' });
    };
  };
  document.getElementById('add-feed-btn').onclick = () => openForm(null);
  container.querySelectorAll('.edit-feed').forEach((b) => { b.onclick = () => openForm(data.records.find((r) => r.id === b.dataset.id)); });
}

async function renderBreedingPage(container, q = '', flash = null) {
  const canEdit = state.user.role === 'owner' || state.user.role === 'manager';
  const [data, herd] = await Promise.all([
    fetchProtected(`/api/breeding?q=${encodeURIComponent(q)}`),
    fetchProtected('/api/livestock?includeInactive=false')
  ]);

  container.innerHTML = `
    ${flash ? `<div class="state-box ${flash.type}" style="padding:0.75rem;margin-bottom:1rem;">${flash.text}</div>` : ''}
    ${data.upcomingCalvings.length ? `<div class="card" style="margin-bottom:1rem;"><strong>Upcoming Calvings:</strong> ${data.upcomingCalvings.map((c) => `${c.animalTag} (Expected: ${c.expectedCalvingDate})`).join(' &bull; ')}</div>` : ''}
    <div class="toolbar">
      <input id="breed-q" type="search" value="${q}" placeholder="Search animal tag, sire, or outcome..." />
      ${canEdit ? `<button id="add-breed-btn" class="btn btn-primary">+ Add Breeding / Calving</button>` : ''}
    </div>
    <div id="breed-form-wrap" hidden></div>
    <div class="card"><div class="table-wrap"><table>
      <thead><tr><th>Animal</th><th>Service Date</th><th>Method / Sire</th><th>Outcome</th><th>Expected Calving</th><th>Actual / Calf</th>${canEdit ? '<th></th>' : ''}</tr></thead>
      <tbody>${data.records.map((r) => `
        <tr>
          <td><strong>${r.animalTag}</strong></td><td>${r.serviceDate}</td><td>${r.method} (${r.sire || '&mdash;'})</td>
          <td>${r.outcome}</td><td>${r.expectedCalvingDate || '&mdash;'}</td>
          <td>${r.actualCalvingDate ? r.actualCalvingDate + ' ' + (r.calfDetails || '') : '&mdash;'}</td>
          ${canEdit ? `<td><button class="btn btn-secondary small edit-breed" data-id="${r.id}">Edit</button></td>` : ''}
        </tr>`).join('')}
      </tbody>
    </table></div></div>
  `;

  document.getElementById('breed-q').addEventListener('change', (e) => renderBreedingPage(container, e.target.value));
  if (canEdit) {
    const openForm = (rec) => {
      const wrap = document.getElementById('breed-form-wrap');
      wrap.hidden = false;
      wrap.innerHTML = `<form id="breed-form" class="card" style="margin-bottom:1rem;"><h3>${rec ? 'Edit Breeding / Calving' : 'Add Breeding / Calving'}</h3>
        <div class="form-grid">
          <div><label>Animal *</label><select name="animalId" required>${herd.animals.map((a) => `<option value="${a.id}" ${rec?.animalId === a.id ? 'selected' : ''}>${a.tagNumber}</option>`).join('')}</select></div>
          <div><label>Service Date *</label><input name="serviceDate" type="date" required value="${rec ? rec.serviceDate : new Date().toISOString().slice(0, 10)}" /></div>
          <div><label>Method *</label><select name="method">${['AI', 'Natural'].map((m) => `<option value="${m}" ${rec?.method === m ? 'selected' : ''}>${m}</option>`).join('')}</select></div>
          <div><label>Sire</label><input name="sire" value="${rec ? rec.sire : ''}" /></div>
          <div><label>Outcome / Pregnancy Check</label><select name="outcome">${['pending', 'pregnant', 'not_pregnant', 'calved'].map((o) => `<option value="${o}" ${rec?.outcome === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
          <div><label>Pregnancy Check Date</label><input name="pregnancyCheckDate" type="date" value="${rec ? (rec.pregnancyCheckDate || '') : ''}" /></div>
          <div><label>Expected Calving Date</label><input name="expectedCalvingDate" type="date" value="${rec ? rec.expectedCalvingDate : ''}" /></div>
          <div><label>Actual Calving Date</label><input name="actualCalvingDate" type="date" value="${rec ? rec.actualCalvingDate : ''}" /></div>
          <div><label>Calf Details</label><input name="calfDetails" placeholder="e.g., Female calf, 32 kg" value="${rec ? rec.calfDetails : ''}" /></div>
        </div>
        <div id="breed-err" class="state-box error" hidden style="margin-top:0.75rem;padding:0.6rem;"></div>
        <div class="toolbar" style="margin-top:0.85rem;margin-bottom:0;"><button type="submit" class="btn btn-primary">Save</button><button type="button" id="cancel-breed" class="btn btn-secondary">Cancel</button></div>
      </form>`;
      document.getElementById('cancel-breed').onclick = () => { wrap.hidden = true; };
      document.getElementById('breed-form').onsubmit = async (ev) => {
        ev.preventDefault();
        const res = await fetch(rec ? `/api/breeding/${rec.id}` : '/api/breeding', {
          method: rec ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
          body: JSON.stringify(Object.fromEntries(new FormData(ev.target).entries()))
        });
        const out = await res.json();
        if (!res.ok) { const err = document.getElementById('breed-err'); err.textContent = out.error; err.hidden = false; return; }
        renderBreedingPage(container, q, { type: 'success', text: 'Breeding/calving record saved.' });
      };
    };
    document.getElementById('add-breed-btn').onclick = () => openForm(null);
    container.querySelectorAll('.edit-breed').forEach((b) => { b.onclick = () => openForm(data.records.find((r) => r.id === b.dataset.id)); });
  }
}

async function renderSalesPage(container, filters = { from: '', to: '', customerId: '', paymentStatus: '' }, flash = null) {
  const params = new URLSearchParams(filters);
  const [salesData, custData] = await Promise.all([
    fetchProtected(`/api/sales?${params.toString()}`),
    fetchProtected('/api/customers')
  ]);

  container.innerHTML = `
    ${flash ? `<div class="state-box ${flash.type}" style="padding:0.75rem;margin-bottom:1rem;">${flash.text}</div>` : ''}
    <div class="stats-grid">
      <div class="card"><div class="muted small">Filtered Sales</div><div class="stat-value">${salesData.currency} ${salesData.totalSales}</div></div>
      <div class="card"><div class="muted small">Outstanding Balance</div><div class="stat-value">${salesData.currency} ${salesData.totalOutstanding}</div></div>
      <div class="card"><div class="muted small">Active Customers</div><div class="stat-value">${custData.customers.length}</div></div>
    </div>

    <div class="toolbar">
      <button id="new-sale-btn" class="btn btn-primary">+ Record Sale</button>
      <button id="new-cust-btn" class="btn btn-secondary">+ Add Customer</button>
    </div>
    <div id="sales-form-wrap" hidden></div>

    <div class="toolbar">
      <input id="sale-from" type="date" value="${filters.from}" />
      <input id="sale-to" type="date" value="${filters.to}" />
      <select id="sale-cust" class="role-select">
        <option value="">All customers</option>
        ${custData.customers.map((c) => `<option value="${c.id}" ${filters.customerId === c.id ? 'selected' : ''}>${c.fullName} (Due: ${c.outstanding})</option>`).join('')}
      </select>
      <select id="sale-status" class="role-select">
        <option value="">All statuses</option>
        ${['paid', 'partial', 'unpaid'].map((s) => `<option value="${s}" ${filters.paymentStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
      </select>
      <button id="sale-reset" class="btn btn-secondary small">Reset</button>
    </div>

    <div class="card"><div class="table-wrap"><table>
      <thead><tr><th>Date</th><th>Customer</th><th>Item</th><th>Qty &times; Price</th><th>Total</th><th>Balance</th><th>Status</th><th></th></tr></thead>
      <tbody>${salesData.sales.map((s) => `
        <tr>
          <td>${s.saleDate}</td><td><button class="btn btn-secondary small view-cust-hist" data-cid="${s.customerId}">${s.customerName}</button></td><td>${s.item}</td>
          <td>${s.quantity} &times; ${s.unitPrice}</td><td>${s.total}</td><td>${s.balance}</td>
          <td><span class="badge ${s.paymentStatus === 'paid' ? '' : 'inactive'}">${s.paymentStatus}</span></td>
          <td>${s.balance > 0 ? `<button class="btn btn-secondary small pay-sale" data-id="${s.id}" data-bal="${s.balance}">Record Payment</button>` : ''}</td>
        </tr>`).join('')}
      </tbody>
    </table></div></div>
  `;

  const apply = () => renderSalesPage(container, {
    from: document.getElementById('sale-from').value,
    to: document.getElementById('sale-to').value,
    customerId: document.getElementById('sale-cust').value,
    paymentStatus: document.getElementById('sale-status').value
  });
  ['sale-from', 'sale-to', 'sale-cust', 'sale-status'].forEach((id) => { document.getElementById(id).onchange = apply; });
  document.getElementById('sale-reset').onclick = () => renderSalesPage(container);

  document.getElementById('new-sale-btn').onclick = () => {
    const wrap = document.getElementById('sales-form-wrap');
    wrap.hidden = false;
    wrap.innerHTML = `<form id="sale-form" class="card" style="margin-bottom:1rem;"><h3>Record Sale</h3>
      <div class="form-grid">
        <div><label>Date *</label><input name="saleDate" type="date" required value="${new Date().toISOString().slice(0, 10)}" /></div>
        <div><label>Customer *</label><select name="customerId" required>${custData.customers.map((c) => `<option value="${c.id}">${c.fullName}</option>`).join('')}</select></div>
        <div><label>Item *</label><input name="item" required value="Fresh Cow Milk (L)" /></div>
        <div><label>Quantity *</label><input name="quantity" type="number" step="0.5" min="0.5" required /></div>
        <div><label>Unit Price (${salesData.currency}) *</label><input name="unitPrice" type="number" step="0.5" min="1" required /></div>
        <div><label>Paid Now (${salesData.currency})</label><input name="paidAmount" type="number" step="0.5" min="0" value="0" /></div>
      </div>
      <div id="sale-err" class="state-box error" hidden style="margin-top:0.75rem;padding:0.6rem;"></div>
      <div class="toolbar" style="margin-top:0.85rem;margin-bottom:0;"><button type="submit" class="btn btn-primary">Save Sale</button><button type="button" id="cancel-sale" class="btn btn-secondary">Cancel</button></div>
    </form>`;
    document.getElementById('cancel-sale').onclick = () => { wrap.hidden = true; };
    document.getElementById('sale-form').onsubmit = async (ev) => {
      ev.preventDefault();
      const res = await fetch('/api/sales', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(Object.fromEntries(new FormData(ev.target).entries())) });
      const out = await res.json();
      if (!res.ok) { const err = document.getElementById('sale-err'); err.textContent = out.error; err.hidden = false; return; }
      renderSalesPage(container, filters, { type: 'success', text: `Sale recorded (Total: ${salesData.currency} ${out.sale.total}).` });
    };
  };

  document.getElementById('new-cust-btn').onclick = () => {
    const wrap = document.getElementById('sales-form-wrap');
    wrap.hidden = false;
    wrap.innerHTML = `<form id="cust-form" class="card" style="margin-bottom:1rem;"><h3>Add Customer</h3>
      <div class="form-grid">
        <div><label>Full Name *</label><input name="fullName" required /></div>
        <div><label>Phone *</label><input name="phone" required /></div>
        <div><label>Delivery Area *</label><input name="deliveryArea" required /></div>
      </div>
      <div id="cust-err" class="state-box error" hidden style="margin-top:0.75rem;padding:0.6rem;"></div>
      <div class="toolbar" style="margin-top:0.85rem;margin-bottom:0;"><button type="submit" class="btn btn-primary">Save Customer</button><button type="button" id="cancel-cust" class="btn btn-secondary">Cancel</button></div>
    </form>`;
    document.getElementById('cancel-cust').onclick = () => { wrap.hidden = true; };
    document.getElementById('cust-form').onsubmit = async (ev) => {
      ev.preventDefault();
      const res = await fetch('/api/customers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(Object.fromEntries(new FormData(ev.target).entries())) });
      const out = await res.json();
      if (!res.ok) { const err = document.getElementById('cust-err'); err.textContent = out.error; err.hidden = false; return; }
      renderSalesPage(container, filters, { type: 'success', text: `Added customer ${out.customer.fullName}.` });
    };
  };

  container.querySelectorAll('.pay-sale').forEach((btn) => {
    btn.onclick = async () => {
      const amt = prompt(`Enter payment amount (Balance: ${salesData.currency} ${btn.dataset.bal}):`, btn.dataset.bal);
      if (!amt) return;
      const res = await fetch(`/api/sales/${btn.dataset.id}/pay`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ amount: Number(amt) }) });
      const out = await res.json();
      if (!res.ok) return renderSalesPage(container, filters, { type: 'error', text: out.error });
      renderSalesPage(container, filters, { type: 'success', text: `Payment recorded.` });
    };
  });

  container.querySelectorAll('.view-cust-hist').forEach((btn) => {
    btn.onclick = async () => {
      const data = await fetchProtected(`/api/customers/${btn.dataset.cid}`);
      container.innerHTML = `
        <div class="toolbar"><button id="back-sales" class="btn btn-secondary">&larr; Back to Sales</button></div>
        <div class="card" style="margin-bottom:1rem;">
          <h2>${data.customer.fullName}</h2>
          <p class="muted">Phone: ${data.customer.phone} &bull; Area: ${data.customer.deliveryArea}</p>
        </div>
        <div class="stats-grid">
          <div class="card"><div class="muted small">Total Purchased</div><div class="stat-value">${data.currency} ${data.summary.totalPurchased}</div></div>
          <div class="card"><div class="muted small">Total Paid</div><div class="stat-value">${data.currency} ${data.summary.totalPaid}</div></div>
          <div class="card"><div class="muted small">Outstanding Balance</div><div class="stat-value">${data.currency} ${data.summary.outstanding}</div></div>
        </div>
        <div class="card"><div class="table-wrap"><table>
          <thead><tr><th>Date</th><th>Product</th><th>Qty &times; Price</th><th>Total</th><th>Paid</th><th>Balance</th><th>Status</th></tr></thead>
          <tbody>${data.history.map((h) => `<tr><td>${h.saleDate}</td><td>${h.item}</td><td>${h.quantity} &times; ${h.unitPrice}</td><td>${h.total}</td><td>${h.paidAmount}</td><td>${h.balance}</td><td><span class="badge ${h.paymentStatus === 'paid' ? '' : 'inactive'}">${h.paymentStatus}</span></td></tr>`).join('')}</tbody>
        </table></div></div>
      `;
      document.getElementById('back-sales').onclick = () => renderSalesPage(container, filters);
    };
  });
}

async function renderExpensesPage(container, filters = { from: '', to: '', category: '' }, flash = null) {
  const params = new URLSearchParams(filters);
  const data = await fetchProtected(`/api/expenses?${params.toString()}`);

  container.innerHTML = `
    ${flash ? `<div class="state-box ${flash.type}" style="padding:0.75rem;margin-bottom:1rem;">${flash.text}</div>` : ''}
    <div class="stats-grid"><div class="card"><div class="muted small">Filtered Expenses</div><div class="stat-value">${data.currency} ${data.totalExpenses}</div></div></div>
    <form id="exp-form" class="card" style="margin-bottom:1rem;"><h3>Record Expense</h3>
      <div class="form-grid">
        <div><label>Date *</label><input name="date" type="date" required value="${new Date().toISOString().slice(0, 10)}" /></div>
        <div><label>Category *</label><select name="category">${['Feed', 'Vet', 'Labor', 'Utilities', 'Equipment', 'Other'].map((c) => `<option value="${c}">${c}</option>`).join('')}</select></div>
        <div><label>Amount (${data.currency}) *</label><input name="amount" type="number" step="1" min="1" required /></div>
        <div><label>Payee</label><input name="payee" placeholder="Vendor or person paid" /></div>
        <div><label>Notes</label><input name="notes" /></div>
      </div>
      <div id="exp-err" class="state-box error" hidden style="margin-top:0.75rem;padding:0.6rem;"></div>
      <button type="submit" class="btn btn-primary" style="margin-top:0.85rem;">Save Expense</button>
    </form>
    <div class="toolbar">
      <input id="exp-from" type="date" value="${filters.from}" />
      <input id="exp-to" type="date" value="${filters.to}" />
      <select id="exp-cat" class="role-select">
        <option value="">All categories</option>
        ${['Feed', 'Vet', 'Labor', 'Utilities', 'Equipment', 'Other'].map((c) => `<option value="${c}" ${filters.category === c ? 'selected' : ''}>${c}</option>`).join('')}
      </select>
      <button id="exp-reset" class="btn btn-secondary small">Reset</button>
    </div>
    <div class="card"><div class="table-wrap"><table>
      <thead><tr><th>Date</th><th>Category</th><th>Payee</th><th>Amount</th><th>Notes</th></tr></thead>
      <tbody>${data.rows.map((r) => `<tr><td>${r.date}</td><td>${r.category}</td><td>${r.payee || '&mdash;'}</td><td>${data.currency} ${r.amount}</td><td>${r.notes || '&mdash;'}</td></tr>`).join('')}</tbody>
    </table></div></div>
  `;

  const apply = () => renderExpensesPage(container, { from: document.getElementById('exp-from').value, to: document.getElementById('exp-to').value, category: document.getElementById('exp-cat').value });
  ['exp-from', 'exp-to', 'exp-cat'].forEach((id) => { document.getElementById(id).onchange = apply; });
  document.getElementById('exp-reset').onclick = () => renderExpensesPage(container);
  document.getElementById('exp-form').onsubmit = async (ev) => {
    ev.preventDefault();
    const res = await fetch('/api/expenses', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(Object.fromEntries(new FormData(ev.target).entries())) });
    const out = await res.json();
    if (!res.ok) { const err = document.getElementById('exp-err'); err.textContent = out.error; err.hidden = false; return; }
    renderExpensesPage(container, filters, { type: 'success', text: `Expense saved.` });
  };
}

async function renderReportsPage(container, filters = { from: '', to: '' }) {
  const params = new URLSearchParams(filters);
  const r = await fetchProtected(`/api/reports?${params.toString()}`);

  const rangeLabel = (filters.from || filters.to)
    ? `${filters.from || 'Start'} to ${filters.to || 'Today'}`
    : 'All recorded dates';

  container.innerHTML = `
    <div class="toolbar">
      <input id="rep-from" type="date" value="${filters.from}" title="From date" />
      <input id="rep-to" type="date" value="${filters.to}" title="To date" />
      <button id="print-rep" class="btn btn-secondary">Print Report</button>
      <button id="export-rep" class="btn btn-primary">Export CSV</button>
    </div>
    <p class="muted small" style="margin-top:0;"><strong>Selected Date Range:</strong> ${rangeLabel} &bull; <strong>Calculation:</strong> All totals sum only saved records within the selected range (0 when no records exist).</p>

    <div class="stats-grid">
      <div class="card"><div class="muted small">Milk Production</div><div class="stat-value">${r.milk.total} ${r.unit}</div><div class="muted small">Sum of recorded milk logs</div></div>
      <div class="card"><div class="muted small">Total Sales</div><div class="stat-value">${r.currency} ${r.sales.total}</div><div class="muted small">Outstanding: ${r.currency} ${r.sales.outstanding}</div></div>
      <div class="card"><div class="muted small">Income vs Expenses</div><div class="stat-value">${r.currency} ${r.finance.net}</div><div class="muted small">Collected ${r.finance.income} &minus; Expenses ${r.finance.expenses}</div></div>
      <div class="card"><div class="muted small">Health &amp; Breeding</div><div class="stat-value">${r.health.upcomingCount + r.breeding.upcomingCalvingsCount}</div><div class="muted small">${r.health.upcomingCount} follow-ups &bull; ${r.breeding.upcomingCalvingsCount} calvings</div></div>
    </div>

    <div class="stats-grid">
      <div class="card">
        <h3>Milk by Day</h3>
        ${r.milk.byDay.length ? r.milk.byDay.map((d) => `<p class="small">${d.date}: <strong>${d.qty} ${r.unit}</strong></p>`).join('') : '<p class="muted small">No milk records in this date range.</p>'}
      </div>
      <div class="card">
        <h3>Milk by Animal</h3>
        ${r.milk.byAnimal.length ? r.milk.byAnimal.map((a) => `<p class="small">${a.animal}: <strong>${a.qty} ${r.unit}</strong></p>`).join('') : '<p class="muted small">No milk records in this date range.</p>'}
      </div>
    </div>
    <div class="card" style="margin-top:1rem;">
      <h3>Export Farm Records (CSV)</h3>
      <div class="toolbar" style="margin-bottom:0;">
        ${['animals', 'milk', 'health', 'breeding', 'sales', 'expenses'].map((t) => `<a class="btn btn-secondary small" href="/api/export?type=${t}" download="dairysphere-${t}.csv" style="text-decoration:none;">Export ${t}</a>`).join('')}
      </div>
    </div>
  `;

  const apply = () => renderReportsPage(container, { from: document.getElementById('rep-from').value, to: document.getElementById('rep-to').value });
  document.getElementById('rep-from').onchange = apply;
  document.getElementById('rep-to').onchange = apply;
  document.getElementById('print-rep').onclick = () => window.print();
  document.getElementById('export-rep').onclick = () => {
    const csv = [
      'Metric,Value',
      `Milk Total (${r.unit}),${r.milk.total}`,
      `Sales Total (${r.currency}),${r.sales.total}`,
      `Collected Income (${r.currency}),${r.finance.income}`,
      `Expenses (${r.currency}),${r.finance.expenses}`,
      `Net (${r.currency}),${r.finance.net}`,
      `Outstanding (${r.currency}),${r.sales.outstanding}`
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `dairysphere-report-${filters.from || 'all'}.csv`;
    a.click();
  };
}

async function renderUsersPage(container, filters = { q: '', role: '', status: '' }, flash = null) {
  const params = new URLSearchParams(filters);
  const data = await fetchProtected(`/api/users?${params.toString()}`);

  container.innerHTML = `
    ${flash ? `<div class="state-box ${flash.type}" style="padding:0.75rem;margin-bottom:1rem;">${flash.text}</div>` : ''}
    <div class="toolbar">
      <input id="usr-q" type="search" value="${filters.q}" placeholder="Search name, username, or phone..." />
      <select id="usr-role" class="role-select">
        <option value="">All roles</option>
        ${['owner', 'manager', 'staff'].map((r) => `<option value="${r}" ${filters.role === r ? 'selected' : ''}>${r}</option>`).join('')}
      </select>
      <select id="usr-status" class="role-select">
        <option value="">All statuses</option>
        <option value="active" ${filters.status === 'active' ? 'selected' : ''}>Active</option>
        <option value="inactive" ${filters.status === 'inactive' ? 'selected' : ''}>Inactive</option>
      </select>
      <button id="add-user-btn" class="btn btn-primary">+ Add User</button>
    </div>
    <div id="user-form-wrap" hidden></div>
    <div class="card"><div class="table-wrap"><table>
      <thead><tr><th>Name</th><th>Username</th><th>Phone</th><th>Role</th><th>Status</th><th>Added</th><th>Actions</th></tr></thead>
      <tbody>
        ${data.users.length === 0 ? '<tr><td colspan="7" class="muted">No users match your filter.</td></tr>' : data.users.map((u) => `
          <tr>
            <td><strong>${u.fullName}</strong></td><td>${u.username}</td><td>${u.phone}</td>
            <td><span class="badge">${u.role}</span></td>
            <td><span class="badge ${u.isActive ? '' : 'inactive'}">${u.isActive ? 'Active' : 'Inactive'}</span></td>
            <td>${u.createdAt.slice(0, 10)}</td>
            <td>
              <button class="btn btn-secondary small view-user" data-id="${u.id}">Profile</button>
              <button class="btn btn-secondary small edit-user" data-id="${u.id}">Edit</button>
            </td>
          </tr>`).join('')}
      </tbody>
    </table></div></div>
  `;

  const apply = () => renderUsersPage(container, {
    q: document.getElementById('usr-q').value,
    role: document.getElementById('usr-role').value,
    status: document.getElementById('usr-status').value
  });
  ['usr-q', 'usr-role', 'usr-status'].forEach((id) => { document.getElementById(id).onchange = apply; });

  const openForm = (u) => {
    const wrap = document.getElementById('user-form-wrap');
    wrap.hidden = false;
    wrap.innerHTML = `<form id="user-form" class="card" style="margin-bottom:1rem;"><h3>${u ? 'Edit User: ' + u.username : 'Add New User'}</h3>
      <div class="form-grid">
        <div><label>Full Name *</label><input name="fullName" required value="${u ? u.fullName : ''}" /></div>
        ${u ? '' : `<div><label>Username / Email *</label><input name="username" required /></div>`}
        <div><label>Phone *</label><input name="phone" required value="${u ? u.phone : ''}" /></div>
        <div><label>Role *</label><select name="role">${['owner', 'manager', 'staff'].map((r) => `<option value="${r}" ${u?.role === r ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
        <div><label>Account Status *</label><select name="isActive"><option value="true" ${u?.isActive !== false ? 'selected' : ''}>Active</option><option value="false" ${u?.isActive === false ? 'selected' : ''}>Inactive</option></select></div>
        <div><label>Notes</label><input name="notes" value="${u ? u.notes : ''}" /></div>
      </div>
      <div id="user-err" class="state-box error" hidden style="margin-top:0.75rem;padding:0.6rem;"></div>
      <div class="toolbar" style="margin-top:0.85rem;margin-bottom:0;">
        <button type="submit" class="btn btn-primary">${u ? 'Save Changes' : 'Create User'}</button>
        <button type="button" id="cancel-user" class="btn btn-secondary">Cancel</button>
        ${u ? `<button type="button" id="toggle-user" class="btn btn-secondary">${u.isActive ? 'Deactivate' : 'Activate'}</button>` : ''}
      </div>
    </form>`;
    document.getElementById('cancel-user').onclick = () => { wrap.hidden = true; };
    if (u) {
      document.getElementById('toggle-user').onclick = async () => {
        const res = await fetch(`/api/users/${u.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ isActive: !u.isActive }) });
        const out = await res.json();
        if (!res.ok) { const err = document.getElementById('user-err'); err.textContent = out.error; err.hidden = false; return; }
        renderUsersPage(container, filters, { type: 'success', text: `${out.user.fullName} is now ${out.user.isActive ? 'Active' : 'Inactive'}.` });
      };
    }
    document.getElementById('user-form').onsubmit = async (ev) => {
      ev.preventDefault();
      const payload = Object.fromEntries(new FormData(ev.target).entries());
      payload.isActive = payload.isActive === 'true';
      const res = await fetch(u ? `/api/users/${u.id}` : '/api/users', { method: u ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(payload) });
      const out = await res.json();
      if (!res.ok) { const err = document.getElementById('user-err'); err.textContent = out.error; err.hidden = false; return; }
      const msg = u ? `Updated ${out.user.fullName}.` : `Created user ${out.user.fullName} (${out.user.role}).`;
      renderUsersPage(container, filters, { type: 'success', text: msg });
    };
  };

  document.getElementById('add-user-btn').onclick = () => openForm(null);
  container.querySelectorAll('.edit-user').forEach((b) => { b.onclick = () => openForm(data.users.find((u) => u.id === b.dataset.id)); });
  container.querySelectorAll('.view-user').forEach((b) => {
    b.onclick = () => {
      const u = data.users.find((x) => x.id === b.dataset.id);
      container.innerHTML = `
        <div class="toolbar"><button id="back-users" class="btn btn-secondary">&larr; Back to Users</button></div>
        <div class="card">
          <h2>${u.fullName} <span class="badge ${u.isActive ? '' : 'inactive'}">${u.isActive ? 'Active' : 'Inactive'}</span></h2>
          <p><strong>Username:</strong> ${u.username} &bull; <strong>Phone:</strong> ${u.phone} &bull; <strong>Role:</strong> ${u.role}</p>
          <p><strong>Added:</strong> ${u.createdAt.slice(0, 10)} &bull; <strong>Updated:</strong> ${u.updatedAt.slice(0, 10)}</p>
          ${u.notes ? `<p><strong>Notes:</strong> ${u.notes}</p>` : ''}
        </div>
      `;
      document.getElementById('back-users').onclick = () => renderUsersPage(container, filters);
    };
  });
}

async function renderSettingsPage(container, flash = null) {
  const { settings } = await fetchProtected('/api/settings');
  container.innerHTML = `
    ${flash ? `<div class="state-box ${flash.type}" style="padding:0.75rem;margin-bottom:1rem;">${flash.text}</div>` : ''}
    <form id="settings-form" class="card">
      <h3>Farm Configuration</h3>
      <div class="form-grid">
        <div><label>Farm Name *</label><input name="farmName" required value="${settings.farmName}" /></div>
        <div><label>Address</label><input name="address" value="${settings.address || ''}" /></div>
        <div><label>Phone</label><input name="phone" value="${settings.phone || ''}" /></div>
        <div><label>Email</label><input name="email" type="email" value="${settings.email || ''}" /></div>
        <div><label>Currency *</label><select name="currency">${['INR', 'USD', 'EUR', 'GBP'].map((c) => `<option value="${c}" ${settings.currency === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
        <div><label>Milk Measurement Unit *</label><select name="milkUnit">${['L', 'gal', 'kg'].map((u) => `<option value="${u}" ${settings.milkUnit === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
        <div><label>Time Zone *</label><input name="timeZone" required value="${settings.timeZone}" /></div>
      </div>
      <div id="settings-err" class="state-box error" hidden style="margin-top:0.75rem;padding:0.6rem;"></div>
      <button type="submit" class="btn btn-primary" style="margin-top:1rem;">Save Settings</button>
    </form>
  `;
  document.getElementById('settings-form').onsubmit = async (ev) => {
    ev.preventDefault();
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(Object.fromEntries(new FormData(ev.target).entries()))
    });
    const out = await res.json();
    if (!res.ok) {
      const err = document.getElementById('settings-err');
      err.textContent = out.error || 'Could not save settings.';
      err.hidden = false;
      return;
    }
    renderSettingsPage(container, { type: 'success', text: 'Farm settings saved.' });
  };
}

async function renderRemindersPage(container, statusFilter = 'pending', flash = null) {
  const canEdit = state.user.role === 'owner' || state.user.role === 'manager';
  const [data, herd] = await Promise.all([
    fetchProtected(`/api/reminders?status=${encodeURIComponent(statusFilter)}`),
    fetchProtected('/api/livestock?includeInactive=false')
  ]);

  container.innerHTML = `
    ${flash ? `<div class="state-box ${flash.type}" style="padding:0.75rem;margin-bottom:1rem;">${flash.text}</div>` : ''}
    <div class="toolbar">
      <select id="rem-status" class="role-select">
        <option value="pending" ${statusFilter === 'pending' ? 'selected' : ''}>Pending</option>
        <option value="completed" ${statusFilter === 'completed' ? 'selected' : ''}>Completed</option>
        <option value="dismissed" ${statusFilter === 'dismissed' ? 'selected' : ''}>Dismissed</option>
        <option value="" ${statusFilter === '' ? 'selected' : ''}>All</option>
      </select>
      ${canEdit ? `<button id="add-rem-btn" class="btn btn-primary">+ Add Reminder</button>` : ''}
    </div>
    <div id="rem-form-wrap" hidden></div>
    <div class="card"><div class="table-wrap"><table>
      <thead><tr><th>Due Date</th><th>Type</th><th>Animal</th><th>Title</th><th>Status</th>${canEdit ? '<th>Actions</th>' : ''}</tr></thead>
      <tbody>
        ${data.reminders.length === 0 ? '<tr><td colspan="6" class="muted">No reminders found.</td></tr>' : data.reminders.map((r) => `
          <tr>
            <td><strong>${r.dueDate}</strong> ${r.isOverdue ? '<span class="badge inactive" style="background:#fecaca;color:#991b1b;">Overdue</span>' : ''}</td>
            <td>${r.type.replace('_', ' ')}</td>
            <td>${r.animalTag}</td>
            <td>${r.title}</td>
            <td><span class="badge ${r.status === 'pending' ? '' : 'inactive'}">${r.status}</span></td>
            ${canEdit ? `<td>
              ${r.status === 'pending' ? `<button class="btn btn-secondary small rem-act" data-id="${r.id}" data-status="completed">Complete</button>
              <button class="btn btn-secondary small rem-act" data-id="${r.id}" data-status="dismissed">Dismiss</button>` : ''}
              <button class="btn btn-secondary small edit-rem" data-id="${r.id}">Edit</button>
            </td>` : ''}
          </tr>`).join('')}
      </tbody>
    </table></div></div>
  `;

  document.getElementById('rem-status').onchange = (e) => renderRemindersPage(container, e.target.value);

  if (canEdit) {
    const openForm = (rec) => {
      const wrap = document.getElementById('rem-form-wrap');
      wrap.hidden = false;
      wrap.innerHTML = `<form id="rem-form" class="card" style="margin-bottom:1rem;"><h3>${rec ? 'Edit Reminder' : 'Add Reminder'}</h3>
        <div class="form-grid">
          <div><label>Type *</label><select name="type">${['vaccination', 'vet_followup', 'pregnancy_check', 'calving'].map((t) => `<option value="${t}" ${rec?.type === t ? 'selected' : ''}>${t.replace('_', ' ')}</option>`).join('')}</select></div>
          <div><label>Animal</label><select name="animalId"><option value="">Herd / General</option>${herd.animals.map((a) => `<option value="${a.id}" ${rec?.animalId === a.id ? 'selected' : ''}>${a.tagNumber}</option>`).join('')}</select></div>
          <div><label>Title *</label><input name="title" required value="${rec ? rec.title : ''}" /></div>
          <div><label>Due Date *</label><input name="dueDate" type="date" required value="${rec ? rec.dueDate : new Date().toISOString().slice(0, 10)}" /></div>
        </div>
        <div id="rem-err" class="state-box error" hidden style="margin-top:0.75rem;padding:0.6rem;"></div>
        <div class="toolbar" style="margin-top:0.85rem;margin-bottom:0;"><button type="submit" class="btn btn-primary">Save</button><button type="button" id="cancel-rem" class="btn btn-secondary">Cancel</button></div>
      </form>`;
      document.getElementById('cancel-rem').onclick = () => { wrap.hidden = true; };
      document.getElementById('rem-form').onsubmit = async (ev) => {
        ev.preventDefault();
        const res = await fetch(rec ? `/api/reminders/${rec.id}` : '/api/reminders', {
          method: rec ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
          body: JSON.stringify(Object.fromEntries(new FormData(ev.target).entries()))
        });
        const out = await res.json();
        if (!res.ok) { const err = document.getElementById('rem-err'); err.textContent = out.error; err.hidden = false; return; }
        renderRemindersPage(container, statusFilter, { type: 'success', text: 'Reminder saved.' });
      };
    };
    document.getElementById('add-rem-btn').onclick = () => openForm(null);
    container.querySelectorAll('.edit-rem').forEach((b) => { b.onclick = () => openForm(data.reminders.find((r) => r.id === b.dataset.id)); });
    container.querySelectorAll('.rem-act').forEach((b) => {
      b.onclick = async () => {
        await fetch(`/api/reminders/${b.dataset.id}`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
          body: JSON.stringify({ status: b.dataset.status })
        });
        renderRemindersPage(container, statusFilter, { type: 'success', text: `Reminder marked ${b.dataset.status}.` });
      };
    });
  }
}

document.querySelectorAll('.nav-item, .bottom-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.page = btn.getAttribute('data-page');
    document.getElementById('sidebar').classList.remove('open');
    renderPage();
  });
});

document.getElementById('menu-btn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
});

document.getElementById('ui-state-demo').addEventListener('change', (e) => {
  state.uiState = e.target.value;
  renderPage();
});

document.getElementById('logout-btn').addEventListener('click', async () => {
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
  state.user = null;
  showLogin();
});

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errBox = document.getElementById('login-error');
  errBox.hidden = true;

  const username = document.getElementById('login-username').value;
  const password = document.getElementById('login-password').value;

  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ username, password })
  });
  const data = await res.json();

  if (!res.ok) {
    errBox.textContent = data.error || 'Sign in failed.';
    errBox.hidden = false;
    return;
  }

  state.user = data.user;
  state.page = 'dashboard';
  showApp();
  renderPage();
});

document.getElementById('google-login-btn').addEventListener('click', () => {
  window.location.href = '/api/auth/google';
});

// Check existing session on load
(async function init() {
  const urlErr = new URLSearchParams(window.location.search).get('error');
  if (urlErr) {
    const errBox = document.getElementById('login-error');
    errBox.textContent = urlErr;
    errBox.hidden = false;
  }
  try {
    const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
    if (!res.ok) return showLogin();
    const data = await res.json();
    state.user = data.user;
    showApp();
    renderPage();
  } catch {
    showLogin();
  }
})();
