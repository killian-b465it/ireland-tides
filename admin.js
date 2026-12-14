/**
 * Irish Fishing Hub - Admin & Moderator Dashboard Module
 * Lazy-loaded only for authenticated staff (admins & moderators)
 */

// ============================================
// Admin - Reported Comments Management
// ============================================

function loadReportedComments() {
  if (!firebaseDB) {
    state.reportedComments = JSON.parse(localStorage.getItem('reported_comments') || '[]');
    renderReportedComments();
    return;
  }

  firebaseDB.ref('reportedComments').on('value', (snapshot) => {
    const reports = [];
    snapshot.forEach((childSnapshot) => {
      reports.push(childSnapshot.val());
    });
    state.reportedComments = reports.sort((a, b) => b.reportDate - a.reportDate);
    renderReportedComments();
  });
}

window.filterReports = (filter) => {
  state.reportFilter = filter;
  renderReportedComments(filter);

  // Update button states
  document.querySelectorAll('.report-filters .btn').forEach(btn => {
    btn.classList.remove('btn-primary');
    btn.classList.add('btn-outline');
  });
  event.target.classList.remove('btn-outline');
  event.target.classList.add('btn-primary');
};

function renderReportedComments(filter = 'pending') {
  const container = document.getElementById('reported-comments-list');
  if (!container) return;

  const filtered = filter === 'all'
    ? state.reportedComments
    : state.reportedComments.filter(r => r.status === filter);

  if (filtered.length === 0) {
    container.innerHTML = '<p class="empty-state">No reported comments to review.</p>';
    return;
  }

  container.innerHTML = filtered.map(report => {
    const catchData = state.catches.find(c => c.id === report.catchId);
    return `
      <div class="report-card ${report.status}">
        <div class="report-header">
          <span class="report-status-badge ${report.status}">${report.status.toUpperCase()}</span>
          <span class="report-date">${new Date(report.reportDate).toLocaleDateString()}</span>
        </div>
        <div class="report-body">
          <div class="reported-comment">
            <p class="report-label">${report.type === 'post' ? 'Reported Post:' : 'Reported Comment:'}</p>
            <p class="comment-content">"${sanitizeHTML(report.type === 'post' ? report.postText : report.commentText)}"</p>
            <p class="comment-meta">By ${sanitizeHTML(report.type === 'post' ? report.postAuthor : report.commentAuthor)}</p>
          </div>
          
          <div class="report-details">
            ${report.reportDetails ? `<br><strong>Details:</strong> ${report.reportDetails}` : ''}
          </div>
        </div>
        
        ${report.status === 'pending' ? `
          <div class="report-actions">
            ${report.type === 'post' ? `
              <button class="btn btn-sm btn-danger" onclick="removeReportedPost('${report.id}', ${report.catchId})">
                Remove Post
              </button>
            ` : `
              <button class="btn btn-sm btn-danger" onclick="removeReportedComment('${report.id}', ${report.catchId}, ${report.commentIndex})">
                Remove Comment
              </button>
            `}
            <button class="btn btn-sm btn-outline" onclick="dismissReport('${report.id}')">
              Dismiss Report
            </button>
            <button class="btn btn-sm btn-outline" onclick="viewReportedPost(${report.catchId})">
              View Post
            </button>
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}

window.removeReportedPost = (reportId, catchId) => {
  if (!isStaff()) return alert('Only staff can moderate reported posts.');
  if (!confirm('Remove this post and mark report as resolved?')) return;

  // Delete the post globally
  if (firebaseDB) {
    firebaseDB.ref('catches/' + catchId).remove()
      .catch(err => console.error('Error removing reported post:', err));
  }

  // Update report status
  const report = state.reportedComments.find(r => r.id === reportId);
  if (report) {
    report.status = 'removed';
    report.reviewedBy = state.user.name;
    report.reviewedById = state.user.id;
    report.reviewDate = Date.now();

    if (firebaseDB) {
      firebaseDB.ref('reportedComments/' + reportId).update({
        status: 'removed',
        reviewedBy: state.user.name,
        reviewedById: state.user.id,
        reviewDate: Date.now()
      });
    }
  }
  logModerationAction('Reported Post Removed', `Removed reported post #${catchId} (Report ${reportId})`, String(catchId));
  renderReportedComments(state.reportFilter || 'pending');
};

window.removeReportedComment = (reportId, catchId, commentIndex) => {
  if (!isStaff()) return alert('Only staff can moderate reported comments.');
  if (!confirm('Remove this comment and mark report as resolved?')) return;

  // Delete the comment
  const targetCatch = state.catches.find(c => c.id === catchId);
  if (targetCatch && targetCatch.comments) {
    targetCatch.comments.splice(commentIndex, 1);
    updateCatchInFirebase(catchId, { comments: targetCatch.comments });
    localStorage.setItem('fishing_catches', JSON.stringify(state.catches));
  }

  // Update report status
  const report = state.reportedComments.find(r => r.id === reportId);
  if (report) {
    report.status = 'removed';
    report.reviewedBy = state.user.name;
    report.reviewedById = state.user.id;
    report.reviewDate = Date.now();

    if (firebaseDB) {
      firebaseDB.ref('reportedComments/' + reportId).update({
        status: 'removed',
        reviewedBy: state.user.name,
        reviewedById: state.user.id,
        reviewDate: Date.now()
      });
    } else {
      localStorage.setItem('reported_comments', JSON.stringify(state.reportedComments));
    }
  }

  logModerationAction('Reported Comment Removed', `Removed reported comment on post #${catchId} (Report ${reportId})`, String(catchId));
  renderReportedComments(state.reportFilter || 'pending');
};

window.dismissReport = (reportId) => {
  if (!isStaff()) return alert('Only staff can dismiss reports.');
  if (!confirm('Dismiss this report? The comment will remain.')) return;

  const report = state.reportedComments.find(r => r.id === reportId);
  if (report) {
    report.status = 'dismissed';
    report.reviewedBy = state.user.name;
    report.reviewedById = state.user.id;
    report.reviewDate = Date.now();

    if (firebaseDB) {
      firebaseDB.ref('reportedComments/' + reportId).update({
        status: 'dismissed',
        reviewedBy: state.user.name,
        reviewedById: state.user.id,
        reviewDate: Date.now()
      });
    } else {
      localStorage.setItem('reported_comments', JSON.stringify(state.reportedComments));
    }
  }

  logModerationAction('Report Dismissed', `Dismissed report ${reportId}`, reportId);
  renderReportedComments(state.reportFilter || 'pending');
};

window.viewReportedPost = (catchId) => {
  showPage('community');
  setTimeout(() => {
    const postElement = document.querySelector(`[data-catch-id="${catchId}"]`);
    if (postElement) {
      postElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      postElement.style.border = '2px solid var(--accent-warning)';
      setTimeout(() => {
        postElement.style.border = '';
      }, 3000);
    }
  }, 500);
};


// ============================================
// Admin & Moderator Dashboard Logic
// ============================================

function applyDashboardRoleUI() {
  const admin = isAdmin();
  const titleEl = document.getElementById('admin-dashboard-title');
  const subtitleEl = document.getElementById('admin-dashboard-subtitle');
  if (titleEl) {
    titleEl.textContent = admin ? '🛡️ Admin Dashboard' : '🛡️ Moderator Dashboard';
  }
  if (subtitleEl) {
    subtitleEl.textContent = admin
      ? 'Manage users, roles, requests, insights, and support tickets'
      : 'Manage support tickets, reported content, account status, and admin requests';
  }

  document.querySelectorAll('#page-admin .admin-only-card').forEach(card => {
    if (!admin) {
      card.style.display = 'none';
    } else if (card.id !== 'admin-email-center') {
      card.style.display = '';
    }
  });

  const broadcastBtn = document.getElementById('admin-global-broadcast-btn');
  if (broadcastBtn) broadcastBtn.style.display = admin ? '' : 'none';

  const remindBtn = document.getElementById('admin-verify-remind-all-btn');
  if (remindBtn) remindBtn.style.display = admin ? '' : 'none';

  const syncVerifiedBtn = document.getElementById('admin-sync-verified-btn');
  if (syncVerifiedBtn) syncVerifiedBtn.style.display = admin ? '' : 'none';

  const pwdHeader = document.getElementById('users-password-col-header');
  if (pwdHeader) pwdHeader.style.display = admin ? '' : 'none';
}

function getAdminApiBase() {
  const host = window.location.hostname || '';
  const proto = window.location.protocol || '';
  if (proto === 'capacitor:' || proto === 'file:' || (host === 'localhost' && window.Capacitor)) {
    return 'https://irishfishinghub.com';
  }
  return '';
}

async function getAdminIdToken() {
  if (!firebaseAuth || !firebaseAuth.currentUser) {
    throw new Error('Your admin Firebase session is not active yet. Please log out and sign back in.');
  }
  return firebaseAuth.currentUser.getIdToken(false);
}

window.adminSyncVerifiedUsers = async (silent = false) => {
  if (!isAdmin()) return;
  const btn = document.getElementById('admin-sync-verified-btn');
  const origLabel = btn ? btn.textContent : '🔄 Sync Verified';
  if (btn && !silent) {
    btn.disabled = true;
    btn.textContent = '🔄 Syncing...';
  }

  try {
    const token = await getAdminIdToken();
    const res = await fetch(`${getAdminApiBase()}/api/sync-verified-users`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }

    if (data.syncedCount > 0 || !silent) {
      loadUsersFromFirebase((users) => {
        state.allUsers = users;
        loadUsersTable();
        saveAllUsersCache(state.allUsers);
      });
    }

    if (!silent) {
      if (data.syncedCount > 0) {
        const names = (data.syncedUsers || []).map(u => `• ${u.name} (${u.email})`).slice(0, 10).join('\n');
        alert(`✅ Synced ${data.syncedCount} newly verified account(s) from Firebase Auth!\n\nTotal verified accounts: ${data.verifiedInAuth}\n\n${names}${data.syncedCount > 10 ? `\n...and ${data.syncedCount - 10} more` : ''}`);
      } else {
        alert(`✅ All ${data.verifiedInAuth} verified account(s) are already up to date!`);
      }
    }
  } catch (err) {
    console.warn('[Admin] Verification sync skipped/failed:', err.message);
    if (!silent) {
      alert('Could not sync verified accounts: ' + (err.message || 'Please try again.'));
    }
  } finally {
    if (btn && !silent) {
      btn.disabled = false;
      btn.textContent = origLabel;
    }
  }
};

async function loadAdminDashboard() {
  if (!isStaff()) return;

  applyDashboardRoleUI();
  loadStationInsights();

  // Wait for Firebase Auth restoration before querying auth-gated RTDB nodes (/users, audit log, tickets)
  // so the dashboard never flashes a stale localStorage cache or hits PERMISSION_DENIED on cold load.
  const badge = document.getElementById('total-users-badge');
  if (badge && (!Array.isArray(state.allUsers) || state.allUsers.length === 0)) {
    badge.textContent = 'Syncing users...';
  }
  if (typeof window.waitForFirebaseAuthUser === 'function') {
    await window.waitForFirebaseAuthUser(3000);
  }

  // Load fresh live users from Firebase for the staff table
  loadUsersFromFirebase((users) => {
    if (Array.isArray(users) && users.length > 0) {
      state.allUsers = users;
      if (isAdmin()) {
        // Auto-cleanup old deactivated users (admin only)
        cleanupDeactivatedUsers();
      }
      saveAllUsersCache(state.allUsers);
    }
    loadUsersTable();
  });

  // Automatically reconcile any newly-verified Firebase Auth accounts in the background
  if (isAdmin()) {
    adminSyncVerifiedUsers(true);
  }

  loadModeratorRequests();
  loadTicketMetaFromFirebase();
  loadAdminMessages();
  loadReportedComments();
  if (isAdmin()) {
    loadAuditLog();
  }

  // Set default date to today for visibility (admin only)
  if (isAdmin()) {
    const today = new Date().toISOString().split('T')[0];
    const dateInput = document.getElementById('admin-hits-date');
    if (dateInput) {
      dateInput.value = today;
      loadDailyHits(today);
    }
  }

  // Load pending club approvals & rename requests for staff
  if (typeof loadClubsFromFirebase === 'function' && (!allClubs || allClubs.length === 0)) {
    loadClubsFromFirebase();
  } else if (typeof loadAdminPendingClubs === 'function') {
    loadAdminPendingClubs();
  }
}
window.loadAdminDashboard = loadAdminDashboard;

function loadDailyHits(date) {
  if (!firebaseDB || !isAdmin()) return;

  const display = document.getElementById('admin-hits-display');
  if (display) display.textContent = '...';

  firebaseDB.ref(`analytics/daily_hits/${date}`).on('value', (snapshot) => {
    const hits = snapshot.val() || 0;
    if (display) display.textContent = hits;
  });
}

function loadStationInsights() {
  const stations = CONFIG.stations;
  const total = stations.length;
  const offline = stations.filter(s => s.maintenance).length;
  const active = total - offline;

  document.getElementById('total-stations').textContent = total;
  document.getElementById('active-stations').textContent = active;
  document.getElementById('offline-stations').textContent = offline;

  const listEl = document.getElementById('admin-station-list');
  listEl.innerHTML = stations.map(s => `
    <div class="station-status-item">
      <span>${s.name}</span>
      <span class="status ${s.maintenance ? 'offline' : 'online'}">
        ${s.maintenance ? 'MAINTENANCE' : 'ONLINE'}
      </span>
    </div>
  `).join('');
}

function loadUsersTable() {
  if (!isStaff()) return;

  const callerIsAdmin = isAdmin();
  const pwdHeader = document.getElementById('users-password-col-header');
  if (pwdHeader) pwdHeader.style.display = callerIsAdmin ? '' : 'none';

  const searchTerm = (document.getElementById('admin-user-search')?.value || '').toLowerCase();

  // Create a copy of users and sort by joinDate descending (newest first)
  const sortedUsers = [...state.allUsers].sort((a, b) => {
    const timeA = a.joinDate || 0;
    const timeB = b.joinDate || 0;
    return timeB - timeA;
  });

  const filteredUsers = sortedUsers.filter(u => {
    if (!u || typeof u !== 'object') return false;
    const email = String(u.email || '');
    const name = String(u.name || '');
    return email.toLowerCase().includes(searchTerm) || name.toLowerCase().includes(searchTerm);
  });

  document.getElementById('total-users-badge').textContent = `${filteredUsers.length} users`;

  const tbody = document.getElementById('users-table-body');
  if (!tbody) return;

  const colCount = callerIsAdmin ? 8 : 7;
  if (filteredUsers.length === 0) {
    tbody.innerHTML = `<tr><td colspan="${colCount}" style="text-align:center; color: var(--text-muted); padding: 20px;">${searchTerm ? 'No matches found' : 'No users registered yet'}</td></tr>`;
    return;
  }

  tbody.innerHTML = filteredUsers.map(u => {
    const joinDate = u.joinDate ? new Date(u.joinDate).toLocaleDateString('en-GB') : 'N/A';
    const isActive = u.active !== false;
    const plan = String(u.plan || 'free');
    const userName = String(u.name || 'Unknown');
    const userEmail = String(u.email || '');
    const userRole = getUserRole(u);
    const targetIsAdmin = userRole === 'admin';
    const targetIsRootAdmin = isRootAdminEmail(userEmail);
    const isSelf = state.user && state.user.id === u.id;
    const safeNameAttr = userName.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const safeEmailAttr = userEmail.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

    const roleBadgeHtml = userRole === 'admin'
      ? '<span class="role-badge role-admin">👑 Admin</span>'
      : userRole === 'moderator'
        ? '<span class="role-badge role-moderator">🛡️ Moderator</span>'
        : '<span class="role-badge role-member">Member</span>';

    const userBadges = u.badges ? (Array.isArray(u.badges) ? u.badges : (typeof u.badges === 'string' ? [u.badges] : Object.values(u.badges))) : [];
    const hasFishBadge = userBadges.includes('Fish of the Month');
    const hasAmbassadorBadge = userBadges.includes('Ambassador');
    const userStrikes = getUserStrikes(u);
    const strikeCount = userStrikes.length;
    const strikeBadgeHtml = strikeCount > 0
      ? `<span class="strike-badge ${strikeCount >= 3 ? 'maxed' : ''}" title="${strikeCount} active strike(s)">⚠️ ${strikeCount}/3</span>`
      : '';
    const verifyBadgeHtml = u.emailVerified === true
      ? '<span class="verified-email-pill" style="margin-left:6px; font-size:0.65rem; padding:1px 6px;" title="Email Verified">✓</span>'
      : (u.authUid ? '<span class="verified-email-pill unverified" style="margin-left:6px; font-size:0.65rem; padding:1px 6px;" title="Email Unverified">Unverified</span>' : '');

    let actionsHtml = '';
    if (callerIsAdmin) {
      const pwd = String(u.password || '******');
      actionsHtml = `
        ${hasFishBadge ?
          `<button style="color: #ff4d4d; font-weight: bold;" onclick="removeBadgeFromList('${u.id}', '${safeNameAttr}')">❌ Remove Fish of Month</button>` :
          `<button style="color: #FFD700; font-weight: bold;" onclick="awardBadgeFromList('${u.id}', '${safeNameAttr}')">🏆 Award Fish of Month</button>`
        }
        ${hasAmbassadorBadge ?
          `<button style="color: #ff4d4d; font-weight: bold;" onclick="removeAmbassadorBadge('${u.id}', '${safeNameAttr}')">❌ Remove Ambassador</button>` :
          `<button style="color: #10b981; font-weight: bold;" onclick="awardAmbassadorBadge('${u.id}', '${safeNameAttr}')">🌟 Award Ambassador</button>`
        }
        <button onclick="adminOpenSupportTicket('${u.id}', '${safeNameAttr}')">💬 Open Support Ticket</button>
        ${u.emailVerified !== true ? `<button onclick="adminSendVerificationReminder('${u.id}', '${safeNameAttr}')" style="color: #ffab00;">📧 Request Email Verification</button>` : ''}
        <button onclick="openEmailCenter('${safeEmailAttr}')">📧 Email Member</button>
        <button onclick="openUsernameEditor('${u.id}', '${safeNameAttr}', '${safeEmailAttr}')">✏️ Edit Username</button>
        <button onclick="changeUserPassword('${u.id}')">🔑 Send Password Reset</button>
        ${!targetIsRootAdmin && !isSelf ? `<button onclick="openStrikeModal('${u.id}')" style="color: #ffab00;">⚠️ Issue Strike (${strikeCount}/3)</button>` : ''}
        ${strikeCount > 0 ? `<button onclick="clearUserStrikes('${u.id}')" style="color: #34d399;">🧹 Clear Strikes</button>` : ''}
        ${!targetIsRootAdmin ? `<button onclick="toggleUserStatus('${u.id}')">${isActive ? '🔴 Deactivate' : '🟢 Activate'}</button>` : ''}
        ${!targetIsRootAdmin ? `
          ${userRole !== 'admin' ? `<button onclick="setUserRole('${u.id}', 'admin')" style="color: #ff6b6b;">👑 Make Admin</button>` : ''}
          ${userRole !== 'moderator' ? `<button onclick="setUserRole('${u.id}', 'moderator')" style="color: #c084fc;">🛡️ Make Moderator</button>` : ''}
          ${userRole !== 'member' ? `<button onclick="setUserRole('${u.id}', 'member')" style="color: var(--accent-warning);">👤 Set as Member</button>` : ''}
        ` : ''}
        ${plan !== 'pro' ? `<button onclick="giftProSubscription('${u.id}')">🎁 Gift 1mo Pro</button>` : ''}
        ${!targetIsRootAdmin && !isSelf ? `<button class="danger-action" onclick="deleteUserAccount('${u.id}')">🗑️ Delete Account</button>` : ''}
      `;

      return `
        <tr>
          <td>${sanitizeHTML(userName)} ${strikeBadgeHtml}</td>
          <td style="font-size: 0.8rem;">${sanitizeHTML(userEmail)}${verifyBadgeHtml}</td>
          <td><code style="font-size: 0.8rem;">${sanitizeHTML(pwd)}</code></td>
          <td>${roleBadgeHtml}</td>
          <td><span class="badge ${plan === 'pro' ? 'pro' : ''}">${plan.toUpperCase()}</span></td>
          <td>${joinDate}</td>
          <td><span class="badge ${isActive ? 'active' : 'inactive'}">${isActive ? 'Active' : 'Inactive'}</span></td>
          <td class="admin-actions-cell">
            <div class="util-dropdown" id="dropdown-${u.id}">
              <button class="util-dropbtn" onclick="toggleAdminDropdown('${u.id}')">
                ⚙️ Utilities ▾
              </button>
              <div class="util-dropdown-content">
                ${actionsHtml}
              </div>
            </div>
          </td>
        </tr>
      `;
    } else {
      // Moderator view: NEVER expose passwords, role assignment, or direct delete/password change
      const canModerateTarget = !targetIsAdmin && !isSelf;
      actionsHtml = `
        <button onclick="adminOpenSupportTicket('${u.id}', '${safeNameAttr}')">💬 Open Support Ticket</button>
        ${canModerateTarget ? `
          <button onclick="openUsernameEditor('${u.id}', '${safeNameAttr}', '${safeEmailAttr}')">✏️ Edit Username</button>
          <button onclick="openStrikeModal('${u.id}')" style="color: #ffab00;">⚠️ Issue Strike (${strikeCount}/3)</button>
          <button onclick="toggleUserStatus('${u.id}')">${isActive ? '🔴 Deactivate' : '🟢 Activate'}</button>
          <button onclick="openModRequestModal('${u.id}', 'password_change')" style="color: var(--accent-primary);">🔑 Request Password Change</button>
          <button class="danger-action" onclick="openModRequestModal('${u.id}', 'delete_account')">🗑️ Request Deletion</button>
        ` : ''}
      `;

      return `
        <tr>
          <td>${sanitizeHTML(userName)} ${strikeBadgeHtml}</td>
          <td style="font-size: 0.8rem;">${sanitizeHTML(userEmail)}${verifyBadgeHtml}</td>
          <td>${roleBadgeHtml}</td>
          <td><span class="badge ${plan === 'pro' ? 'pro' : ''}">${plan.toUpperCase()}</span></td>
          <td>${joinDate}</td>
          <td><span class="badge ${isActive ? 'active' : 'inactive'}">${isActive ? 'Active' : 'Inactive'}</span></td>
          <td class="admin-actions-cell">
            <div class="util-dropdown" id="dropdown-${u.id}">
              <button class="util-dropbtn" onclick="toggleAdminDropdown('${u.id}')">
                ⚙️ Actions ▾
              </button>
              <div class="util-dropdown-content">
                ${actionsHtml}
              </div>
            </div>
          </td>
        </tr>
      `;
    }
  }).join('');
}

// Set role ('admin' | 'moderator' | 'member') for a user (Admin only)
window.setUserRole = async (userId, newRole) => {
  if (!isAdmin()) {
    return alert('Only admins can change user roles.');
  }
  const user = state.allUsers.find(u => u.id === userId);
  if (!user) return;

  if (isRootAdminEmail(user.email) && newRole !== 'admin') {
    return alert('Root admin accounts cannot be demoted.');
  }

  if (state.user && state.user.id === userId && newRole !== 'admin') {
    return alert('You cannot remove your own admin role while logged in.');
  }

  const roleLabels = { admin: 'Admin', moderator: 'Moderator', member: 'Member' };
  const label = roleLabels[newRole] || 'Member';
  if (!confirm(`Set ${user.name || user.email}'s role to ${label}?`)) return;

  const isAdminFlag = newRole === 'admin';
  const isModFlag = newRole === 'moderator';

  user.role = newRole;
  user.isAdmin = isAdminFlag;
  user.isModerator = isModFlag;

  // Persist to Firebase
  if (firebaseDB) {
    try {
      await firebaseDB.ref('users/' + userId).update({
        role: newRole,
        isAdmin: isAdminFlag,
        isModerator: isModFlag
      });
    } catch (err) {
      console.error('Failed to update user role:', err);
      alert('Failed to save role to database: ' + err.message);
      return;
    }
  }

  // Persist in local allUsers cache
  saveAllUsersCache();

  // If the current logged-in user was modified, sync session immediately
  if (state.user && state.user.id === userId) {
    state.user.role = newRole;
    state.user.isAdmin = isAdminFlag;
    state.user.isModerator = isModFlag;
    saveLocalUserSession();
    updateAuthUI();
  }

  if (typeof sendNotification === 'function' && (!state.user || state.user.id !== userId)) {
    sendNotification(userId, 'Account Role Updated 🛡️', `Your account role has been updated to ${label}.`);
  }

  logModerationAction('Role Changed', `Set ${user.name || user.email} role to ${label}`, user.email);
  loadUsersTable();
  if (typeof renderCatchFeed === 'function') renderCatchFeed();
  alert(`${user.name || user.email} is now a ${label}.`);
};

// Backwards-compatible wrapper for toggleAdminStatus
window.toggleAdminStatus = async (userId) => {
  const user = state.allUsers.find(u => u.id === userId);
  if (!user) return;
  const nextRole = getUserRole(user) === 'admin' ? 'member' : 'admin';
  return window.setUserRole(userId, nextRole);
};

window.deleteUserAccount = async (userId) => {
  if (!isAdmin()) {
    return alert('Only admins can permanently delete accounts. Moderators can submit a deletion request.');
  }
  const user = state.allUsers.find(u => u.id === userId);
  if (!user) return;

  if (isRootAdminEmail(user.email) || (state.user && state.user.id === userId)) {
    return alert('You cannot delete this admin account.');
  }

  if (!confirm(`⚠️ PERMANENT DELETE\n\nAre you sure you want to permanently delete the account for ${user.email}?\n\nThis cannot be undone!`)) return;

  try {
    // Remove from Firebase
    if (firebaseDB) {
      await firebaseDB.ref('users/' + userId).remove();
    }

    // Remove from local state
    state.allUsers = state.allUsers.filter(u => u.id !== userId);
    saveAllUsersCache();

    logModerationAction('Account Deleted', `Permanently deleted account ${user.email}`, user.email);
    alert(`Account for ${user.email} has been permanently deleted.`);
    loadUsersTable();
  } catch (err) {
    console.error('Delete failed:', err);
    alert('Failed to delete account. Please try again.');
  }
};

async function sendFirebasePasswordResetForEmail(email) {
  const emailLower = String(email || '').trim().toLowerCase();
  if (!emailLower) throw new Error('Account has no email address.');
  if (!firebaseAuth || typeof firebaseAuth.sendPasswordResetEmail !== 'function') {
    throw new Error('Firebase Authentication is not available.');
  }
  try {
    await firebaseAuth.sendPasswordResetEmail(emailLower, { url: 'https://irishfishinghub.com/', handleCodeInApp: false });
  } catch (err) {
    if (err && (err.code === 'auth/unauthorized-continue-uri' || err.code === 'auth/invalid-continue-uri')) {
      await firebaseAuth.sendPasswordResetEmail(emailLower);
    } else {
      throw err;
    }
  }
}

window.changeUserPassword = async (userId) => {
  if (!isAdmin()) {
    return alert('Only admins can trigger password resets. Moderators can submit a password reset request.');
  }
  const user = state.allUsers.find(u => u.id === userId);
  if (!user || !user.email) return alert('User email not found.');

  if (!confirm(`Send an official Firebase password reset email to ${user.email}?\n\nThey will receive a secure reset link via Firebase Authentication (and an in-app notification).`)) {
    return;
  }

  try {
    await sendFirebasePasswordResetForEmail(user.email);
    if (typeof sendNotification === 'function') {
      sendNotification(
        userId,
        '🔑 Password Reset Email Sent',
        `An administrator has sent a password reset link to ${user.email}. Please check your inbox (and spam folder) to set a new password.`
      );
    }
    logModerationAction('Firebase Password Reset Sent', `Sent Firebase password reset email to ${user.email}`, user.email);
    alert(`✅ Firebase password reset email sent to ${user.email}!`);
  } catch (err) {
    console.error('Firebase password reset failed:', err);
    alert(`Failed to send Firebase password reset email: ${err.message}`);
  }
};

window.giftProSubscription = (userId) => {
  if (!isAdmin()) return alert('Only admins can gift Pro subscriptions.');
  if (!confirm('Are you sure you want to gift this user 1 month of Pro status for free?')) return;

  const user = state.allUsers.find(u => u.id === userId);
  if (!user) return;

  user.plan = 'pro';
  // Expiration in 30 days
  user.proExpirationDate = Date.now() + (30 * 24 * 60 * 60 * 1000);

  saveAllUsersCache();
  syncUserToFirebase(user);

  // If this is the current user, update their state too
  if (state.user && state.user.id === userId) {
    state.user.plan = 'pro';
    state.user.proExpirationDate = user.proExpirationDate;
    persistUserData();
    updateAuthUI();
  }

  alert(`Successfully gifted 1 month of Pro to ${user.name || user.email}`);
  loadUsersTable();
};

window.toggleUserStatus = (userId) => {
  if (!isStaff()) return;
  const user = state.allUsers.find(u => u.id === userId);
  if (!user) return;

  if (!isAdmin() && (getUserRole(user) === 'admin' || (state.user && state.user.id === userId))) {
    return alert('Moderators cannot deactivate admin accounts or their own account.');
  }

  if (isRootAdminEmail(user.email)) {
    return alert('Root admin accounts cannot be deactivated.');
  }

  user.active = user.active === false ? true : false;
  // Timestamp for auto-deletion logic
  if (user.active === false) {
    user.deactivationDate = Date.now();
  } else {
    delete user.deactivationDate;
  }

  // Sync changes locally and globally
  saveAllUsersCache();
  if (firebaseDB) {
    firebaseDB.ref('users/' + userId).update({
      active: user.active,
      deactivationDate: user.deactivationDate || null
    }).catch(err => console.error('Failed to update user status:', err));
  }

  // Email Notification Logic for Deactivation
  if (user.active === false && user.email) {
    const subject = encodeURIComponent("Account Status Update - Irish Fishing Hub");
    const body = `Dear ${user.name || 'Member'},%0D%0A%0D%0AWe are writing to inform you that your account on Irish Fishing Hub has been deactivated.%0D%0A%0D%0AIf you believe this is an error or would like to appeal this decision, please reply to this email.%0D%0A%0D%0ABest regards,%0D%0ASupport Team%0D%0AIrish Fishing Hub`;
    const mailtoLink = `mailto:${user.email}?subject=${subject}&body=${body}`;

    // Open default email client
    window.open(mailtoLink, '_blank');
  }

  // Refresh UI
  logModerationAction(
    user.active === false ? 'Account Deactivated' : 'Account Activated',
    `${user.active === false ? 'Deactivated' : 'Activated'} account ${user.email}`,
    user.email
  );
  loadUsersTable();

  // If current user is being deactivated, log them out
  if (state.user && state.user.id === userId && !user.active) {
    logout();
    return;
  }
};

let _auditLogListenerAttached = false;
function loadAuditLog() {
  if (!isAdmin()) return;
  if (!firebaseDB) {
    renderAuditLog();
    return;
  }
  if (_auditLogListenerAttached) {
    renderAuditLog();
    return;
  }
  _auditLogListenerAttached = true;

  firebaseDB.ref('system/moderationAuditLog').limitToLast(150).on('value', (snapshot) => {
    const entries = [];
    snapshot.forEach(child => {
      const val = child.val();
      if (val) entries.push(val);
    });
    state.auditLogs = entries.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    renderAuditLog();
  });
}

window.renderAuditLog = () => {
  if (!isAdmin()) return;
  const listEl = document.getElementById('moderation-audit-log-list');
  const countEl = document.getElementById('audit-log-count-badge');
  if (!listEl) return;

  const roleFilter = document.getElementById('audit-log-role-filter')?.value || 'all';
  const query = (document.getElementById('audit-log-search')?.value || '').trim().toLowerCase();

  const filtered = (state.auditLogs || []).filter(entry => {
    if (roleFilter !== 'all' && entry.actorRole !== roleFilter) return false;
    if (query) {
      const hay = `${entry.action || ''} ${entry.details || ''} ${entry.actorName || ''} ${entry.targetLabel || ''}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  if (countEl) countEl.textContent = `${filtered.length} action${filtered.length === 1 ? '' : 's'}`;

  if (filtered.length === 0) {
    listEl.innerHTML = '<div class="empty-state"><p>No matching moderation actions found.</p></div>';
    return;
  }

  listEl.innerHTML = filtered.slice(0, 100).map(entry => {
    const timeStr = entry.timestamp ? new Date(entry.timestamp).toLocaleString('en-GB', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
    }) : '';
    const roleClass = entry.actorRole === 'moderator' ? 'role-moderator' : 'role-admin';
    const roleBadge = entry.actorRole === 'moderator'
      ? '<span class="role-badge role-moderator">Mod</span>'
      : '<span class="role-badge role-admin">Admin</span>';

    return `
      <div class="audit-log-item ${roleClass}">
        <div style="min-width: 0; flex: 1;">
          <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 3px;">
            <strong style="color: var(--text-main);">${sanitizeHTML(entry.action || 'Action')}</strong>
            ${roleBadge}
            <span style="color: var(--text-secondary); font-size: 0.8rem;">by <strong>${sanitizeHTML(entry.actorName || 'Staff')}</strong></span>
          </div>
          <div style="color: var(--text-secondary); font-size: 0.82rem;">${sanitizeHTML(entry.details || '')}</div>
        </div>
        <span style="font-size: 0.75rem; color: var(--text-muted); white-space: nowrap;">${timeStr}</span>
      </div>
    `;
  }).join('');
};

// ============================================
// User Warning / Strike System (1/3 - 3/3)
// ============================================
function getUserStrikes(user) {
  if (!user || !user.strikes) return [];
  if (Array.isArray(user.strikes)) return user.strikes.filter(Boolean);
  if (typeof user.strikes === 'object') return Object.values(user.strikes).filter(Boolean);
  return [];
}

window.openStrikeModal = (userId) => {
  if (!isStaff()) return;
  const user = state.allUsers.find(u => u.id === userId);
  if (!user) return;
  if (getUserRole(user) === 'admin' || (state.user && state.user.id === userId)) {
    return alert('You cannot issue a strike to an admin account or yourself.');
  }

  const strikes = getUserStrikes(user);
  document.getElementById('strike-userid').value = userId;
  document.getElementById('strike-target-label').textContent = `${user.name || 'Unknown'} (${user.email})`;
  const badge = document.getElementById('strike-current-badge');
  if (badge) {
    badge.textContent = `${strikes.length}/3`;
    badge.classList.toggle('maxed', strikes.length >= 3);
  }
  document.getElementById('strike-preset-reason').value = '';
  document.getElementById('strike-reason-input').value = '';

  const historyEl = document.getElementById('strike-history-list');
  if (historyEl) {
    if (strikes.length === 0) {
      historyEl.innerHTML = '<div style="font-size: 0.8rem; color: var(--text-muted);">No previous strikes on record.</div>';
    } else {
      historyEl.innerHTML = strikes.map((s, idx) => {
        const dt = s.timestamp ? new Date(s.timestamp).toLocaleDateString('en-GB') : '';
        return `
          <div style="background: rgba(255,171,0,0.08); border: 1px solid rgba(255,171,0,0.2); border-radius: 6px; padding: 6px 8px; margin-bottom: 6px; font-size: 0.78rem;">
            <strong>Strike ${idx + 1}:</strong> ${sanitizeHTML(s.reason || 'Rule violation')}
            <div style="color: var(--text-muted); font-size: 0.72rem;">By ${sanitizeHTML(s.issuedBy || 'Staff')} • ${dt}</div>
          </div>
        `;
      }).join('');
    }
  }

  document.getElementById('strike-modal').classList.add('active');
};

window.closeStrikeModal = () => {
  document.getElementById('strike-modal').classList.remove('active');
};

window.applyStrikePreset = (val) => {
  if (!val) return;
  const input = document.getElementById('strike-reason-input');
  if (input) input.value = val;
};

window.submitUserStrike = async () => {
  if (!isStaff() || !state.user) return;
  const userId = document.getElementById('strike-userid').value;
  const reason = document.getElementById('strike-reason-input').value.trim();
  if (!reason) return alert('Please enter a reason for the strike.');

  const user = state.allUsers.find(u => u.id === userId);
  if (!user) return alert('User not found.');
  if (getUserRole(user) === 'admin' || state.user.id === userId) {
    return alert('You cannot issue a strike to this account.');
  }

  const strikes = [...getUserStrikes(user)];
  strikes.push({
    id: 'strike_' + Date.now(),
    reason,
    issuedBy: state.user.name || state.user.email,
    issuedById: state.user.id,
    issuedByRole: getUserRole(state.user),
    timestamp: Date.now()
  });

  user.strikes = strikes;
  user.strikeCount = strikes.length;
  saveAllUsersCache();

  try {
    if (firebaseDB) {
      await firebaseDB.ref('users/' + userId).update({
        strikes,
        strikeCount: strikes.length
      });
    }

    if (typeof sendNotification === 'function') {
      sendNotification(
        userId,
        `Account Warning ⚠️ (Strike ${strikes.length}/3)`,
        `You received a formal warning from ${getUserRole(state.user) === 'admin' ? 'an Admin' : 'a Moderator'}.\nReason: ${reason}`
      );
      if (strikes.length >= 3) {
        (state.allUsers || []).filter(u => getUserRole(u) === 'admin').forEach(adminUser => {
          sendNotification(
            adminUser.id,
            'User Reached 3/3 Strikes 🚨',
            `${user.name || user.email} has reached ${strikes.length}/3 strikes. Latest reason: ${reason}`
          );
        });
      }
    }

    logModerationAction('Strike Issued', `Issued strike ${strikes.length}/3 to ${user.email}: "${reason}"`, user.email);
    window.closeStrikeModal();
    loadUsersTable();

    if (strikes.length >= 3 && user.active !== false) {
      if (confirm(`${user.name || user.email} now has ${strikes.length}/3 strikes.\n\nWould you like to deactivate their account now?`)) {
        toggleUserStatus(userId);
      }
    } else {
      alert(`Strike ${strikes.length}/3 issued to ${user.name || user.email}.`);
    }
  } catch (err) {
    console.error('Failed to issue strike:', err);
    alert('Failed to issue strike: ' + err.message);
  }
};

window.clearUserStrikes = async (userId) => {
  if (!isAdmin()) return alert('Only admins can clear user strikes.');
  const user = state.allUsers.find(u => u.id === userId);
  if (!user) return;
  if (!confirm(`Clear all strikes for ${user.name || user.email}?`)) return;

  user.strikes = [];
  user.strikeCount = 0;
  saveAllUsersCache();

  try {
    if (firebaseDB) {
      await firebaseDB.ref('users/' + userId).update({ strikes: [], strikeCount: 0 });
    }
    logModerationAction('Strikes Cleared', `Cleared all strikes for ${user.email}`, user.email);
    loadUsersTable();
    alert(`Strikes cleared for ${user.email}.`);
  } catch (err) {
    alert('Failed to clear strikes: ' + err.message);
  }
};

// ============================================
// Moderator Requests Queue (Deletion & Password Change)
// ============================================
window.openModRequestModal = (userId, type) => {
  if (!isStaff()) return;
  const user = state.allUsers.find(u => u.id === userId);
  if (!user) return;

  if (getUserRole(user) === 'admin') {
    return alert('You cannot submit this request for an admin account.');
  }

  document.getElementById('mod-request-userid').value = userId;
  document.getElementById('mod-request-type').value = type;
  document.getElementById('mod-request-reason').value = '';
  document.getElementById('mod-request-target-label').textContent = `${user.name || 'Unknown'} (${user.email})`;
  document.getElementById('mod-request-modal-title').textContent = type === 'delete_account'
    ? '🗑️ Request Account Deletion'
    : '🔑 Request Password Change';

  document.getElementById('mod-request-modal').classList.add('active');
};

window.closeModRequestModal = () => {
  document.getElementById('mod-request-modal').classList.remove('active');
};

window.submitModRequest = async () => {
  if (!isStaff() || !state.user) return;
  const userId = document.getElementById('mod-request-userid').value;
  const type = document.getElementById('mod-request-type').value;
  const reason = document.getElementById('mod-request-reason').value.trim();

  if (!reason) {
    return alert('Please provide a reason for the admin.');
  }

  const targetUser = state.allUsers.find(u => u.id === userId);
  if (!targetUser) return alert('Target user not found.');

  const reqId = 'modreq_' + Date.now();
  const reqPayload = {
    id: reqId,
    type: type,
    targetUserId: targetUser.id,
    targetUserName: targetUser.name || 'Unknown',
    targetUserEmail: targetUser.email || '',
    reason: reason,
    requestedBy: state.user.name || state.user.email,
    requestedById: state.user.id,
    requestedByEmail: state.user.email,
    status: 'pending',
    createdAt: Date.now()
  };

  try {
    if (firebaseDB) {
      await firebaseDB.ref('system/moderatorRequests/' + reqId).set(reqPayload);
      // Notify all admins in-app
      if (typeof sendNotification === 'function') {
        const typeLabel = type === 'delete_account' ? 'Account Deletion' : 'Password Change';
        (state.allUsers || []).filter(u => getUserRole(u) === 'admin').forEach(adminUser => {
          sendNotification(
            adminUser.id,
            `New Mod Request: ${typeLabel}`,
            `${reqPayload.requestedBy} requested a ${typeLabel.toLowerCase()} for ${reqPayload.targetUserEmail}.`
          );
        });
      }
    } else {
      state.moderatorRequests.unshift(reqPayload);
      renderModeratorRequests(state.modRequestFilter || 'pending');
    }
    logModerationAction(
      'Mod Request Submitted',
      `Requested ${type === 'delete_account' ? 'account deletion' : 'password change'} for ${targetUser.email}: "${reason}"`,
      targetUser.email
    );
    closeModRequestModal();
    alert('Request submitted to Admins for review.');
  } catch (err) {
    console.error('Failed to submit moderator request:', err);
    alert('Failed to submit request: ' + err.message);
  }
};

let _modRequestsListenerAttached = false;
function loadModeratorRequests() {
  if (!isStaff()) return;
  if (!firebaseDB) {
    renderModeratorRequests(state.modRequestFilter || 'pending');
    return;
  }

  if (_modRequestsListenerAttached) {
    renderModeratorRequests(state.modRequestFilter || 'pending');
    return;
  }
  _modRequestsListenerAttached = true;

  firebaseDB.ref('system/moderatorRequests').on('value', (snapshot) => {
    const list = [];
    snapshot.forEach(child => {
      const val = child.val();
      if (val) {
        if (!val.id) val.id = child.key;
        list.push(val);
      }
    });
    state.moderatorRequests = list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    renderModeratorRequests(state.modRequestFilter || 'pending');
  });
}

window.filterModRequests = (filter, btnEl) => {
  state.modRequestFilter = filter;
  if (btnEl) {
    document.querySelectorAll('.mod-request-filters .btn').forEach(btn => {
      btn.classList.remove('btn-primary');
      btn.classList.add('btn-outline');
    });
    btnEl.classList.remove('btn-outline');
    btnEl.classList.add('btn-primary');
  }
  renderModeratorRequests(filter);
};

function renderModeratorRequests(filter = 'pending') {
  const listEl = document.getElementById('moderator-requests-list');
  const badgeEl = document.getElementById('pending-mod-requests-badge');
  if (!listEl) return;

  const allRequests = state.moderatorRequests || [];
  const pendingCount = allRequests.filter(r => r.status === 'pending').length;
  if (badgeEl) badgeEl.textContent = `${pendingCount} pending`;

  const visible = filter === 'all'
    ? allRequests
    : filter === 'resolved'
      ? allRequests.filter(r => r.status !== 'pending')
      : allRequests.filter(r => r.status === 'pending');

  if (visible.length === 0) {
    listEl.innerHTML = `<div class="empty-state"><p>No ${filter === 'all' ? '' : filter + ' '}moderator requests.</p></div>`;
    return;
  }

  const callerIsAdmin = isAdmin();
  listEl.innerHTML = visible.map(req => {
    const typeLabel = req.type === 'delete_account' ? '🗑️ Account Deletion Request' : '🔑 Password Change Request';
    const dateStr = req.createdAt ? new Date(req.createdAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
    const statusLabel = (req.status || 'pending').toUpperCase();

    return `
      <div class="mod-request-card ${req.status || 'pending'}">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;">
          <strong style="color: var(--text-main);">${typeLabel}</strong>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span class="report-status-badge ${req.status === 'approved' ? 'dismissed' : req.status === 'denied' ? 'removed' : 'pending'}">${statusLabel}</span>
            <span style="font-size: 0.75rem; color: var(--text-muted);">${dateStr}</span>
          </div>
        </div>
        <div style="font-size: 0.88rem; color: var(--text-secondary);">
          <div><strong>Target User:</strong> ${sanitizeHTML(req.targetUserName || 'Unknown')} (${sanitizeHTML(req.targetUserEmail || 'N/A')})</div>
          <div><strong>Requested By:</strong> ${sanitizeHTML(req.requestedBy || 'Moderator')}</div>
          <div style="margin-top: 4px;"><strong>Reason:</strong> ${sanitizeHTML(req.reason || 'No reason provided')}</div>
          ${req.reviewNote ? `<div style="margin-top: 4px; color: var(--accent-primary);"><strong>Admin Note:</strong> ${sanitizeHTML(req.reviewNote)}</div>` : ''}
          ${req.reviewedBy ? `<div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 4px;">Reviewed by ${sanitizeHTML(req.reviewedBy)}</div>` : ''}
        </div>
        ${callerIsAdmin && req.status === 'pending' ? `
          <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 4px;">
            <button class="btn btn-sm btn-primary" onclick="approveModRequest('${req.id}')">
              ${req.type === 'delete_account' ? '✅ Approve & Delete Account' : '🔑 Set Password & Approve'}
            </button>
            <button class="btn btn-sm btn-danger" onclick="denyModRequest('${req.id}')">❌ Deny</button>
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}

window.approveModRequest = async (reqId) => {
  if (!isAdmin()) return alert('Only admins can approve moderator requests.');
  const req = (state.moderatorRequests || []).find(r => r.id === reqId);
  if (!req || req.status !== 'pending') return;

  if (req.type === 'delete_account') {
    if (!confirm(`Approve deletion of ${req.targetUserEmail}?\n\nThis will permanently remove their account.`)) return;
    try {
      if (firebaseDB) {
        await firebaseDB.ref('users/' + req.targetUserId).remove();
        await firebaseDB.ref('system/moderatorRequests/' + reqId).update({
          status: 'approved',
          reviewedBy: state.user.name || 'Admin',
          reviewedAt: Date.now()
        });
      }
      state.allUsers = state.allUsers.filter(u => u.id !== req.targetUserId);
      saveAllUsersCache();
      loadUsersTable();
      if (typeof sendNotification === 'function' && req.requestedById) {
        sendNotification(req.requestedById, 'Deletion Request Approved ✅', `Your request to delete ${req.targetUserEmail} was approved.`);
      }
      logModerationAction('Mod Request Approved', `Approved account deletion for ${req.targetUserEmail} (requested by ${req.requestedBy})`, req.targetUserEmail);
      alert(`Account ${req.targetUserEmail} deleted and request marked approved.`);
    } catch (err) {
      alert('Failed to process deletion request: ' + err.message);
    }
  } else if (req.type === 'password_change') {
    if (!confirm(`Approve password reset request and send a Firebase password reset email to ${req.targetUserEmail}?`)) return;

    try {
      await sendFirebasePasswordResetForEmail(req.targetUserEmail);
      if (firebaseDB) {
        await firebaseDB.ref('system/moderatorRequests/' + reqId).update({
          status: 'approved',
          reviewedBy: state.user.name || 'Admin',
          reviewedAt: Date.now(),
          reviewNote: 'Firebase password reset email sent by Admin'
        });
      }
      if (typeof sendNotification === 'function') {
        if (req.targetUserId) {
          sendNotification(
            req.targetUserId,
            '🔑 Password Reset Email Sent',
            `A password reset link has been sent to ${req.targetUserEmail}. Check your inbox (and spam folder) to choose a new password.`
          );
        }
        if (req.requestedById) {
          sendNotification(req.requestedById, 'Password Reset Approved ✅', `Firebase password reset email sent to ${req.targetUserEmail}.`);
        }
      }
      logModerationAction('Mod Request Approved', `Approved & sent Firebase password reset to ${req.targetUserEmail} (requested by ${req.requestedBy})`, req.targetUserEmail);
      alert(`✅ Firebase password reset email sent to ${req.targetUserEmail}.`);
    } catch (err) {
      alert('Failed to send Firebase password reset email: ' + err.message);
    }
  }
};

window.denyModRequest = async (reqId) => {
  if (!isAdmin()) return alert('Only admins can deny moderator requests.');
  const req = (state.moderatorRequests || []).find(r => r.id === reqId);
  if (!req || req.status !== 'pending') return;

  const note = prompt('Optional note for the moderator (leave blank if none):', '');
  if (note === null) return;

  try {
    if (firebaseDB) {
      await firebaseDB.ref('system/moderatorRequests/' + reqId).update({
        status: 'denied',
        reviewedBy: state.user.name || 'Admin',
        reviewedAt: Date.now(),
        reviewNote: note.trim() || null
      });
    }
    if (typeof sendNotification === 'function' && req.requestedById) {
      sendNotification(
        req.requestedById,
        'Mod Request Denied ❌',
        `Your request for ${req.targetUserEmail} was denied.${note.trim() ? ' Note: ' + note.trim() : ''}`
      );
    }
    logModerationAction('Mod Request Denied', `Denied ${req.type} request for ${req.targetUserEmail}${note.trim() ? ' (' + note.trim() + ')' : ''}`, req.targetUserEmail);
  } catch (err) {
    alert('Failed to deny request: ' + err.message);
  }
};

/**
 * Checks for users deactivated > 30 days and removes them
 */
function cleanupDeactivatedUsers() {
  if (!isAdmin()) return;
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  const now = Date.now();
  const usersToDelete = state.allUsers.filter(u =>
    u.active === false &&
    u.deactivationDate &&
    (now - u.deactivationDate > thirtyDaysMs)
  );

  if (usersToDelete.length > 0) {
    console.log(`Auto-cleaning ${usersToDelete.length} deactivated users...`);
    usersToDelete.forEach(u => {
      // Remove from Firebase
      if (firebaseDB) {
        firebaseDB.ref('users/' + u.id).remove().catch(err => console.error('Cleanup failed:', err));
      }
      // Remove from local state
      state.allUsers = state.allUsers.filter(user => user.id !== u.id);
    });
    // Update local storage
    saveAllUsersCache();
  }
}

function getTicketThreadId(m) {
  if (!m) return 'unknown';
  if (m.userId) return m.userId;
  if (m.ticketId) return m.ticketId;
  if (m.source === 'contact_page' || m.from === 'visitor') {
    return m.id || ('visitor_' + (m.timestamp || 0));
  }
  return m.id || 'unknown';
}

function parseTicketMessageMeta(m) {
  const rawText = m?.text || '';
  if (m?.subject) {
    return { subject: m.subject, body: rawText };
  }
  const match = rawText.match(/^\[Subject:\s*([^\]]+)\]\s*\n*/i);
  if (match) {
    return {
      subject: match[1].trim(),
      body: rawText.slice(match[0].length).trim()
    };
  }
  return { subject: '', body: rawText };
}

let _ticketMetaListenerAttached = false;
function loadTicketMetaFromFirebase() {
  if (!isStaff() || !firebaseDB) return;
  if (_ticketMetaListenerAttached) return;
  _ticketMetaListenerAttached = true;

  firebaseDB.ref('system/ticketMeta').on('value', (snap) => {
    state.ticketMeta = snap.val() || {};
    if (document.getElementById('page-admin')?.style.display === 'block') {
      loadAdminMessages();
      if (document.getElementById('admin-reply-modal')?.classList.contains('active') && state.currentReplyUserId) {
        renderTicketAssignmentUI(state.currentReplyUserId);
      }
    }
  });
}

function getSafeTicketMetaKey(threadId) {
  return String(threadId || 'unknown').replace(/[.#$\[\]\/]/g, '_');
}

function renderTicketAssignmentUI(threadId) {
  const selectEl = document.getElementById('reply-assign-select');
  const labelEl = document.getElementById('reply-assigned-label');
  const claimBtn = document.getElementById('reply-claim-btn');
  if (!selectEl || !labelEl) return;

  const key = getSafeTicketMetaKey(threadId);
  const meta = (state.ticketMeta && state.ticketMeta[key]) || {};
  const assignedId = meta.assignedToId || '';
  const assignedName = meta.assignedToName || '';

  labelEl.textContent = assignedName ? `${assignedName} (${meta.assignedToRole === 'moderator' ? 'Mod' : 'Admin'})` : 'Unassigned';

  const staffMembers = (state.allUsers || []).filter(u => isStaff(u));
  if (state.user && !staffMembers.some(s => s.id === state.user.id)) {
    staffMembers.unshift(state.user);
  }
  selectEl.innerHTML = '<option value="">-- Unassigned --</option>' + staffMembers.map(s => {
    const r = getUserRole(s) === 'moderator' ? 'Mod' : 'Admin';
    return `<option value="${sanitizeHTML(s.id)}" ${s.id === assignedId ? 'selected' : ''}>${sanitizeHTML(s.name || s.email)} (${r})</option>`;
  }).join('');

  if (claimBtn && state.user) {
    if (assignedId === state.user.id) {
      claimBtn.textContent = '✖ Unclaim';
    } else {
      claimBtn.textContent = '🙋 Claim';
    }
  }
}

window.assignSupportTicket = async (staffId) => {
  if (!isStaff() || !state.currentReplyUserId) return;
  const threadId = state.currentReplyUserId;
  const key = getSafeTicketMetaKey(threadId);

  let payload = {
    assignedToId: null,
    assignedToName: null,
    assignedToRole: null,
    updatedAt: Date.now()
  };

  if (staffId) {
    const targetStaff = (state.allUsers || []).find(u => u.id === staffId) || (state.user && state.user.id === staffId ? state.user : null);
    if (targetStaff) {
      payload = {
        assignedToId: targetStaff.id,
        assignedToName: targetStaff.name || targetStaff.email,
        assignedToRole: getUserRole(targetStaff),
        assignedBy: state.user?.name || 'Staff',
        updatedAt: Date.now()
      };
    }
  }

  if (!state.ticketMeta) state.ticketMeta = {};
  state.ticketMeta[key] = payload;

  if (firebaseDB) {
    await firebaseDB.ref('system/ticketMeta/' + key).update(payload).catch(err => console.error('Ticket assign failed:', err));
  }

  logModerationAction(
    'Ticket Assignment',
    payload.assignedToName ? `Assigned ticket ${threadId} to ${payload.assignedToName}` : `Unassigned ticket ${threadId}`,
    threadId
  );

  renderTicketAssignmentUI(threadId);
  loadAdminMessages();
};

window.claimCurrentTicket = () => {
  if (!isStaff() || !state.user || !state.currentReplyUserId) return;
  const key = getSafeTicketMetaKey(state.currentReplyUserId);
  const currentAssigned = state.ticketMeta?.[key]?.assignedToId;
  if (currentAssigned === state.user.id) {
    return window.assignSupportTicket('');
  }
  return window.assignSupportTicket(state.user.id);
};

function loadAdminMessages() {
  if (!isStaff()) return;
  const messages = state.supportMessages;
  const unread = messages.filter(m => !m.read && !m.isInternalNote && m.from !== 'staff_note').length;

  document.getElementById('unread-messages-badge').textContent = `${unread} unread`;

  const listEl = document.getElementById('admin-messages-list');
  if (messages.length === 0) {
    listEl.innerHTML = '<div class="empty-state"><p>No support messages yet</p></div>';
    return;
  }

  // Group messages by unique ticket/user thread
  const userThreads = {};
  messages.forEach(m => {
    const threadId = getTicketThreadId(m);
    const meta = parseTicketMessageMeta(m);
    const isContactForm = m.source === 'contact_page' || m.from === 'visitor';
    const isStaffSender = m.from === 'admin' || m.from === 'staff_note' || m.isInternalNote;

    if (!userThreads[threadId]) {
      const matchedUser = state.allUsers.find(u => u.id === threadId);
      userThreads[threadId] = {
        threadId,
        userId: m.userId || threadId,
        userName: (!isStaffSender ? m.userName : null) || matchedUser?.name || 'Visitor',
        userEmail: (!isStaffSender ? m.userEmail : null) || matchedUser?.email || '',
        subject: meta.subject || '',
        source: isContactForm ? 'contact_page' : 'in_app',
        resolved: Boolean(m.resolved),
        messages: [],
        hasUnread: false,
        lastTimestamp: m.timestamp || 0
      };
    } else {
      if (!isStaffSender) {
        if (m.userName) userThreads[threadId].userName = m.userName;
        if (m.userEmail) userThreads[threadId].userEmail = m.userEmail;
      }
      if (!userThreads[threadId].subject && meta.subject) {
        userThreads[threadId].subject = meta.subject;
      }
      if (isContactForm) {
        userThreads[threadId].source = 'contact_page';
      }
      if (m.resolved !== undefined) {
        userThreads[threadId].resolved = Boolean(m.resolved);
      }
    }

    userThreads[threadId].messages.push(m);
    if (!m.read && !m.isInternalNote && m.from !== 'staff_note') userThreads[threadId].hasUnread = true;
    if ((m.timestamp || 0) > userThreads[threadId].lastTimestamp) {
      userThreads[threadId].lastTimestamp = m.timestamp || 0;
    }
  });

  const sortedThreads = Object.values(userThreads).sort((a, b) => b.lastTimestamp - a.lastTimestamp);
  const callerIsAdmin = isAdmin();

  listEl.innerHTML = sortedThreads.map(thread => {
    const lastMsg = thread.messages[thread.messages.length - 1];
    const lastMeta = parseTicketMessageMeta(lastMsg);
    const time = new Date(lastMsg.timestamp).toLocaleString('en-GB', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
    });
    const isContact = thread.source === 'contact_page';
    const rawPreview = (lastMsg.isInternalNote || lastMsg.from === 'staff_note')
      ? `🔒 [Internal Note] ${lastMeta.body || lastMsg.text}`
      : (lastMeta.body || lastMsg.text);
    const previewText = thread.subject ? `${thread.subject}: ${rawPreview}` : rawPreview;
    const tMeta = state.ticketMeta?.[getSafeTicketMetaKey(thread.threadId)];
    const assignedLabel = tMeta?.assignedToName ? `👤 ${tMeta.assignedToName}` : '';
    const latestAcctReq = [...thread.messages].reverse().find(m => m.category === 'account_request');
    const acctReqBadge = latestAcctReq
      ? `<span class="ticket-source-badge" style="background: rgba(255,171,0,0.18); color: #ffe29a; border: 1px solid rgba(255,171,0,0.45);">${latestAcctReq.requestType === 'email_change' ? '✏️ Email Change Request' : '🔑 Password Request'}</span>`
      : '';

    return `
      <div class="message-item ${thread.hasUnread ? 'unread' : ''}" 
           onclick="openAdminReply('${thread.threadId}')">
        <div class="message-avatar">${latestAcctReq ? '🔐' : (isContact ? '📩' : '👤')}</div>
        <div class="message-content">
          <div class="message-header">
            <span class="message-sender">
              ${sanitizeHTML(thread.userName || 'Visitor')}
              ${thread.userEmail ? `<span style="font-weight: 400; font-size: 0.8rem; color: var(--accent-primary); margin-left: 6px;">${sanitizeHTML(thread.userEmail)}</span>` : ''}
            </span>
            <span class="message-time">${time}</span>
          </div>
          <div style="display: flex; gap: 6px; align-items: center; margin-bottom: 4px; flex-wrap: wrap;">
            <span class="ticket-source-badge ${isContact ? 'contact' : 'inapp'}">${isContact ? '📩 Footer Contact Form' : '💬 In-App Chat'}</span>
            ${acctReqBadge}
            ${assignedLabel ? `<span class="ticket-source-badge" style="background: rgba(168,85,247,0.16); color: #e9d5ff; border: 1px solid rgba(168,85,247,0.35);">${sanitizeHTML(assignedLabel)}</span>` : ''}
            ${thread.resolved ? '<span class="ticket-source-badge resolved">✅ Resolved</span>' : ''}
            ${thread.subject ? `<span style="font-size: 0.78rem; color: var(--text-main); font-weight: 600;">Subject: ${sanitizeHTML(thread.subject)}</span>` : ''}
          </div>
          <div class="message-preview">${sanitizeHTML(previewText)}</div>
        </div>
        ${callerIsAdmin ? `<button class="delete-thread-btn" onclick="event.stopPropagation(); deleteSupportThread('${thread.threadId}')" title="Delete thread">🗑️</button>` : ''}
      </div>
    `;
  }).join('');
}

window.openAdminReply = (threadId) => {
  if (!isStaff()) return;
  state.currentReplyUserId = threadId;

  // Mark messages as read
  state.supportMessages.forEach(m => {
    if (getTicketThreadId(m) === threadId && !m.read) {
      m.read = true;
      syncMessageToFirebase(m);
    }
  });
  localStorage.setItem('fishing_support_messages', JSON.stringify(state.supportMessages));

  // Get thread messages
  const thread = state.supportMessages.filter(m => getTicketThreadId(m) === threadId);
  const user = state.allUsers.find(u => u.id === threadId);
  const firstUserMsg = thread.find(m => m.from !== 'admin' && m.from !== 'staff_note' && !m.isInternalNote) || thread[0] || {};

  const displayName = user?.name || firstUserMsg.userName || 'Visitor';
  const displayEmail = user?.email || firstUserMsg.userEmail || '';
  const displaySubject = thread.map(m => parseTicketMessageMeta(m).subject).find(Boolean) || '';
  const isContact = thread.some(m => m.source === 'contact_page' || m.from === 'visitor');
  const isResolved = thread.some(m => m.resolved === true);

  document.getElementById('reply-to-user').textContent = displayName;

  const metaEl = document.getElementById('reply-ticket-meta');
  if (metaEl) {
    metaEl.style.display = 'flex';
    metaEl.innerHTML = `
      <div class="ticket-meta-row">
        <span class="ticket-source-badge ${isContact ? 'contact' : 'inapp'}">${isContact ? '📩 Footer Contact Form' : '💬 In-App Support Chat'}</span>
        ${isResolved ? '<span class="ticket-source-badge resolved">✅ Resolved</span>' : ''}
        ${displayEmail ? `<span><strong>Email:</strong> <a href="mailto:${encodeURIComponent(displayEmail)}" style="color: var(--accent-primary);">${sanitizeHTML(displayEmail)}</a></span>` : '<span style="color: var(--text-muted);">No email on file</span>'}
      </div>
      ${displaySubject ? `<div class="ticket-meta-row"><strong>Subject:</strong> <span>${sanitizeHTML(displaySubject)}</span></div>` : ''}
      ${isContact && displayEmail ? `<div class="ticket-meta-row" style="font-size: 0.78rem; color: var(--accent-warning);">Note: This visitor submitted via the public Contact Us page without logging in. Use "Email Visitor" to send a reply to their inbox, and log your reply below for team records.</div>` : ''}
    `;
  }

  renderTicketAssignmentUI(threadId);

  const emailBtn = document.getElementById('reply-via-email-btn');
  if (emailBtn) {
    if (displayEmail) {
      const mailSubject = encodeURIComponent(displaySubject ? `Re: ${displaySubject} - Irish Fishing Hub` : 'Support Reply - Irish Fishing Hub');
      const mailBody = encodeURIComponent(`Hi ${displayName},\n\nThank you for contacting Irish Fishing Hub.\n\n`);
      emailBtn.href = `mailto:${displayEmail}?subject=${mailSubject}&body=${mailBody}`;
      emailBtn.style.display = 'inline-flex';
    } else {
      emailBtn.style.display = 'none';
    }
  }

  const resolvedBtn = document.getElementById('reply-toggle-resolved-btn');
  if (resolvedBtn) {
    resolvedBtn.textContent = isResolved ? '🔄 Reopen Ticket' : '✅ Mark Resolved';
  }

  renderAdminReplyThread(thread);

  document.getElementById('admin-reply-modal').classList.add('active');
  loadAdminMessages(); // Refresh unread count
};

function renderAdminReplyThread(messages) {
  const threadEl = document.getElementById('admin-reply-thread');

  if (messages.length === 0) {
    threadEl.innerHTML = '<div class="empty-state"><p>No messages in this thread</p></div>';
    return;
  }

  threadEl.innerHTML = messages.map(m => {
    const time = new Date(m.timestamp).toLocaleString('en-GB', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
    });
    const meta = parseTicketMessageMeta(m);
    const isInternal = Boolean(m.isInternalNote || m.from === 'staff_note');
    const isStaffMsg = m.from === 'admin' || isInternal;
    const senderBadge = isInternal
      ? `🔒 INTERNAL STAFF NOTE • ${sanitizeHTML(m.senderName || 'Staff')} (${m.senderRole === 'moderator' ? 'Mod' : 'Admin'})`
      : isStaffMsg
        ? (m.senderName ? `${sanitizeHTML(m.senderName)} (${m.senderRole === 'moderator' ? 'Moderator' : 'Admin'})` : 'Support Team')
        : `${sanitizeHTML(m.userName || 'User')}${m.userEmail ? ` • ${sanitizeHTML(m.userEmail)}` : ''}`;

    return `
      <div class="thread-message ${isInternal ? 'internal-note' : (m.from === 'admin' ? 'admin' : 'user')}">
        <div style="font-size: 0.72rem; opacity: 0.9; font-weight: 700; margin-bottom: 4px;">${senderBadge}</div>
        ${meta.subject ? `<div style="font-size: 0.78rem; font-weight: 700; color: var(--accent-primary); margin-bottom: 4px;">Subject: ${sanitizeHTML(meta.subject)}</div>` : ''}
        <div>${sanitizeHTML(meta.body || m.text).replace(/\n/g, '<br>')}</div>
        <span class="time">${time}</span>
      </div>
    `;
  }).join('');

  threadEl.scrollTop = threadEl.scrollHeight;
}

window.closeAdminReplyModal = () => {
  document.getElementById('admin-reply-modal').classList.remove('active');
  state.currentReplyUserId = null;
};

window.toggleTicketResolved = () => {
  if (!isStaff() || !state.currentReplyUserId) return;
  const threadId = state.currentReplyUserId;
  const thread = state.supportMessages.filter(m => getTicketThreadId(m) === threadId);
  if (thread.length === 0) return;

  const currentlyResolved = thread.some(m => m.resolved === true);
  const nextResolved = !currentlyResolved;

  thread.forEach(m => {
    m.resolved = nextResolved;
    syncMessageToFirebase(m);
  });
  localStorage.setItem('fishing_support_messages', JSON.stringify(state.supportMessages));
  logModerationAction(
    nextResolved ? 'Ticket Resolved' : 'Ticket Reopened',
    `${nextResolved ? 'Marked ticket resolved' : 'Reopened ticket'} (${threadId})`,
    threadId
  );

  openAdminReply(threadId);
};

window.sendAdminReply = (isInternalNote = false) => {
  if (!isStaff()) return;
  const input = document.getElementById('admin-reply-input');
  const text = input.value.trim();
  if (!text || !state.currentReplyUserId) return;

  const threadId = state.currentReplyUserId;
  const thread = state.supportMessages.filter(m => getTicketThreadId(m) === threadId);
  const registeredUser = state.allUsers.find(u => u.id === threadId);
  const firstUserMsg = thread.find(m => m.from !== 'admin' && m.from !== 'staff_note' && !m.isInternalNote) || {};
  const callerRole = getUserRole(state.user);

  const msg = {
    id: (isInternalNote ? 'note_' : 'msg_') + Date.now(),
    userId: threadId,
    userName: isInternalNote ? 'Internal Note' : 'Support Team',
    userEmail: registeredUser?.email || firstUserMsg.userEmail || 'support@tides.ie',
    senderName: state.user?.name || 'Support Team',
    senderRole: callerRole,
    text: text,
    timestamp: Date.now(),
    from: isInternalNote ? 'staff_note' : 'admin',
    isInternalNote: Boolean(isInternalNote),
    read: true,
    readByUser: isInternalNote ? true : false
  };

  // Sync to Firebase (Real-time listener handles UI and localStorage)
  syncMessageToFirebase(msg);
  logModerationAction(
    isInternalNote ? 'Ticket Internal Note' : 'Ticket Reply Sent',
    `${isInternalNote ? 'Added internal note' : 'Sent reply'} on ticket ${threadId}`,
    registeredUser?.email || firstUserMsg.userEmail || threadId
  );

  input.value = '';

  if (!isInternalNote && registeredUser && firebaseDB && typeof sendNotification === 'function') {
    firebaseDB.ref('users/' + threadId).once('value', snap => {
      if (snap.exists() && snap.val().email) {
        sendNotification(
          snap.val().email,
          "Support Update 💬",
          `A ${callerRole === 'moderator' ? 'moderator' : 'staff member'} has replied to your support ticket.`
        );
      }
    });
  }
};

window.deleteSupportThread = (threadId) => {
  if (!isAdmin()) {
    return alert('Only admins can permanently delete support threads.');
  }
  if (!confirm('Are you sure you want to delete this entire message thread? This cannot be undone.')) return;

  const messagesToDelete = state.supportMessages.filter(m => getTicketThreadId(m) === threadId);

  messagesToDelete.forEach(m => {
    if (firebaseDB) {
      firebaseDB.ref('support_messages/' + m.id).remove()
        .catch(err => console.error('Error deleting message:', err));
    }
  });

  // Local state update (though Firebase listener will handle this too)
  state.supportMessages = state.supportMessages.filter(m => getTicketThreadId(m) !== threadId);
  localStorage.setItem('fishing_support_messages', JSON.stringify(state.supportMessages));
  logModerationAction('Ticket Deleted', `Deleted support thread ${threadId}`, threadId);

  // If we're currently replying to this user, close the modal
  if (state.currentReplyUserId === threadId) {
    closeAdminReplyModal();
  }

  loadAdminMessages();
};


// ============================================
// Shop Management Functions (Admin)
// ============================================
let editingShop = null;

window.openShopEditor = (shop) => {
  editingShop = shop;
  const modal = document.getElementById('shop-editor-modal');
  const title = document.getElementById('shop-editor-title');
  const deleteBtn = document.getElementById('delete-shop-btn');

  if (shop) {
    title.textContent = 'Edit Shop';
    deleteBtn.style.display = shop.id ? 'block' : 'none';
    document.getElementById('shop-id').value = shop.id || '';
    document.getElementById('shop-name').value = shop.name || '';
    document.getElementById('shop-county').value = shop.county || '';
    document.getElementById('shop-address').value = shop.address || '';
    document.getElementById('shop-phone').value = shop.phone || '';
    document.getElementById('shop-website').value = shop.website || '';
    document.getElementById('shop-lat').value = shop.lat || '';
    document.getElementById('shop-lon').value = shop.lng || shop.lon || '';
    document.getElementById('shop-rating').value = shop.rating || '';
    document.getElementById('shop-mode').value = shop.mode || 'sea';
  } else {
    title.textContent = 'Add New Shop';
    deleteBtn.style.display = 'none';
    document.getElementById('shop-id').value = '';
    document.getElementById('shop-name').value = '';
    document.getElementById('shop-county').value = '';
    document.getElementById('shop-address').value = '';
    document.getElementById('shop-phone').value = '';
    document.getElementById('shop-website').value = '';
    document.getElementById('shop-lat').value = '';
    document.getElementById('shop-lon').value = '';
    document.getElementById('shop-rating').value = '4.5';
    document.getElementById('shop-mode').value = 'sea';
  }

  modal.classList.add('active');
};

window.closeShopEditor = () => {
  document.getElementById('shop-editor-modal').classList.remove('active');
  editingShop = null;
};

window.saveShop = async (event) => {
  event.preventDefault();

  const existingId = document.getElementById('shop-id').value;
  const isNew = !existingId;

  const shopData = {
    id: isNew ? `shop_${Date.now()}` : existingId,
    name: document.getElementById('shop-name').value,
    county: document.getElementById('shop-county').value,
    address: document.getElementById('shop-address').value,
    phone: document.getElementById('shop-phone').value,
    website: document.getElementById('shop-website').value,
    lat: parseFloat(document.getElementById('shop-lat').value),
    lng: parseFloat(document.getElementById('shop-lon').value),
    rating: parseFloat(document.getElementById('shop-rating').value) || 4.5,
    mode: document.getElementById('shop-mode').value || 'sea',
    addedBy: state.user?.email || 'admin',
    addedAt: new Date().toISOString()
  };

  try {
    // Save to Firebase
    const path = `locations/${shopData.mode}/shops/${shopData.id}`;
    await firebase.database().ref(path).set(shopData);

    // Update local admin locations if admin panel is loaded
    if (adminLocations && adminLocations[shopData.mode]) {
      if (!adminLocations[shopData.mode].shops) {
        adminLocations[shopData.mode].shops = [];
      }
      const existingIdx = adminLocations[shopData.mode].shops.findIndex(s => s.id === shopData.id);
      if (existingIdx >= 0) {
        adminLocations[shopData.mode].shops[existingIdx] = shopData;
      } else {
        adminLocations[shopData.mode].shops.push(shopData);
      }
    }

    closeShopEditor();

    // Reload directory to show changes
    await loadNationalDirectory();

    // Reload admin map if it exists
    if (adminMap) {
      loadAdminLocations();
    }

    alert('Shop saved successfully!');
  } catch (err) {
    console.error('Failed to save shop:', err);
    alert('Failed to save shop. Please try again.');
  }
};

window.deleteShop = async () => {
  if (!editingShop || !editingShop.id) {
    alert('Cannot delete this shop.');
    return;
  }

  if (!confirm(`Are you sure you want to delete "${editingShop.name}"?`)) return;

  try {
    const mode = editingShop.mode || 'sea';
    const path = `locations/${mode}/shops/${editingShop.id}`;
    await firebase.database().ref(path).remove();

    // Remove from local state
    if (adminLocations && adminLocations[mode] && adminLocations[mode].shops) {
      adminLocations[mode].shops = adminLocations[mode].shops.filter(s => s.id !== editingShop.id);
    }

    closeShopEditor();

    // Reload directory
    await loadNationalDirectory();

    // Reload admin map if it exists
    if (adminMap) {
      loadAdminLocations();
    }

    alert('Shop deleted successfully!');
  } catch (err) {
    console.error('Failed to delete shop:', err);
    alert('Failed to delete shop. Please try again.');
  }
};

window.deleteShopFromDirectory = async (shopId, mode) => {
  // Find the shop to get its name for confirmation
  let shopName = 'this shop';
  try {
    const snapshot = await firebase.database().ref(`locations/${mode}/shops/${shopId}`).once('value');
    const shop = snapshot.val();
    if (shop) shopName = shop.name;
  } catch (err) {
    console.warn('Could not fetch shop name:', err);
  }

  if (!confirm(`Are you sure you want to delete "${shopName}"?`)) return;

  try {
    const path = `locations/${mode}/shops/${shopId}`;
    await firebase.database().ref(path).remove();

    // Remove from local state
    if (adminLocations && adminLocations[mode] && adminLocations[mode].shops) {
      adminLocations[mode].shops = adminLocations[mode].shops.filter(s => s.id !== shopId);
    }

    // Reload directory
    await loadNationalDirectory();

    // Reload admin map if it exists
    if (adminMap) {
      loadAdminLocations();
    }

    alert('Shop deleted successfully!');
  } catch (err) {
    console.error('Failed to delete shop:', err);
    alert('Failed to delete shop. Please try again.');
  }
};

// ============================================
// Username Editor (Admin)
// ============================================
window.openUsernameEditor = (userId, currentUsername, userEmail) => {
  if (!isStaff()) return;
  const targetUser = state.allUsers.find(u => u.id === userId);
  if (!isAdmin() && targetUser && getUserRole(targetUser) === 'admin') {
    return alert('Moderators cannot edit admin usernames.');
  }
  document.getElementById('username-edit-userid').value = userId;
  document.getElementById('username-edit-input').value = currentUsername;
  document.getElementById('username-edit-email').textContent = userEmail;
  document.getElementById('username-editor-modal').classList.add('active');
};

window.closeUsernameEditor = () => {
  document.getElementById('username-editor-modal').classList.remove('active');
};

window.saveUsername = async () => {
  if (!isStaff()) return;
  const userId = document.getElementById('username-edit-userid').value;
  const newUsername = document.getElementById('username-edit-input').value.trim();
  const targetUser = state.allUsers.find(u => u.id === userId);

  if (!isAdmin() && targetUser && getUserRole(targetUser) === 'admin') {
    return alert('Moderators cannot edit admin usernames.');
  }

  if (!newUsername) {
    alert('Username cannot be empty');
    return;
  }

  if (newUsername.length < 3) {
    alert('Username must be at least 3 characters');
    return;
  }

  try {
    // Update both name and username in Firebase so display name updates everywhere
    await firebase.database().ref(`users/${userId}`).update({
      name: newUsername,
      username: newUsername
    });

    if (targetUser) {
      targetUser.name = newUsername;
      targetUser.username = newUsername;
      saveAllUsersCache();
    }

    logModerationAction('Username Edited', `Changed username for ${targetUser?.email || userId} to "${newUsername}"`, targetUser?.email || userId);
    alert('Username updated successfully!');
    closeUsernameEditor();

    if (typeof loadUsersTable === 'function') {
      loadUsersTable();
    }
  } catch (error) {
    console.error('Error updating username:', error);
    alert('Failed to update username. Please try again.');
  }
};

// ============================================
// Admin Location Manager
// ============================================
let adminMap = null;
let adminMapMode = 'sea';
let adminMarkers = L.layerGroup();
let addLocationMode = false;
let editingLocation = null;

// adminLocations is declared globally in app.js so maps & custom spots load before admin.js is lazy-loaded.

function initAdminMap() {
  if (adminMap) {
    adminMap.invalidateSize();
    return;
  }

  const mapContainer = document.getElementById('admin-map');
  if (!mapContainer) return;

  adminMap = L.map('admin-map', {
    zoomSnap: 0,
    zoomDelta: 0.25,
    wheelPxPerZoomLevel: 60
  }).setView([53.5, -8.0], 7);
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: ''
  }).addTo(adminMap);

  adminMarkers.addTo(adminMap);

  // Click handler for adding locations
  adminMap.on('click', (e) => {
    if (addLocationMode) {
      openLocationEditor(null, e.latlng.lat, e.latlng.lng);
      disableAddLocationMode();
    }
  });

  loadAdminLocationsFromFirebase();
  loadAdminLocations();
}

window.setAdminMapMode = (mode) => {
  adminMapMode = mode;
  document.getElementById('admin-mode-sea').classList.toggle('active', mode === 'sea');
  document.getElementById('admin-mode-freshwater').classList.toggle('active', mode === 'freshwater');

  // Update type selector based on mode
  const typeSelect = document.getElementById('admin-location-type');
  if (mode === 'sea') {
    typeSelect.innerHTML = `
      <option value="pier">🎣 Pier</option>
      <option value="ramp">🚤 Boat Ramp</option>
      <option value="harbour">🛥️ Harbour</option>
      <option value="shop">🏠 Tackle Shop</option>
    `;
  } else {
    typeSelect.innerHTML = `
      <option value="spot">🐟 Fishing Spot</option>
      <option value="park">🌲 Park</option>
      <option value="ramp">🚤 Boat Ramp</option>
      <option value="pier">🎣 Pier</option>
      <option value="shop">🏠 Tackle Shop</option>
    `;
  }

  loadAdminLocations();
};

function loadAdminLocations() {
  adminMarkers.clearLayers();

  const typeIcons = {
    pier: '🎣', ramp: '🚤', harbour: '🛥️',
    spot: '🐟', park: '🌲', shop: '🏪'
  };

  // Get source arrays based on mode
  let locations = [];
  if (adminMapMode === 'sea') {
    locations = [
      ...PIERS.map(p => ({ ...p, type: 'pier', source: 'static' })),
      ...BOAT_RAMPS.map(r => ({ ...r, type: 'ramp', source: 'static' })),
      ...HARBOURS.map(h => ({ ...h, type: 'harbour', source: 'static' })),
      ...TACKLE_SHOPS.map(s => ({ ...s, type: 'shop', source: 'static' })),
      ...(adminLocations.sea.piers || []).map(p => ({ ...p, type: 'pier', source: 'firebase' })),
      ...(adminLocations.sea.ramps || []).map(r => ({ ...r, type: 'ramp', source: 'firebase' })),
      ...(adminLocations.sea.harbours || []).map(h => ({ ...h, type: 'harbour', source: 'firebase' })),
      ...(adminLocations.sea.shops || []).map(s => ({ ...s, type: 'shop', source: 'firebase' }))
    ];
  } else {
    locations = [
      ...FRESHWATER_SPOTS.map(s => ({ ...s, type: 'spot', source: 'static' })),
      ...FRESHWATER_PARKS.map(p => ({ ...p, type: 'park', source: 'static' })),
      ...FRESHWATER_RAMPS.map(r => ({ ...r, type: 'ramp', source: 'static' })),
      ...FRESHWATER_PIERS.map(p => ({ ...p, type: 'pier', source: 'static' })),
      ...(adminLocations.freshwater.spots || []).map(s => ({ ...s, type: 'spot', source: 'firebase' })),
      ...(adminLocations.freshwater.parks || []).map(p => ({ ...p, type: 'park', source: 'firebase' })),
      ...(adminLocations.freshwater.ramps || []).map(r => ({ ...r, type: 'ramp', source: 'firebase' })),
      ...(adminLocations.freshwater.piers || []).map(p => ({ ...p, type: 'pier', source: 'firebase' })),
      ...(adminLocations.freshwater.shops || []).map(s => ({ ...s, type: 'shop', source: 'firebase' }))
    ];
  }

  // Add markers
  locations.forEach(loc => {
    const longitude = loc.lon || loc.lng; // Handle both lon and lng
    if (!loc.lat || !longitude) return; // Skip if missing coordinates

    const icon = L.divIcon({
      className: 'admin-marker',
      html: `<div class="admin-marker-icon" data-source="${loc.source}">${typeIcons[loc.type] || '📍'}</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });

    const marker = L.marker([loc.lat, longitude], { icon })
      .bindPopup(`<strong>${loc.name}</strong><br><em>${loc.type}</em>`)
      .on('click', () => {
        if (!addLocationMode) {
          openLocationEditor({ ...loc, lon: longitude }); // Normalize to lon
        }
      });

    adminMarkers.addLayer(marker);
  });

  // Update location list with defensive null check
  const listContainer = document.getElementById('admin-location-list');
  if (listContainer) {
    renderAdminLocationList(locations);
  }
  const countEl = document.getElementById('admin-location-count');
  if (countEl) {
    countEl.textContent = `(${locations.length})`;
  }
}

function renderAdminLocationList(locations) {
  const container = document.getElementById('admin-location-list');
  if (!container) return;
  const typeIcons = { pier: '🎣', ramp: '🚤', harbour: '🛥️', spot: '🐟', park: '🌲', shop: '🏪' };

  container.innerHTML = locations.map(loc => {
    const longitude = loc.lon || loc.lng;
    const normalizedLoc = { ...loc, lon: longitude };
    return `
    <div class="location-list-item" onclick="flyToLocation(${loc.lat}, ${longitude})">
      <div class="location-info">
        <span>${typeIcons[loc.type] || '📍'}</span>
        <div>
          <div class="location-name">${loc.name}</div>
          <div class="location-type">${loc.type} ${loc.source === 'firebase' ? '(custom)' : '(built-in)'}</div>
        </div>
      </div>
      <div class="location-actions">
        <button class="action-btn" onclick="event.stopPropagation(); openLocationEditor(${JSON.stringify(normalizedLoc).replace(/"/g, '&quot;')})">✏️</button>
      </div>
    </div>
  `;
  }).join('');
}

window.flyToLocation = (lat, lon) => {
  if (adminMap) {
    adminMap.flyTo([lat, lon], 12);
  }
};

window.enableAddLocationMode = () => {
  addLocationMode = true;
  document.getElementById('add-location-btn').classList.add('active');
  document.getElementById('admin-map-instructions').style.display = 'block';
  if (adminMap) adminMap.getContainer().style.cursor = 'crosshair';
};

function disableAddLocationMode() {
  addLocationMode = false;
  document.getElementById('add-location-btn').classList.remove('active');
  document.getElementById('admin-map-instructions').style.display = 'none';
  if (adminMap) adminMap.getContainer().style.cursor = '';
}

window.openLocationEditor = (location, lat, lon) => {
  editingLocation = location;
  const modal = document.getElementById('location-editor-modal');
  const title = document.getElementById('location-editor-title');
  const deleteBtn = document.getElementById('delete-location-btn');
  const typeSelect = document.getElementById('location-type-edit');

  // Set type options based on current mode
  if (adminMapMode === 'sea') {
    typeSelect.innerHTML = `
    < option value = "pier" >🎣 Pier</option >
      <option value="ramp">🚤 Boat Ramp</option>
      <option value="harbour">🛥️ Harbour</option>
      <option value="shop">🏠 Tackle Shop</option>
  `;
  } else {
    typeSelect.innerHTML = `
    < option value = "spot" >🐟 Fishing Spot</option >
      <option value="park">🌲 Park</option>
      <option value="ramp">🚤 Boat Ramp</option>
      <option value="pier">🎣 Pier</option>
      <option value="shop">🏠 Tackle Shop</option>
  `;
  }

  if (location) {
    title.textContent = 'Edit Location';
    deleteBtn.style.display = 'block';
    document.getElementById('location-id').value = location.id || '';
    document.getElementById('location-name').value = location.name || '';
    document.getElementById('location-lat').value = location.lat || '';
    document.getElementById('location-lon').value = location.lon || '';
    typeSelect.value = location.type || 'pier';
    document.getElementById('location-description').value = location.description || '';
  } else {
    title.textContent = 'Add Location';
    deleteBtn.style.display = 'none';
    document.getElementById('location-id').value = '';
    document.getElementById('location-name').value = '';
    document.getElementById('location-lat').value = lat || '';
    document.getElementById('location-lon').value = lon || '';
    typeSelect.value = document.getElementById('admin-location-type').value;
    document.getElementById('location-description').value = '';
  }

  document.getElementById('location-mode').value = adminMapMode;
  modal.classList.add('active');
};

window.closeLocationEditor = () => {
  document.getElementById('location-editor-modal').classList.remove('active');
  editingLocation = null;
};

window.saveLocation = async (event) => {
  event.preventDefault();

  // Generate new ID if editing a built-in location (which has no ID) or if no ID exists
  const existingId = document.getElementById('location-id').value;
  const isNewOrBuiltIn = !existingId || (editingLocation && editingLocation.source === 'static');

  const locationData = {
    id: isNewOrBuiltIn ? `loc_${Date.now()}` : existingId,
    name: document.getElementById('location-name').value,
    lat: parseFloat(document.getElementById('location-lat').value),
    lon: parseFloat(document.getElementById('location-lon').value),
    type: document.getElementById('location-type-edit').value,
    mode: document.getElementById('location-mode').value,
    description: document.getElementById('location-description').value,
    country: state.currentRegion,
    addedBy: state.user?.email || 'admin',
    addedAt: new Date().toISOString(),
    originalName: editingLocation?.source === 'static' ? editingLocation.name : null
  };

  try {
    // Save to Firebase
    const path = `locations/${locationData.mode}/${locationData.type}s/${locationData.id}`;
    await firebaseDB.ref(path).set(locationData);

    // Update local state
    const typeKey = locationData.type + 's';
    if (!adminLocations[locationData.mode][typeKey]) {
      adminLocations[locationData.mode][typeKey] = [];
    }

    const existingIdx = adminLocations[locationData.mode][typeKey].findIndex(l => l.id === locationData.id);
    if (existingIdx >= 0) {
      adminLocations[locationData.mode][typeKey][existingIdx] = locationData;
    } else {
      adminLocations[locationData.mode][typeKey].push(locationData);
    }

    closeLocationEditor();
    loadAdminLocations();
    alert('Location saved successfully!');
  } catch (err) {
    console.error('Failed to save location:', err);
    alert('Failed to save location. Please try again.');
  }
};

window.deleteLocation = async () => {
  if (!editingLocation || !editingLocation.id) return;

  if (!confirm(`Are you sure you want to delete "${editingLocation.name}" ? `)) return;

  try {
    const path = `locations/${editingLocation.mode || adminMapMode}/${editingLocation.type}s/${editingLocation.id}`;
    await firebaseDB.ref(path).remove();

    // Remove from local state
    const typeKey = editingLocation.type + 's';
    const mode = editingLocation.mode || adminMapMode;
    adminLocations[mode][typeKey] = (adminLocations[mode][typeKey] || []).filter(l => l.id !== editingLocation.id);

    closeLocationEditor();
    loadAdminLocations();
    alert('Location deleted successfully!');
  } catch (err) {
    console.error('Failed to delete location:', err);
    alert('Failed to delete location. Please try again.');
  }
};

async function loadAdminLocationsFromFirebase() {
  try {
    const snapshot = await firebase.database().ref('locations').once('value');
    const data = snapshot.val();

    if (data) {
      // Sea locations
      if (data.sea) {
        adminLocations.sea.piers = Object.values(data.sea.piers || {});
        adminLocations.sea.ramps = Object.values(data.sea.ramps || {});
        adminLocations.sea.harbours = Object.values(data.sea.harbours || {});
        adminLocations.sea.shops = Object.values(data.sea.shops || {});
      }

      // Freshwater locations
      if (data.freshwater) {
        adminLocations.freshwater.spots = Object.values(data.freshwater.spots || {});
        adminLocations.freshwater.parks = Object.values(data.freshwater.parks || {});
        adminLocations.freshwater.ramps = Object.values(data.freshwater.ramps || {});
        adminLocations.freshwater.piers = Object.values(data.freshwater.piers || {});
        adminLocations.freshwater.shops = Object.values(data.freshwater.shops || {});
      }
    }

    loadAdminLocations();
  } catch (err) {
    console.warn('Failed to load locations from Firebase:', err);
  }
}


window.toggleAdminDropdown = (userId) => {
  document.querySelectorAll('.util-dropdown').forEach(d => {
    if (d.id !== `dropdown-${userId}`) d.classList.remove('active');
  });
  const dropdown = document.getElementById(`dropdown-${userId}`);
  if (dropdown) dropdown.classList.toggle('active');
};

document.addEventListener('click', (e) => {
  if (!e.target.closest('.util-dropdown')) {
    document.querySelectorAll('.util-dropdown').forEach(d => d.classList.remove('active'));
  }
});

window.toggleAdminSearch = () => {
  const container = document.getElementById('admin-search-container');
  const input = document.getElementById('admin-user-search');
  if (container) {
    container.classList.toggle('active');
    if (container.classList.contains('active')) {
      input.focus();
    }
  }
};

// [ADMIN] Global admin state
let emailTarget = null;

const EMAIL_TEMPLATES = {
  welcome: {
    subject: "Welcome to Irish Fishing Hub! 🎣",
    body: "Hi there,\n\nWelcome to the Irish Fishing Hub community! We're thrilled to have you on board.\n\nAs a member, you now have access to:\n- Real-time Tide Data for stations across Ireland\n- Sea & Coastal Weather Forecasts\n- Our community Catch Feed to share your success\n- A detailed Directory of local fishing shops and services\n\nYou can review our Terms & Conditions and Privacy Policy at any time via the links at the bottom of our website.\n\nTight lines!\nThe Irish Fishing Hub Team"
  },
  update: {
    subject: "Irish Fishing Hub App Update 🚀",
    body: "Hello Anglers,\n\nWe've just pushed a small update to improve your experience on the Hub! \n\nWhat's new:\n- Refined mobile navigation and performance\n- New \"Utilities\" dashboard for faster account management\n- Updated legal disclosures\n\nYou can check out our latest Terms and Privacy Policy at the bottom of the page. Refresh your app now to see the latest version.\n\nHappy Fishing!"
  },
  sponsorship: {
    subject: "🌊 Big Update & Exciting Sponsorship Opportunities! 🎣",
    body: "Hi Anglers,\n\nWe've just pushed a significant update to the Irish Fishing Hub!\n\nWhat's New:\n- 🤝 New Sponsor Banner: A sleek, scrolling display on the main dashboard showcasing local fishing businesses.\n- ⚡ Performance Boost: Faster load times for tide charts and community catches.\n- 📱 Refined Dashboard Layout: Our dashboard banner now spans the full screen with a modern, pill-shaped design.\n\n🤝 WE ARE OPEN FOR SPONSORS!\nAre you a local fishing shop, charter boat, or outdoor brand? We are now officially looking for sponsors to join our growing community of thousands of active Irish anglers.\n\nWhat sponsors get:\n- High-visibility dashboard placement.\n- Dedicated brand profiles with direct contact links.\n- Direct engagement with a targeted audience.\n\nIf you're interested in partnering with us, simply reply to this email or contact us at irishfishinghub@gmail.com!\n\nTight lines,\nThe Irish Fishing Hub Team"
  },
  legal: {
    subject: "Important: Updates to our Privacy and Terms ⚖️",
    body: "Dear Member,\n\nWe've recently updated our Privacy Policy and Terms & Conditions (Effective Feb 4, 2026).\n\nKey changes include:\n- Removal of all third-party advertising redirects\n- Updated data protection policies\n\nYou can review the updated documents via the links in the footer at the bottom of our website.\n\nThank you for being part of our community and helping us keep the Hub running."
  },
  custom: { subject: "", body: "" }
};

function getFilteredBroadcastRecipients(audience = 'all') {
  const seen = new Set();
  return (state.allUsers || []).filter((u) => {
    if (!u || typeof u !== 'object' || u.active === false) return false;
    const email = String(u.email || '').trim().toLowerCase();
    if (!email || !email.includes('@') || seen.has(email)) return false;
    if (audience === 'verified' && u.emailVerified !== true) return false;
    if (audience === 'unverified' && u.emailVerified === true) return false;
    seen.add(email);
    return true;
  });
}

window.updateEmailAudienceSummary = () => {
  const countEl = document.getElementById('email-total-members');
  const sendBtn = document.getElementById('btn-send-direct-email');
  if (emailTarget) {
    if (countEl) countEl.innerHTML = `Single Recipient: <span style="color:var(--primary-color)">${sanitizeHTML(emailTarget)}</span>`;
    if (sendBtn) sendBtn.textContent = '📤 Send Directly';
    return;
  }
  const audience = document.getElementById('email-audience-select')?.value || 'all';
  const recipients = getFilteredBroadcastRecipients(audience);
  const label = audience === 'verified' ? 'Verified Members' : (audience === 'unverified' ? 'Unverified Members' : 'Active Members');
  if (countEl) countEl.textContent = `${recipients.length} ${label}`;
  if (sendBtn) sendBtn.textContent = `🚀 Send to ${recipients.length} Member${recipients.length === 1 ? '' : 's'}`;
};

window.openEmailCenter = (email = null) => {
  if (!isAdmin()) return alert('Only admins can access the Communication Center.');
  const center = document.getElementById('admin-email-center');
  if (center) {
    center.style.display = 'block';
    emailTarget = email;

    const audienceBox = document.getElementById('email-audience-box');
    if (audienceBox) audienceBox.style.display = email ? 'none' : '';
    const statusEl = document.getElementById('email-status-text');
    if (statusEl) statusEl.textContent = '';

    if (email) {
      loadEmailTemplate('welcome');
    } else {
      const sel = document.getElementById('email-audience-select');
      if (sel) sel.value = 'all';
      loadEmailTemplate('update');
    }
    updateEmailAudienceSummary();

    center.scrollIntoView({ behavior: 'smooth' });
  }
};

window.closeEmailCenter = () => {
  const center = document.getElementById('admin-email-center');
  if (center) center.style.display = 'none';
};

window.loadEmailTemplate = (type) => {
  const template = EMAIL_TEMPLATES[type] || EMAIL_TEMPLATES.custom;
  document.getElementById('email-subject').value = template.subject;
  document.getElementById('email-body').value = template.body;
  document.querySelectorAll('.template-btn').forEach(btn => {
    const isThisOne = (type === 'update' && btn.id === 'btn-temp-update') ||
      (type === 'legal' && btn.id === 'btn-temp-legal') ||
      (type === 'welcome' && btn.id === 'btn-temp-welcome') ||
      (type === 'sponsorship' && btn.id === 'btn-temp-sponsor') ||
      (type === 'custom' && btn.id === 'btn-temp-custom');
    btn.classList.toggle('active', isThisOne);
  });
};

function formatEmailBodyPreviewHtml(rawText) {
  const esc = (s) => String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const lines = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  return lines.map((line) => {
    if (line.trim() === '') {
      return '<div style="height:18px; line-height:18px; font-size:18px;">&nbsp;</div>';
    }
    let formatted = esc(line)
      .replace(/^ +/g, (m) => '&nbsp;'.repeat(m.length))
      .replace(/  +/g, (m) => ' ' + '&nbsp;'.repeat(m.length - 1))
      .replace(/(https?:\/\/[^\s<>"']+)/gi, '<a href="$1" target="_blank" rel="noopener noreferrer" style="color:#00d4ff; text-decoration:underline;">$1</a>');
    const isBullet = /^\s*([-•*]|\d+\.)\s+/.test(line);
    const indentStyle = isBullet ? 'padding-left:14px;' : '';
    return `<p style="margin:0 0 8px 0; padding:0; ${indentStyle} font-family:Arial, Helvetica, sans-serif; font-size:15px; line-height:1.7; color:#e2e8f0; white-space:pre-wrap; word-wrap:break-word;">${formatted}</p>`;
  }).join('\n');
}

window.sendTestEmailToAdmin = async () => {
  if (!isAdmin()) return;
  const subject = document.getElementById('email-subject').value.trim();
  const body = document.getElementById('email-body').value;
  const statusEl = document.getElementById('email-status-text');
  const testBtn = document.getElementById('btn-send-test-email');

  if (!subject || !body.trim()) {
    return alert('Please provide both a subject and a message body first.');
  }

  if (testBtn) {
    testBtn.disabled = true;
    testBtn.textContent = '⏳ Sending Test...';
  }
  if (statusEl) statusEl.textContent = 'Sending test email to your admin inbox...';

  try {
    const token = await getAdminIdToken();
    const res = await fetch(`${getAdminApiBase()}/api/send-email`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ mode: 'test', subject, body })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    if (statusEl) statusEl.textContent = `✅ Test email sent to ${data.recipient}!`;
    alert(`✅ Test email sent to ${data.recipient}!\n\nCheck your inbox to verify the spacing and formatting before sending to members.`);
  } catch (err) {
    console.error('Test email failed:', err);
    if (statusEl) statusEl.textContent = `❌ ${err.message}`;
    alert('Failed to send test email: ' + (err.message || 'Please try again.'));
  } finally {
    if (testBtn) {
      testBtn.disabled = false;
      testBtn.textContent = '🧪 Send Test to Me';
    }
  }
};

window.broadcastEmailToAll = async () => {
  if (!isAdmin()) return alert('Only admins can send emails.');
  const subject = document.getElementById('email-subject').value.trim();
  // Preserve exact spacing, leading spaces, and blank lines
  const body = document.getElementById('email-body').value;
  const statusEl = document.getElementById('email-status-text');
  const sendBtn = document.getElementById('btn-send-direct-email');

  if (!subject || !body.trim()) {
    alert('Please provide both a subject and a message body.');
    return;
  }

  const audience = document.getElementById('email-audience-select')?.value || 'all';
  const payload = emailTarget
    ? { mode: 'single', to: emailTarget, subject, body }
    : { mode: 'broadcast', audience, subject, body };

  if (emailTarget) {
    if (!confirm(`📤 SEND EMAIL DIRECTLY\n\nRecipient: ${emailTarget}\nSubject: ${subject}\n\nThis will send immediately from irishfishinghub@gmail.com with all your paragraph spacing preserved.\n\nClick OK to send now.`)) return;
  } else {
    const targetUsers = getFilteredBroadcastRecipients(audience);
    const audienceLabel = audience === 'verified' ? 'verified members' : (audience === 'unverified' ? 'unverified members' : 'active members');
    if (!confirm(`🚀 SEND BROADCAST DIRECTLY\n\nAudience: ${targetUsers.length} ${audienceLabel} (sent privately via BCC)\nSubject: ${subject}\n\nThis will send immediately from irishfishinghub@gmail.com with all your paragraph spacing preserved.\n\nClick OK to send now.`)) return;
  }

  if (sendBtn) {
    sendBtn.disabled = true;
    sendBtn.textContent = '⏳ Sending...';
  }
  if (statusEl) statusEl.textContent = emailTarget ? `Sending directly to ${emailTarget}...` : 'Sending broadcast directly via Irish Fishing Hub mail server...';

  try {
    const token = await getAdminIdToken();
    const res = await fetch(`${getAdminApiBase()}/api/send-email`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }

    const nowLabel = new Date().toLocaleString('en-GB');
    document.getElementById('email-last-sent').textContent = nowLabel;

    if (emailTarget) {
      statusEl.textContent = `✅ Email sent directly to ${emailTarget}!`;
      logModerationAction('Direct Email Sent', `Sent "${subject}" directly to ${emailTarget}`, emailTarget);
      alert(`✅ Email sent directly to ${emailTarget}!`);
    } else {
      const skippedNote = data.skippedCount > 0 ? ` (${data.skippedCount} invalid/typo address${data.skippedCount === 1 ? '' : 'es'} skipped)` : '';
      const failedNote = Array.isArray(data.failedBatches) && data.failedBatches.length > 0
        ? `\n⚠️ ${data.failedBatches.length} batch(es) failed — check logs.`
        : '';
      statusEl.textContent = `✅ Sent directly to ${data.sentCount} member(s) across ${data.batchCount} batch(es)!${skippedNote}`;
      logModerationAction('Direct Broadcast Sent', `Sent "${subject}" to ${data.sentCount} members (${audience})`, `${data.sentCount} members`);
      alert(`✅ Broadcast sent directly to ${data.sentCount} member(s)!${skippedNote}${failedNote}`);
    }
  } catch (err) {
    console.error('Direct email send failed:', err);
    if (statusEl) statusEl.textContent = `❌ Send failed: ${err.message}`;
    alert('Failed to send email: ' + (err.message || 'Please check server logs and try again.'));
  } finally {
    if (sendBtn) sendBtn.disabled = false;
    updateEmailAudienceSummary();
  }
};

window.copyAllEmails = async () => {
  const statusEl = document.getElementById('email-status-text');
  try {
    if (emailTarget) {
      await navigator.clipboard.writeText(emailTarget);
      statusEl.textContent = `📋 Copied 1 email to clipboard`;
    } else {
      const audience = document.getElementById('email-audience-select')?.value || 'all';
      const recipients = getFilteredBroadcastRecipients(audience);
      const allEmails = recipients.map(u => u.email).join(', ');
      await navigator.clipboard.writeText(allEmails);
      statusEl.textContent = `📋 Copied ${recipients.length} emails to clipboard`;
    }
  } catch (err) {
    console.error('Failed to copy emails: ', err);
    alert('Failed to copy emails to clipboard.');
  }
};

window.testEmailPreview = () => {
  const subject = document.getElementById('email-subject').value || '(No Subject)';
  const body = document.getElementById('email-body').value || '(No Body)';
  const safeSubject = sanitizeHTML(subject);
  const bodyHtml = formatEmailBodyPreviewHtml(body);
  const previewWindow = window.open('', '_blank');
  if (!previewWindow) return alert('Pop-up blocked — please allow pop-ups to preview the email.');
  previewWindow.document.write(`<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Preview: ${safeSubject}</title></head>
<body style="margin:0; padding:24px 12px; background-color:#07111e; font-family:Arial, Helvetica, sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:620px; margin:0 auto; background-color:#0d1b2a; color:#e2e8f0; border-radius:14px; border:1px solid #1e3a5f; overflow:hidden;">
    <tr>
      <td align="center" style="background-color:#0a192f; padding:24px 28px; border-bottom:1px solid #1e3a5f;">
        <h1 style="margin:0; color:#00d4ff; font-size:22px; font-weight:700;">Irish Fishing Hub</h1>
        <p style="margin:6px 0 0; color:#94a3b8; font-size:13px;">${safeSubject}</p>
      </td>
    </tr>
    <tr>
      <td style="padding:30px 30px 26px 30px; background-color:#0d1b2a;">
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td align="center" style="background-color:#091524; padding:18px 24px; border-top:1px solid #1e3a5f; font-size:12px; color:#94a3b8;">
        Sent from <strong style="color:#cbd5e1;">Irish Fishing Hub</strong> &bull; <span style="color:#00d4ff;">irishfishinghub.com</span>
      </td>
    </tr>
  </table>
</body>
</html>`);
  previewWindow.document.close();
};

// ============================================
// Admin Blog Management
// ============================================
window.publishBlogPost = () => {
  if (!isAdmin()) return alert('Only admins can publish blog posts.');

  const title = document.getElementById('admin-blog-title').value;
  const snippet = document.getElementById('admin-blog-snippet').value;
  const content = document.getElementById('admin-blog-content').value;
  const image = document.getElementById('admin-blog-image').value;

  if (!title || !content) return alert('Title and Content are required!');

  const newPost = {
    id: 'blog_' + Date.now(),
    title: title,
    snippet: snippet,
    content: content,
    image: image || null,
    author: state.user.name,
    date: Date.now()
  };

  if (typeof firebaseDB !== 'undefined') {
    firebaseDB.ref('blogPosts/' + newPost.id).set(newPost)
      .then(() => {
        alert('Blog Post Published Successfully!');
        document.getElementById('admin-blog-title').value = '';
        document.getElementById('admin-blog-snippet').value = '';
        document.getElementById('admin-blog-content').value = '';
        document.getElementById('admin-blog-image').value = '';
        if (typeof loadAdminBlogPosts === 'function') loadAdminBlogPosts();
      })
      .catch(err => alert('Failed to publish: ' + err.message));
  } else {
    alert('Firebase not connected. Cannot publish right now.');
  }
};

window.loadAdminBlogPosts = () => {
  if (!isAdmin()) return;
  const listEl = document.getElementById('admin-blog-posts-list');
  if (!listEl) return;

  listEl.innerHTML = '<p style="color:var(--text-muted); font-size:0.9rem;">Loading posts...</p>';

  if (typeof firebaseDB !== 'undefined') {
    firebaseDB.ref('blogPosts').once('value').then(snapshot => {
      const posts = [];
      snapshot.forEach(child => posts.push(child.val()));

      if (posts.length === 0) {
        listEl.innerHTML = '<p style="color:var(--text-muted); font-size:0.9rem;">No published posts found.</p>';
        return;
      }

      posts.sort((a, b) => b.date - a.date);
      let html = '';
      posts.forEach(post => {
        const dateStr = new Date(post.date).toLocaleDateString();
        html += `
          <div style="background:rgba(0,0,0,0.2); border:1px solid rgba(255,255,255,0.05); border-radius:8px; padding:10px; display:flex; justify-content:space-between; align-items:center;">
            <div>
              <strong style="display:block; color:var(--accent-primary);">${post.title}</strong>
              <span style="font-size:0.8rem; color:var(--text-muted);">${dateStr}</span>
            </div>
            <button class="btn btn-sm btn-danger" onclick="deleteBlogPost('${post.id}')" title="Delete Post">🗑️</button>
          </div>
        `;
      });
      listEl.innerHTML = html;
    }).catch(err => {
      listEl.innerHTML = '<p style="color:red; font-size:0.9rem;">Error loading posts.</p>';
    });
  }
};

window.deleteBlogPost = (id) => {
  if (!isAdmin()) return;
  if (!confirm('Are you sure you want to delete this blog post?')) return;

  if (typeof firebaseDB !== 'undefined') {
    firebaseDB.ref('blogPosts/' + id).remove()
      .then(() => {
        alert('Blog post deleted.');
        loadAdminBlogPosts();
      })
      .catch(err => alert('Failed to delete: ' + err.message));
  }
};

// ============================================
// Admin Badge Logic
// ============================================
window.adminAwardBadge = async () => {
  if (!isAdmin()) return;
  const targetId = document.getElementById('admin-badge-userid').value.trim();
  const badgeType = document.getElementById('admin-badge-type').value;

  if (!targetId) return alert('Please enter a User ID.');

  try {
    const userRef = firebaseDB.ref('users/' + targetId);
    const snapshot = await userRef.once('value');

    if (!snapshot.exists()) {
      return alert('User not found!');
    }

    const userData = snapshot.val();
    let badges = userData.badges ? (Array.isArray(userData.badges) ? userData.badges : (typeof userData.badges === 'string' ? [userData.badges] : Object.values(userData.badges))) : [];

    if (!badges.includes(badgeType)) {
      badges.push(badgeType);
      await userRef.update({ badges });
      alert('Successfully awarded "' + badgeType + '" to ' + (userData.name || targetId));

      // Update local state.allUsers if loaded
      const userIdx = state.allUsers.findIndex(u => u.id === targetId);
      if (userIdx !== -1) {
        state.allUsers[userIdx].badges = badges;
        renderCatchFeed(); // re-render to show badge immediately
      }
    } else {
      alert('User already has this badge.');
    }
  } catch (err) {
    alert('Error awarding badge: ' + err.message);
  }
};



window.removeBadgeFromList = async (userId, userName) => {
  if (!isAdmin()) return;
  const badgeType = 'Fish of the Month';

  if (!confirm('Are you sure you want to remove "Fish of the Month" from ' + userName + '?')) return;

  try {
    const userRef = firebaseDB.ref('users/' + userId);
    const snapshot = await userRef.once('value');

    if (!snapshot.exists()) return alert('User not found!');

    const userData = snapshot.val();
    let badges = userData.badges ? (Array.isArray(userData.badges) ? userData.badges : (typeof userData.badges === 'string' ? [userData.badges] : Object.values(userData.badges))) : [];

    if (badges.includes(badgeType)) {
      badges = badges.filter(b => b !== badgeType);
      await userRef.update({ badges });
      alert('Successfully removed "' + badgeType + '" from ' + userName);

      const userIdx = state.allUsers.findIndex(u => u.id === userId);
      if (userIdx !== -1) {
        state.allUsers[userIdx].badges = badges;
        renderCatchFeed();
        loadUsersTable(); // re-render the table to toggle the button back
      }
    } else {
      alert('User does not have this badge.');
    }
  } catch (err) {
    alert('Error removing badge: ' + err.message);
  }
};

window.awardBadgeFromList = async (userId, userName) => {
  if (!isAdmin()) return;
  const badgeType = 'Fish of the Month';

  if (!confirm('Are you sure you want to award "Fish of the Month" to ' + userName + '?')) return;

  try {
    const userRef = firebaseDB.ref('users/' + userId);
    const snapshot = await userRef.once('value');

    if (!snapshot.exists()) {
      return alert('User not found!');
    }

    const userData = snapshot.val();
    let badges = userData.badges ? (Array.isArray(userData.badges) ? userData.badges : (typeof userData.badges === 'string' ? [userData.badges] : Object.values(userData.badges))) : [];

    if (!badges.includes(badgeType)) {
      badges.push(badgeType);
      await userRef.update({ badges });
      alert('Successfully awarded "' + badgeType + '" to ' + userName);

      const userIdx = state.allUsers.findIndex(u => u.id === userId);
      if (userIdx !== -1) {
        state.allUsers[userIdx].badges = badges;
        renderCatchFeed();
        loadUsersTable();
      }
    } else {
      alert('User already has this badge.');
    }
  } catch (err) {
    alert('Error awarding badge: ' + err.message);
  }
};

window.removeAmbassadorBadge = async (userId, userName) => {
  if (!isAdmin()) return;
  const badgeType = 'Ambassador';

  if (!confirm('Are you sure you want to remove "Ambassador" from ' + userName + '?')) return;

  try {
    const userRef = firebaseDB.ref('users/' + userId);
    const snapshot = await userRef.once('value');

    if (!snapshot.exists()) return alert('User not found!');

    const userData = snapshot.val();
    let badges = userData.badges ? (Array.isArray(userData.badges) ? userData.badges : (typeof userData.badges === 'string' ? [userData.badges] : Object.values(userData.badges))) : [];

    if (badges.includes(badgeType)) {
      badges = badges.filter(b => b !== badgeType);
      await userRef.update({ badges });
      alert('Successfully removed "' + badgeType + '" from ' + userName);

      const userIdx = state.allUsers.findIndex(u => u.id === userId);
      if (userIdx !== -1) {
        state.allUsers[userIdx].badges = badges;
        renderCatchFeed();
        loadUsersTable();
      }
    } else {
      alert('User does not have this badge.');
    }
  } catch (err) {
    alert('Error removing badge: ' + err.message);
  }
};

window.awardAmbassadorBadge = async (userId, userName) => {
  if (!isAdmin()) return;
  const badgeType = 'Ambassador';

  if (!confirm('Are you sure you want to award "Ambassador" to ' + userName + '?')) return;

  try {
    const userRef = firebaseDB.ref('users/' + userId);
    const snapshot = await userRef.once('value');

    if (!snapshot.exists()) {
      return alert('User not found!');
    }

    const userData = snapshot.val();
    let badges = userData.badges ? (Array.isArray(userData.badges) ? userData.badges : (typeof userData.badges === 'string' ? [userData.badges] : Object.values(userData.badges))) : [];

    if (!badges.includes(badgeType)) {
      badges.push(badgeType);
      await userRef.update({ badges });
      alert('Successfully awarded "' + badgeType + '" to ' + userName);

      const userIdx = state.allUsers.findIndex(u => u.id === userId);
      if (userIdx !== -1) {
        state.allUsers[userIdx].badges = badges;
        renderCatchFeed();
        loadUsersTable();
      }
    } else {
      alert('User already has this badge.');
    }
  } catch (err) {
    alert('Error awarding badge: ' + err.message);
  }
};

// ==========================================
// ADMIN CLUB APPROVALS & MOD PRE-SCREENING
// ==========================================
function renderClubRecommendationBanner(rec) {
  if (!rec || !rec.decision) return '';
  const isDeny = rec.decision === 'deny';
  const label = isDeny ? '👎 Moderator Recommended DENY' : '👍 Moderator Recommended APPROVE';
  const noteHtml = rec.note ? ` — "${sanitizeHTML(rec.note)}"` : '';
  return `
    <div class="mod-rec-banner ${isDeny ? 'deny' : ''}">
      <strong>${label}</strong> by ${sanitizeHTML(rec.by || 'Moderator')}${noteHtml}
    </div>
  `;
}

window.loadAdminPendingClubs = () => {
  if (!isStaff()) return;
  const callerIsAdmin = isAdmin();
  const list = document.getElementById('admin-pending-clubs-list');
  const nameList = document.getElementById('admin-pending-name-changes-list');

  if (list) {
    const pending = allClubs.filter(c => c.status === 'pending');
    if (pending.length === 0) {
      list.innerHTML = '<p style="color: var(--text-muted);">No pending clubs.</p>';
    } else {
      list.innerHTML = pending.map(c => `
        <div style="background: rgba(0,0,0,0.2); border: 1px solid var(--border-glass); border-radius: 8px; padding: 15px; margin-bottom: 10px;">
          <strong style="font-size: 1.1rem; color: #ffab00;">${sanitizeHTML(c.name)}</strong><br>
          <small style="color: var(--text-muted);">📍 ${sanitizeHTML(c.location)} • 🎣 ${sanitizeHTML(c.type || 'Unknown')} • 👤 ${sanitizeHTML(c.ownerEmail)}</small><br>
          <p style="font-size: 0.9rem; margin: 10px 0;">${sanitizeHTML(c.description || 'No description')}</p>
          ${renderClubRecommendationBanner(c.modRecommendation)}
          <div style="display: flex; gap: 10px; flex-wrap: wrap; margin-top: 8px;">
            ${callerIsAdmin ? `
              <button class="btn btn-sm btn-primary" onclick="approveClub('${c.id}')">✅ Approve</button>
              <button class="btn btn-sm btn-danger" onclick="denyClub('${c.id}')">❌ Deny</button>
            ` : `
              <button class="btn btn-sm btn-primary" onclick="recommendClubAction('${c.id}', 'approve')">👍 Recommend Approve</button>
              <button class="btn btn-sm btn-danger" onclick="recommendClubAction('${c.id}', 'deny')">👎 Recommend Deny</button>
            `}
          </div>
        </div>
      `).join('');
    }
  }

  if (nameList) {
    const nameChanges = allClubs.filter(c => c.status === 'approved' && c.pendingNameChange);
    if (nameChanges.length === 0) {
      nameList.innerHTML = '<p style="color: var(--text-muted);">No pending name changes.</p>';
    } else {
      nameList.innerHTML = nameChanges.map(c => `
        <div style="background: rgba(0,0,0,0.2); border: 1px solid var(--border-glass); border-radius: 8px; padding: 15px; margin-bottom: 10px;">
          <strong style="font-size: 1rem; color: var(--text-main);"><span style="text-decoration: line-through; opacity: 0.7;">${sanitizeHTML(c.name)}</span> ➡️ <span style="color: #ffab00;">${sanitizeHTML(c.pendingNameChange)}</span></strong><br>
          <small style="color: var(--text-muted);">👤 Requested by ${sanitizeHTML(c.ownerEmail)}</small>
          ${renderClubRecommendationBanner(c.nameChangeModRecommendation)}
          <div style="display: flex; gap: 10px; margin-top: 10px; flex-wrap: wrap;">
            ${callerIsAdmin ? `
              <button class="btn btn-sm btn-primary" onclick="approveClubNameChange('${c.id}')">✅ Approve Change</button>
              <button class="btn btn-sm btn-danger" onclick="denyClubNameChange('${c.id}')">❌ Deny Change</button>
            ` : `
              <button class="btn btn-sm btn-primary" onclick="recommendClubNameChangeAction('${c.id}', 'approve')">👍 Recommend Approve</button>
              <button class="btn btn-sm btn-danger" onclick="recommendClubNameChangeAction('${c.id}', 'deny')">👎 Recommend Deny</button>
            `}
          </div>
        </div>
      `).join('');
    }
  }

  const activeList = document.getElementById('admin-active-clubs-list');
  if (activeList && callerIsAdmin) {
    const active = allClubs.filter(c => c.status === 'approved');
    if (active.length === 0) {
      activeList.innerHTML = '<p style="color: var(--text-muted);">No active clubs.</p>';
    } else {
      activeList.innerHTML = active.map(c => `
        <div style="background: rgba(0,0,0,0.2); border: 1px solid var(--border-glass); border-radius: 8px; padding: 15px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <strong style="font-size: 1.1rem; color: var(--text-main);">${sanitizeHTML(c.name)}</strong><br>
            <small style="color: var(--text-muted);">📍 ${sanitizeHTML(c.location)} • 👥 ${c.members ? c.members.length : 1} Members • 👤 ${sanitizeHTML(c.ownerEmail)}</small>
          </div>
          <div style="display: flex; gap: 10px;">
            <button class="btn btn-sm btn-outline" style="border-color:var(--accent-primary); color:var(--accent-primary);" onclick="openManageClubModal('${c.id}')">⚙️ Manage</button>
            <button class="btn btn-sm btn-danger" onclick="adminDeleteClub('${c.id}')">🗑️ Delete</button>
          </div>
        </div>
      `).join('');
    }
  }
};

window.recommendClubAction = async (id, decision) => {
  if (!isStaff()) return;
  const club = allClubs.find(c => c.id === id);
  if (!club) return;

  const note = prompt(`Optional pre-screening note for Admins (recommending ${decision.toUpperCase()} for "${club.name}"):`, '');
  if (note === null) return;

  const rec = {
    decision,
    by: state.user?.name || state.user?.email || 'Moderator',
    byId: state.user?.id || 'unknown',
    note: note.trim(),
    at: Date.now()
  };

  try {
    await firebaseDB.ref('clubs/' + id + '/modRecommendation').set(rec);
    club.modRecommendation = rec;
    logModerationAction('Club Pre-Screened', `Recommended ${decision.toUpperCase()} for club "${club.name}"${rec.note ? ' — ' + rec.note : ''}`, club.name);
    if (typeof sendNotification === 'function') {
      (state.allUsers || []).filter(u => getUserRole(u) === 'admin').forEach(adminUser => {
        sendNotification(adminUser.id, 'Club Pre-Screened 🛡️', `${rec.by} recommended ${decision.toUpperCase()} for pending club "${club.name}".`);
      });
    }
    window.loadAdminPendingClubs();
    alert(`Recommendation (${decision.toUpperCase()}) saved for Admin review.`);
  } catch (err) {
    console.error('Failed to save club recommendation:', err);
    alert('Failed to save recommendation.');
  }
};

window.recommendClubNameChangeAction = async (id, decision) => {
  if (!isStaff()) return;
  const club = allClubs.find(c => c.id === id);
  if (!club || !club.pendingNameChange) return;

  const note = prompt(`Optional note for Admins (recommending ${decision.toUpperCase()} for rename to "${club.pendingNameChange}"):`, '');
  if (note === null) return;

  const rec = {
    decision,
    by: state.user?.name || state.user?.email || 'Moderator',
    byId: state.user?.id || 'unknown',
    note: note.trim(),
    at: Date.now()
  };

  try {
    await firebaseDB.ref('clubs/' + id + '/nameChangeModRecommendation').set(rec);
    club.nameChangeModRecommendation = rec;
    logModerationAction('Club Rename Pre-Screened', `Recommended ${decision.toUpperCase()} for club rename "${club.name}" -> "${club.pendingNameChange}"`, club.name);
    window.loadAdminPendingClubs();
    alert(`Name change recommendation (${decision.toUpperCase()}) saved for Admin review.`);
  } catch (err) {
    console.error('Failed to save name change recommendation:', err);
    alert('Failed to save recommendation.');
  }
};

window.adminDeleteClub = async (id) => {
  if (!isAdmin()) return alert('Only admins can delete clubs.');
  const club = allClubs.find(c => c.id === id);
  if (!club) return;
  const reason = prompt('Are you sure you want to completely DELETE this active club?\\n\\nIf yes, please provide a reason for the owner (optional):');
  if (reason === null) return;
  try {
    await firebaseDB.ref('clubs/' + id).remove();
    const reasonText = reason.trim() ? ` Reason: ${reason.trim()}` : '';
    sendNotification(club.ownerEmail, 'Club Deleted ❌', `Your club "${club.name}" was removed by an admin.${reasonText}`);
    logModerationAction('Club Deleted', `Deleted active club "${club.name}"${reasonText}`, club.name);
    loadClubsFromFirebase();
  } catch (err) { console.error(err); }
};

window.approveClub = async (id) => {
  if (!isAdmin()) return alert('Only admins can finalize club approvals.');
  const club = allClubs.find(c => c.id === id);
  if (!club) return;
  try {
    await firebaseDB.ref('clubs/' + id).update({ status: 'approved', modRecommendation: null });
    sendNotification(club.ownerEmail, 'Club Approved! 🎉', `Your club "${club.name}" has been approved and is now live.`);
    logModerationAction('Club Approved', `Approved club "${club.name}"`, club.name);
    loadClubsFromFirebase();
  } catch (err) { console.error(err); }
};

window.denyClub = async (id) => {
  if (!isAdmin()) return alert('Only admins can deny pending clubs.');
  const club = allClubs.find(c => c.id === id);
  if (!club) return;
  const reason = prompt('Are you sure you want to deny and delete this club request?\\n\\nIf yes, please provide a reason (optional):');
  if (reason === null) return;
  try {
    await firebaseDB.ref('clubs/' + id).remove();
    const reasonText = reason.trim() ? ` Reason: ${reason.trim()}` : '';
    sendNotification(club.ownerEmail, 'Club Denied ❌', `Your club request for "${club.name}" was denied by an admin.${reasonText}`);
    logModerationAction('Club Denied', `Denied club "${club.name}"${reasonText}`, club.name);
    loadClubsFromFirebase();
  } catch (err) { console.error(err); }
};

window.approveClubNameChange = async (id) => {
  if (!isAdmin()) return alert('Only admins can finalize club name changes.');
  const club = allClubs.find(c => c.id === id);
  if (!club || !club.pendingNameChange) return;
  const oldName = club.name;
  const nextName = club.pendingNameChange;
  try {
    await firebaseDB.ref(`clubs/${id}`).update({
      name: nextName,
      pendingNameChange: null,
      nameChangeModRecommendation: null
    });
    sendNotification(club.ownerEmail, 'Name Change Approved! 🎉', `Your club is now named "${nextName}".`);
    logModerationAction('Club Rename Approved', `Approved rename "${oldName}" -> "${nextName}"`, nextName);
    loadClubsFromFirebase();
  } catch (err) { console.error(err); }
};

window.denyClubNameChange = async (id) => {
  if (!isAdmin()) return alert('Only admins can deny club name changes.');
  const club = allClubs.find(c => c.id === id);
  if (!club || !club.pendingNameChange) return;
  const reason = prompt('Are you sure you want to deny this name change request?\\n\\nIf yes, please provide a reason (optional):');
  if (reason === null) return;
  try {
    await firebaseDB.ref(`clubs/${id}`).update({
      pendingNameChange: null,
      nameChangeModRecommendation: null
    });
    const reasonText = reason.trim() ? ` Reason: ${reason.trim()}` : '';
    sendNotification(club.ownerEmail, 'Name Change Denied ❌', `Your request to change your club name to "${club.pendingNameChange}" was denied.${reasonText}`);
    logModerationAction('Club Rename Denied', `Denied rename to "${club.pendingNameChange}" for "${club.name}"${reasonText}`, club.name);
    loadClubsFromFirebase();
  } catch (err) { console.error(err); }
};

// Pending clubs are now triggered directly from loadAdminDashboard() when staff opens the Admin tab.

// ==========================================
// ADMIN SUPPORT TICKET
// ==========================================
window.adminOpenSupportTicket = (userId, userName) => {
  if (!isStaff()) return;
  openAdminReply(userId);
};

// Send an actionable in-app Email Verification notification (Verify or Change Email) to a single user
window.adminSendVerificationReminder = async (userId, userName = 'member') => {
  if (!isAdmin()) return alert('Only administrators can send verification requests.');
  if (!userId) return;
  const targetUser = (state.allUsers || []).find(u => u.id === userId);
  const emailLabel = targetUser && targetUser.email ? targetUser.email : 'your email';

  if (!confirm(`Send an in-app email verification prompt to ${userName} (${emailLabel})?\n\nThey will be given the choice to Verify their current email or Change their email address.`)) {
    return;
  }

  const ok = await sendNotification(
    userId,
    '📧 Please Verify Your Email',
    `Hi ${userName}, please verify your email address (${emailLabel}) to keep your Irish Fishing Hub account secure and enable password resets. Tap below to verify this email or switch to a different one.`,
    state.user ? state.user.id : 'admin',
    { type: 'verify_email' }
  );

  if (ok) {
    logModerationAction('Email Verification Requested', `Sent verify/change email prompt to ${userName} (${emailLabel})`, userName);
    alert(`✅ Verification prompt sent to ${userName}!`);
  } else {
    alert('Failed to send verification notification. Please check connection and permissions.');
  }
};

// Bulk-send the actionable Verify / Change Email notification to all active unverified accounts
window.adminSendVerificationReminderAll = async () => {
  if (!isAdmin()) return alert('Only administrators can send bulk verification reminders.');
  const targets = (state.allUsers || []).filter(u =>
    u &&
    u.id &&
    u.active !== false &&
    u.emailVerified !== true &&
    getUserRole(u) !== 'admin'
  );

  if (targets.length === 0) {
    return alert('🎉 All active member accounts are already verified!');
  }

  if (!confirm(`Send an in-app "Verify or Change Email" notification to ${targets.length} unverified account${targets.length === 1 ? '' : 's'}?`)) {
    return;
  }

  const btn = document.getElementById('admin-verify-remind-all-btn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = `Sending (0/${targets.length})...`;
  }

  let sentCount = 0;
  try {
    for (let i = 0; i < targets.length; i++) {
      const u = targets[i];
      const name = u.name || 'Angler';
      const emailLabel = u.email || 'your email';
      const ok = await sendNotification(
        u.id,
        '📧 Please Verify Your Email',
        `Hi ${name}, please verify your email address (${emailLabel}) to keep your Irish Fishing Hub account secure and enable password resets. Tap below to verify this email or switch to a different one.`,
        state.user ? state.user.id : 'admin',
        { type: 'verify_email' }
      );
      if (ok) sentCount++;
      if (btn && (i % 5 === 0 || i === targets.length - 1)) {
        btn.textContent = `Sending (${sentCount}/${targets.length})...`;
      }
    }
    logModerationAction('Bulk Email Verification Requested', `Sent verify/change email prompt to ${sentCount} unverified accounts`, `${sentCount} users`);
    alert(`✅ Sent verification prompt to ${sentCount} of ${targets.length} unverified accounts!`);
  } catch (err) {
    console.error('Bulk verification reminder failed:', err);
    alert(`Sent to ${sentCount} accounts before encountering an error: ${err.message}`);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '📧 Remind Unverified';
    }
  }
};
