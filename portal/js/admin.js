/**
 * Oria Records Admin Panel Controller (v3.0)
 * Handles artist account creation, password lookups, lifetime & withdrawable earnings,
 * royalty statements, and artist deletion.
 */

window.OriaAdmin = (function () {
  let artistsList = [];
  let currentDetailArtistId = null;

  const MOCK_ARTISTS = [
    {
      id: 'mock-artist-01',
      fullName: 'PertiMol',
      email: 'pertimol@oriarecords.com',
      password: 'SamplePassword123',
      role: 'artist',
      avatarUrl: '/assets/pertimol_logo.png',
      verified: true,
      lifetimeEarnings: 5270.70,
      withdrawableEarnings: 1420.50
    },
    {
      id: 'mock-artist-02',
      fullName: 'MASHBOYACH',
      email: 'mashboyach@oriarecords.com',
      password: 'SecretPass2026',
      role: 'artist',
      avatarUrl: '/assets/favicon.png',
      verified: true,
      lifetimeEarnings: 1200.00,
      withdrawableEarnings: 1200.00
    }
  ];

  let mockRoyalties = [
    {
      id: 'r-1',
      artistId: 'mock-artist-01',
      songTitle: 'Skylines (ft. MASHBOYACH)',
      releaseId: 'ORIA-006',
      period: 'Q1 2026 (Jan - Mar)',
      estimatedRoyalties: 1420.50,
      updatedAt: new Date()
    },
    {
      id: 'r-2',
      artistId: 'mock-artist-01',
      songTitle: 'Hold Me Closer',
      releaseId: 'ORIA-001',
      period: 'Q1 2026 (Jan - Mar)',
      estimatedRoyalties: 3850.20,
      updatedAt: new Date()
    }
  ];

  async function initAdminView() {
    await fetchArtists();
    populateArtistSelect();
    renderArtistsTable();
    setupForms();
  }

  async function fetchArtists() {
    if (OriaAuth.isMock()) {
      artistsList = [...MOCK_ARTISTS];
      return;
    }

    try {
      const db = OriaAuth.getDb();
      const snapshot = await db.collection('profiles').where('role', '==', 'artist').get();
      artistsList = [];
      snapshot.forEach((doc) => {
        artistsList.push({ id: doc.id, ...doc.data() });
      });
    } catch (err) {
      console.error('Error fetching artists in admin view:', err);
      artistsList = [...MOCK_ARTISTS];
    }
  }

  function populateArtistSelect() {
    const select = document.getElementById('royalty-artist-select');
    if (!select) return;

    select.innerHTML = '<option value="" disabled selected>Select an artist</option>';
    artistsList.forEach((a) => {
      const opt = document.createElement('option');
      opt.value = a.id;
      opt.textContent = `${a.fullName} (${a.email})`;
      select.appendChild(opt);
    });
  }

  function renderArtistsTable() {
    const tbody = document.getElementById('admin-artists-tbody');
    if (!tbody) return;

    tbody.innerHTML = '';
    if (artistsList.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:2rem; color:var(--muted);">No artists registered yet.</td></tr>';
      return;
    }

    artistsList.forEach((a) => {
      const tr = document.createElement('tr');
      tr.className = 'clickable-row';
      const isVerified = a.verified === true;
      const pwdPreview = a.password || '••••••••';

      tr.innerHTML = `
        <td onclick="OriaAdmin.openArtistDetail('${a.id}')">
          <div style="display:flex; align-items:center; gap:0.8rem;">
            <img src="${a.avatarUrl || '/assets/favicon.png'}" style="width:36px;height:36px;border-radius:50%;object-fit:cover;border:1px solid var(--border);" onerror="this.src='/assets/favicon.png'"/>
            <div>
              <strong style="display:inline-flex; align-items:center; gap:0.3rem;">
                ${a.fullName}
                ${isVerified ? '<span class="verified-tick" style="width:16px;height:16px;font-size:0.6rem;">✓</span>' : ''}
              </strong><br/>
              <span style="font-size:0.75rem; color:var(--muted);">${a.email}</span>
            </div>
          </div>
        </td>
        <td onclick="OriaAdmin.openArtistDetail('${a.id}')">
          <span style="font-family:monospace; font-size:0.85rem; background:var(--surface); padding:0.2rem 0.5rem; border-radius:4px;">${pwdPreview}</span>
        </td>
        <td onclick="OriaAdmin.openArtistDetail('${a.id}')">
          ${isVerified ? '<span class="v-badge verified" style="font-size:0.65rem;">✓ Verified</span>' : '<span class="v-badge" style="font-size:0.65rem; opacity:0.6;">Standard</span>'}
        </td>
        <td onclick="OriaAdmin.openArtistDetail('${a.id}')">
          <span class="v-badge verified" style="font-size:0.65rem;">Active</span>
        </td>
        <td>
          <button type="button" class="btn-nav-logout" onclick="OriaAdmin.openArtistDetail('${a.id}')" style="color:var(--accent); font-weight:700;">View Profile &amp; Royalties &rarr;</button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  function setupForms() {
    // 1. Create Artist Form
    const createForm = document.getElementById('create-artist-form');
    if (createForm) {
      createForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = createForm.querySelector('button[type="submit"]');
        const feedback = document.getElementById('create-artist-feedback');

        btn.disabled = true;
        btn.textContent = 'Creating User...';

        const fullName = document.getElementById('new-artist-name').value.trim();
        const email = document.getElementById('new-artist-email').value.trim();
        const password = document.getElementById('new-artist-password').value;
        const avatarUrl = document.getElementById('new-artist-avatar').value.trim() || '/assets/favicon.png';
        const verified = document.getElementById('new-artist-verified').checked;

        try {
          if (OriaAuth.isMock()) {
            const newArtist = {
              id: 'mock-artist-' + Date.now(),
              fullName,
              email,
              password,
              role: 'artist',
              avatarUrl,
              verified,
              lifetimeEarnings: 0,
              withdrawableEarnings: 0
            };
            artistsList.push(newArtist);
            showFeedback(feedback, `Artist "${fullName}" created successfully in demo mode!`, 'success');
            createForm.reset();
            document.getElementById('new-artist-verified').checked = true;
            populateArtistSelect();
            renderArtistsTable();
            btn.disabled = false;
            btn.textContent = 'Create Artist Account →';
            return;
          }

          // Live Firebase Mode
          const secondaryApp = firebase.initializeApp(window.ORIA_FIREBASE_CONFIG, 'SecondaryApp');
          const cred = await secondaryApp.auth().createUserWithEmailAndPassword(email, password);
          const newUid = cred.user.uid;
          await secondaryApp.auth().signOut();
          secondaryApp.delete();

          // Write profile doc to Firestore (storing password so admin can view/recover it for the artist)
          const db = OriaAuth.getDb();
          await db.collection('profiles').doc(newUid).set({
            fullName,
            email,
            password,
            role: 'artist',
            avatarUrl,
            verified,
            lifetimeEarnings: 0,
            withdrawableEarnings: 0,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
          });

          showFeedback(feedback, `Artist "${fullName}" created successfully! Credentials active.`, 'success');
          createForm.reset();
          document.getElementById('new-artist-verified').checked = true;
          await fetchArtists();
          populateArtistSelect();
          renderArtistsTable();
        } catch (err) {
          console.error('Error creating artist:', err);
          let msg = err.message || 'Failed to create artist.';
          if (err.code === 'auth/admin-restricted-operation') {
            msg = 'Firebase User Sign-Up is disabled in your Firebase Console settings. Please go to Firebase Console -> Authentication -> Settings -> User Account Management and check "Enable create (sign-up)".';
          }
          showFeedback(feedback, msg, 'danger');
        } finally {
          btn.disabled = false;
          btn.textContent = 'Create Artist Account →';
        }
      });
    }

    // 2. Assign Royalties Form (General Tab)
    const royaltiesForm = document.getElementById('assign-royalties-form');
    if (royaltiesForm) {
      royaltiesForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = royaltiesForm.querySelector('button[type="submit"]');
        const feedback = document.getElementById('assign-royalties-feedback');

        btn.disabled = true;
        btn.textContent = 'Saving Royalties...';

        const artistId = document.getElementById('royalty-artist-select').value;
        const songTitle = document.getElementById('royalty-song-title').value.trim();
        const releaseId = document.getElementById('royalty-release-id').value.trim() || 'ORIA-REC';
        const period = document.getElementById('royalty-period').value.trim();
        const amount = parseFloat(document.getElementById('royalty-amount').value) || 0;
        const statementDate = document.getElementById('royalty-statement-date') ? document.getElementById('royalty-statement-date').value : '';
        const coverUrl = document.getElementById('royalty-cover-url').value.trim() || '/assets/favicon.png';

        try {
          if (OriaAuth.isMock()) {
            mockRoyalties.push({
              id: 'r-' + Date.now(),
              artistId,
              songTitle,
              releaseId,
              period,
              estimatedRoyalties: amount,
              coverUrl,
              statementDate: statementDate || null,
              updatedAt: statementDate ? new Date(statementDate + 'T12:00:00') : new Date()
            });
            showFeedback(feedback, `Royalties of €${amount.toFixed(2)} recorded for "${songTitle}" in demo mode!`, 'success');
            royaltiesForm.reset();
            btn.disabled = false;
            btn.textContent = 'Record Royalties →';
            return;
          }

          const db = OriaAuth.getDb();
          const docData = {
            artistId,
            songTitle,
            releaseId,
            period,
            estimatedRoyalties: amount,
            currency: 'EUR',
            coverUrl,
            statementDate: statementDate || null,
            updatedAt: statementDate ? new Date(statementDate + 'T12:00:00') : firebase.firestore.FieldValue.serverTimestamp()
          };
          await db.collection('royalties').add(docData);

          showFeedback(feedback, `Royalties for "${songTitle}" (€${amount.toFixed(2)}) successfully assigned!`, 'success');
          royaltiesForm.reset();
        } catch (err) {
          console.error('Error saving royalties:', err);
          showFeedback(feedback, err.message || 'Failed to record royalties.', 'danger');
        } finally {
          btn.disabled = false;
          btn.textContent = 'Record Royalties →';
        }
      });
    }

    // 3. Detail View Earnings Form (Lifetime & Withdrawable)
    const earningsForm = document.getElementById('detail-earnings-form');
    if (earningsForm) {
      earningsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!currentDetailArtistId) return;

        const btn = earningsForm.querySelector('button[type="submit"]');
        const feedback = document.getElementById('detail-earnings-feedback');
        btn.disabled = true;

        const lifetime = parseFloat(document.getElementById('detail-input-lifetime').value) || 0;
        const withdrawable = parseFloat(document.getElementById('detail-input-withdrawable').value) || 0;
        const statementDate = document.getElementById('detail-input-statement-date') ? document.getElementById('detail-input-statement-date').value : '';

        try {
          if (OriaAuth.isMock()) {
            const a = artistsList.find(x => x.id === currentDetailArtistId);
            if (a) {
              a.lifetimeEarnings = lifetime;
              a.withdrawableEarnings = withdrawable;
              if (statementDate) a.statementDate = statementDate;
            }
            showFeedback(feedback, `Earnings balances & date updated successfully (Lifetime: €${lifetime.toFixed(2)}, Withdrawable: €${withdrawable.toFixed(2)}, Date: ${statementDate || 'Recent'})!`, 'success');
            btn.disabled = false;
            return;
          }

          const db = OriaAuth.getDb();
          const updateObj = {
            lifetimeEarnings: lifetime,
            withdrawableEarnings: withdrawable,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          };
          if (statementDate) {
            updateObj.statementDate = statementDate;
          }

          await db.collection('profiles').doc(currentDetailArtistId).update(updateObj);

          const a = artistsList.find(x => x.id === currentDetailArtistId);
          if (a) {
            a.lifetimeEarnings = lifetime;
            a.withdrawableEarnings = withdrawable;
            if (statementDate) a.statementDate = statementDate;
          }

          showFeedback(feedback, `Earnings balances & statement date updated successfully! (Lifetime: €${lifetime.toFixed(2)}, Withdrawable: €${withdrawable.toFixed(2)})`, 'success');
        } catch (err) {
          showFeedback(feedback, err.message || 'Failed to update earnings.', 'danger');
        } finally {
          btn.disabled = false;
        }
      });
    }

    // 4. Detail View Quick Royalty Form
    const quickRoyaltyForm = document.getElementById('detail-quick-royalty-form');
    if (quickRoyaltyForm) {
      quickRoyaltyForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!currentDetailArtistId) return;

        const btn = quickRoyaltyForm.querySelector('button[type="submit"]');
        const feedback = document.getElementById('detail-quick-feedback');
        btn.disabled = true;

        const songTitle = document.getElementById('detail-q-title').value.trim();
        const period = document.getElementById('detail-q-period').value.trim();
        const amount = parseFloat(document.getElementById('detail-q-amount').value) || 0;
        const statementDate = document.getElementById('detail-q-date') ? document.getElementById('detail-q-date').value : '';

        try {
          if (OriaAuth.isMock()) {
            mockRoyalties.push({
              id: 'r-' + Date.now(),
              artistId: currentDetailArtistId,
              songTitle,
              releaseId: 'ORIA-REC',
              period,
              estimatedRoyalties: amount,
              statementDate: statementDate || null,
              updatedAt: statementDate ? new Date(statementDate + 'T12:00:00') : new Date()
            });
            showFeedback(feedback, `Statement recorded: €${amount.toFixed(2)} for "${songTitle}".`, 'success');
            quickRoyaltyForm.reset();
            await loadDetailArtistTracks(currentDetailArtistId);
            btn.disabled = false;
            return;
          }

          const db = OriaAuth.getDb();
          await db.collection('royalties').add({
            artistId: currentDetailArtistId,
            songTitle,
            releaseId: 'ORIA-REC',
            period,
            estimatedRoyalties: amount,
            currency: 'EUR',
            statementDate: statementDate || null,
            updatedAt: statementDate ? new Date(statementDate + 'T12:00:00') : firebase.firestore.FieldValue.serverTimestamp()
          });

          showFeedback(feedback, `Statement recorded: €${amount.toFixed(2)} for "${songTitle}".`, 'success');
          quickRoyaltyForm.reset();
          await loadDetailArtistTracks(currentDetailArtistId);
        } catch (err) {
          showFeedback(feedback, err.message || 'Error recording royalties.', 'danger');
        } finally {
          btn.disabled = false;
        }
      });
    }

    // 5. Copy Password Button
    const copyPwdBtn = document.getElementById('detail-copy-pwd-btn');
    if (copyPwdBtn) {
      copyPwdBtn.addEventListener('click', () => {
        const pwdEl = document.getElementById('detail-artist-password');
        if (pwdEl && pwdEl.textContent) {
          navigator.clipboard.writeText(pwdEl.textContent);
          copyPwdBtn.textContent = 'Copied!';
          setTimeout(() => { copyPwdBtn.textContent = 'Copy Password'; }, 2000);
        }
      });
    }

    // 6. Delete Artist Button
    const deleteArtistBtn = document.getElementById('detail-delete-artist-btn');
    if (deleteArtistBtn) {
      deleteArtistBtn.addEventListener('click', async () => {
        if (!currentDetailArtistId) return;
        const artist = artistsList.find(a => a.id === currentDetailArtistId);
        const name = artist ? artist.fullName : 'this artist';

        const confirmDelete = window.confirm(`Are you sure you want to permanently delete "${name}"? This action will remove their account, credentials, and all recorded royalties.`);
        if (!confirmDelete) return;

        deleteArtistBtn.disabled = true;
        deleteArtistBtn.textContent = 'Deleting...';

        try {
          if (OriaAuth.isMock()) {
            artistsList = artistsList.filter(a => a.id !== currentDetailArtistId);
            mockRoyalties = mockRoyalties.filter(r => r.artistId !== currentDetailArtistId);
            alert(`Artist "${name}" deleted successfully.`);
            backToCatalog();
            populateArtistSelect();
            renderArtistsTable();
            return;
          }

          const db = OriaAuth.getDb();
          // Delete profile doc
          await db.collection('profiles').doc(currentDetailArtistId).delete();

          // Delete all associated royalties documents
          const snap = await db.collection('royalties').where('artistId', '==', currentDetailArtistId).get();
          const batch = db.batch();
          snap.forEach(doc => batch.delete(doc.ref));
          await batch.commit();

          alert(`Artist "${name}" has been permanently deleted.`);
          await fetchArtists();
          populateArtistSelect();
          renderArtistsTable();
          backToCatalog();
        } catch (err) {
          console.error('Error deleting artist:', err);
          alert('Failed to delete artist: ' + err.message);
        } finally {
          deleteArtistBtn.disabled = false;
          deleteArtistBtn.textContent = '🗑 Delete Artist Account';
        }
      });
    }
  }

  // Open Artist Detail View (clean inline pane)
  async function openArtistDetail(artistId) {
    const artist = artistsList.find(a => a.id === artistId);
    if (!artist) return;

    currentDetailArtistId = artistId;

    // Hide tabs bar and panes, show detail pane
    document.querySelectorAll('.admin-tab-pane').forEach(p => p.style.display = 'none');
    document.getElementById('admin-tabs-bar').style.display = 'none';
    const detailPane = document.getElementById('tab-pane-detail');
    detailPane.style.display = 'block';

    // Populate artist header
    document.getElementById('detail-artist-name').textContent = artist.fullName;
    document.getElementById('detail-artist-email').textContent = artist.email;
    document.getElementById('detail-artist-avatar').src = artist.avatarUrl || '/assets/favicon.png';

    const tickEl = document.getElementById('detail-artist-tick');
    if (tickEl) tickEl.style.display = artist.verified ? 'inline-flex' : 'none';

    // Password
    const pwdEl = document.getElementById('detail-artist-password');
    if (pwdEl) pwdEl.textContent = artist.password || '(Password not logged)';

    // Earnings fields
    document.getElementById('detail-input-lifetime').value = (artist.lifetimeEarnings !== undefined && artist.lifetimeEarnings !== null) ? artist.lifetimeEarnings : '';
    document.getElementById('detail-input-withdrawable').value = (artist.withdrawableEarnings !== undefined && artist.withdrawableEarnings !== null) ? artist.withdrawableEarnings : '';
    const detailDateInput = document.getElementById('detail-input-statement-date');
    if (detailDateInput) detailDateInput.value = artist.statementDate || '';

    const quickDateInput = document.getElementById('detail-q-date');
    if (quickDateInput) quickDateInput.value = '';

    // Load track statements
    await loadDetailArtistTracks(artistId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function loadDetailArtistTracks(artistId) {
    const tbody = document.getElementById('detail-tracks-tbody');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:1.2rem; color:var(--muted);">Loading statements...</td></tr>';

    let list = [];
    if (OriaAuth.isMock()) {
      list = mockRoyalties.filter(r => r.artistId === artistId);
    } else {
      try {
        const db = OriaAuth.getDb();
        const snap = await db.collection('royalties').where('artistId', '==', artistId).get();
        snap.forEach(doc => list.push({ id: doc.id, ...doc.data() }));
      } catch (e) {
        console.error('Error fetching tracks in detail view:', e);
      }
    }

    tbody.innerHTML = '';
    if (list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:1.2rem; color:var(--muted);">No collaborated tracks recorded yet.</td></tr>';
      return;
    }

    list.forEach(item => {
      const tr = document.createElement('tr');
      let dateStr = 'Recently';
      if (item.statementDate) {
        const d = new Date(item.statementDate + 'T12:00:00');
        if (!isNaN(d.getTime())) dateStr = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      } else if (item.updatedAt) {
        const d = item.updatedAt.toDate ? item.updatedAt.toDate() : new Date(item.updatedAt);
        if (!isNaN(d.getTime())) dateStr = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      }

      tr.innerHTML = `
        <td><strong>${item.songTitle}</strong></td>
        <td>${item.period || 'Current'}</td>
        <td style="font-family:var(--font-hero); font-weight:700;">€${parseFloat(item.estimatedRoyalties || 0).toFixed(2)}</td>
        <td style="font-size:0.8rem; color:var(--muted);">${dateStr}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  function backToCatalog() {
    currentDetailArtistId = null;
    document.getElementById('tab-pane-detail').style.display = 'none';
    document.getElementById('admin-tabs-bar').style.display = 'flex';
    document.querySelectorAll('.admin-tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('[data-tab="artists"]').classList.add('active');
    document.getElementById('tab-pane-artists').style.display = 'block';
  }

  function showFeedback(el, msg, type) {
    if (!el) return;
    el.className = `auth-error-alert show ${type === 'success' ? 'success' : ''}`;
    if (type === 'success') {
      el.style.background = 'var(--success-soft)';
      el.style.borderColor = 'rgba(16, 185, 129, 0.3)';
      el.style.color = '#065f46';
    } else {
      el.style.background = 'var(--danger-soft)';
      el.style.borderColor = 'rgba(239, 68, 68, 0.3)';
      el.style.color = 'var(--danger)';
    }
    el.textContent = msg;
    setTimeout(() => {
      el.className = 'auth-error-alert';
    }, 6000);
  }

  return {
    initAdminView,
    openArtistDetail,
    backToCatalog
  };
})();
