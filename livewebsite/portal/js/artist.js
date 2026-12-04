/**
 * Artist Dashboard Logic
 * Displays verified platform badges, royalties summary, and song breakdown.
 * Implements 1-hour client-side caching to minimize database reads.
 */

window.OriaArtist = (function () {
  const CACHE_KEY = 'oria_artist_cache';
  const CACHE_TTL = 60 * 60 * 1000; // 1 hour

  // Mock initial data for preview before live Firestore data is filled
  const MOCK_ROYALTIES = [
    {
      id: 'r-1',
      songTitle: 'Skylines (ft. MASHBOYACH)',
      releaseId: 'ORIA-006',
      period: 'Q1 2026 (Jan - Mar)',
      estimatedRoyalties: 1420.50,
      currency: 'EUR',
      coverUrl: 'https://cdn.amuse.io/560a40b6-7441-4f1a-88b9-4d204e4b7973.400x400.jpg'
    },
    {
      id: 'r-2',
      songTitle: 'Hold Me Closer',
      releaseId: 'ORIA-001',
      period: 'Q1 2026 (Jan - Mar)',
      estimatedRoyalties: 3850.20,
      currency: 'EUR',
      coverUrl: 'https://cdn.amuse.io/f8300c98-52ad-42cd-932c-9621a6eeb121.400x400.jpg'
    },
    {
      id: 'r-3',
      songTitle: 'Set It Free',
      releaseId: 'ORIA-002',
      period: 'Q1 2026 (Jan - Mar)',
      estimatedRoyalties: 980.00,
      currency: 'EUR',
      coverUrl: 'https://cdn.amuse.io/27790b93-c6fc-4bc5-b519-c45e8785d018.400x400.jpg'
    }
  ];

  function getNextQuarterPayoutDate() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth(); // 0 to 11
    let nextDate;

    if (month < 3) {
      nextDate = new Date(year, 3, 1); // April 1
    } else if (month < 6) {
      nextDate = new Date(year, 6, 1); // July 1
    } else if (month < 9) {
      nextDate = new Date(year, 9, 1); // October 1
    } else {
      nextDate = new Date(year + 1, 0, 1); // January 1 next year
    }

    return nextDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  }

  function setupInfoTooltips() {
    const triggers = document.querySelectorAll('.info-tooltip-btn');
    triggers.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const wrap = btn.closest('.info-tooltip-wrap');
        const isActive = wrap.classList.contains('active');
        document.querySelectorAll('.info-tooltip-wrap.active').forEach((w) => w.classList.remove('active'));
        if (!isActive) {
          wrap.classList.add('active');
        }
      });
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.info-tooltip-wrap')) {
        document.querySelectorAll('.info-tooltip-wrap.active').forEach((w) => w.classList.remove('active'));
      }
    });
  }

  function setupAvatarUpload(user) {
    const uploadBtn = document.getElementById('btn-upload-avatar');
    const fileInput = document.getElementById('avatar-file-input');
    const statusEl = document.getElementById('avatar-upload-status');
    const avatarEl = document.getElementById('artist-avatar');
    const navAvatarEl = document.getElementById('nav-user-avatar');

    if (!uploadBtn || !fileInput) return;

    uploadBtn.onclick = () => fileInput.click();

    fileInput.onchange = async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        alert('Please select a valid image file (JPG, PNG, WebP).');
        return;
      }

      if (statusEl) {
        statusEl.style.display = 'block';
        statusEl.style.color = 'var(--muted)';
        statusEl.textContent = 'Processing image...';
      }

      try {
        const reader = new FileReader();
        reader.onload = function (event) {
          const img = new Image();
          img.onload = async function () {
            // Resize image to max 256x256 square crop on client canvas
            const canvas = document.createElement('canvas');
            const targetSize = 256;
            canvas.width = targetSize;
            canvas.height = targetSize;
            const ctx = canvas.getContext('2d');

            const minDim = Math.min(img.width, img.height);
            const sx = (img.width - minDim) / 2;
            const sy = (img.height - minDim) / 2;

            ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, targetSize, targetSize);

            const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);

            if (statusEl) statusEl.textContent = 'Saving avatar...';

            if (OriaAuth.isMock()) {
              user.avatarUrl = compressedDataUrl;
              if (avatarEl) avatarEl.src = compressedDataUrl;
              if (navAvatarEl) navAvatarEl.src = compressedDataUrl;
              if (statusEl) {
                statusEl.style.color = '#10b981';
                statusEl.textContent = 'Profile picture updated!';
                setTimeout(() => { statusEl.style.display = 'none'; }, 3500);
              }
              return;
            }

            // Save to Firestore profile
            const db = OriaAuth.getDb();
            await db.collection('profiles').doc(user.uid).update({
              avatarUrl: compressedDataUrl,
              photoUpdatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });

            user.avatarUrl = compressedDataUrl;
            if (avatarEl) avatarEl.src = compressedDataUrl;
            if (navAvatarEl) navAvatarEl.src = compressedDataUrl;

            if (statusEl) {
              statusEl.style.color = '#10b981';
              statusEl.textContent = 'Profile picture updated!';
              setTimeout(() => { statusEl.style.display = 'none'; }, 3500);
            }
          };
          img.src = event.target.result;
        };
        reader.readAsDataURL(file);
      } catch (err) {
        console.error('Avatar upload error:', err);
        if (statusEl) {
          statusEl.style.color = 'var(--danger)';
          statusEl.textContent = 'Failed to upload photo.';
        }
      }
    };
  }

  async function loadArtistData(user) {
    // 1. Render Artist Header & Badges
    renderProfileHeader(user);
    setupAvatarUpload(user);
    setupInfoTooltips();

    // 2. Check local cache to preserve Firebase free read limits
    const cached = getValidCache(user.uid);
    if (cached) {
      renderRoyalties(cached, user);
      return;
    }

    // 3. Check rate limits
    const rl = OriaAuth.checkRateLimit(user.uid);
    if (!rl.allowed) {
      showRateLimitAlert(rl.resetInMinutes);
      const stale = getStaleCache(user.uid);
      if (stale) renderRoyalties(stale, user);
      return;
    }

    // 4. Fetch from Firebase Firestore or Mock
    try {
      if (OriaAuth.isMock()) {
        saveCache(user.uid, MOCK_ROYALTIES);
        renderRoyalties(MOCK_ROYALTIES, user);
        return;
      }

      const db = OriaAuth.getDb();
      const snapshot = await db.collection('royalties').where('artistId', '==', user.uid).get();
      const royaltiesList = [];
      snapshot.forEach((doc) => {
        royaltiesList.push({ id: doc.id, ...doc.data() });
      });

      saveCache(user.uid, royaltiesList);
      renderRoyalties(royaltiesList, user);
    } catch (err) {
      console.error('Error fetching artist royalties:', err);
      // Fallback if permission error
      const stale = getStaleCache(user.uid);
      if (stale) {
        renderRoyalties(stale, user);
      } else {
        renderEmptyState(user);
      }
    }
  }

  function formatDate(timestamp) {
    if (!timestamp) return 'Recently';
    let d;
    if (timestamp.toDate && typeof timestamp.toDate === 'function') {
      d = timestamp.toDate();
    } else if (timestamp instanceof Date) {
      d = timestamp;
    } else {
      d = new Date(timestamp);
    }
    if (isNaN(d.getTime())) return 'Recently';
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function renderProfileHeader(user) {
    const avatarEl = document.getElementById('artist-avatar');
    const nameEl = document.getElementById('artist-name');
    const tickEl = document.getElementById('artist-verified-tick');

    if (avatarEl) avatarEl.src = user.avatarUrl || '/assets/favicon.png';
    if (nameEl) nameEl.textContent = user.displayName || 'ARTIST';
    if (tickEl) {
      tickEl.style.display = (user.verified === true || user.isVerified === true) ? 'inline-flex' : 'none';
    }
  }

  function renderRoyalties(list, user) {
    const lifetimeEl = document.getElementById('stat-lifetime-earnings');
    const withdrawableEl = document.getElementById('stat-withdrawable-earnings');
    const lastUpdateEl = document.getElementById('stat-last-update');
    const nextPayoutEl = document.getElementById('next-payout-date');
    const tableBody = document.getElementById('royalties-table-body');

    let totalTracksAmount = 0;
    let latestDate = null;

    if (list && list.length > 0) {
      list.forEach((item) => {
        totalTracksAmount += parseFloat(item.estimatedRoyalties || 0);
        const itemDateRaw = item.statementDate || item.updatedAt;
        if (itemDateRaw) {
          const itemDate = itemDateRaw.toDate ? itemDateRaw.toDate() : new Date(itemDateRaw);
          if (!latestDate || itemDate > latestDate) latestDate = itemDate;
        }
      });
    }

    const lifetime = (user && user.lifetimeEarnings !== undefined && user.lifetimeEarnings !== null && user.lifetimeEarnings !== '')
      ? parseFloat(user.lifetimeEarnings)
      : totalTracksAmount;

    const withdrawable = (user && user.withdrawableEarnings !== undefined && user.withdrawableEarnings !== null && user.withdrawableEarnings !== '')
      ? parseFloat(user.withdrawableEarnings)
      : totalTracksAmount;

    if (lifetimeEl) lifetimeEl.textContent = formatCurrency(lifetime);
    if (withdrawableEl) withdrawableEl.textContent = formatCurrency(withdrawable);

    // Prioritize manual statement date set by Admin in profile, otherwise latest track date
    const manualDate = user && (user.statementDate || user.lastUpdated);
    const displayDate = manualDate ? manualDate : latestDate;
    if (lastUpdateEl) lastUpdateEl.textContent = formatDate(displayDate);

    // Next quarterly payout date (First day of next quarter)
    if (nextPayoutEl) {
      nextPayoutEl.textContent = getNextQuarterPayoutDate();
    }

    if (tableBody) {
      tableBody.innerHTML = '';
      if (!list || list.length === 0) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="4" style="text-align:center; padding: 2.5rem; color: var(--muted);">
              No royalties entries recorded for your profile yet. Your manager will update your stats soon.
            </td>
          </tr>
        `;
        return;
      }

      list.forEach((r) => {
        const tr = document.createElement('tr');
        const trackUpdate = formatDate(r.updatedAt);
        tr.innerHTML = `
          <td>
            <div class="song-cell">
              <img src="${r.coverUrl || '/assets/favicon.png'}" alt="${r.songTitle}" class="song-cover-mini" onerror="this.src='/assets/favicon.png'"/>
              <div class="song-meta-wrap">
                <span class="song-title-text">${r.songTitle}</span>
                <span class="song-code-text">${r.releaseId || 'ORIA-REC'}</span>
              </div>
            </div>
          </td>
          <td>${r.period || 'Q1 2026'}</td>
          <td class="amount-cell">${formatCurrency(r.estimatedRoyalties)}</td>
          <td style="font-size: 0.82rem; color: var(--muted);">${trackUpdate}</td>
        `;
        tableBody.appendChild(tr);
      });
    }
  }

  function renderEmptyState(user) {
    renderRoyalties([], user);
  }

  function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IE', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount || 0);
  }

  function saveCache(uid, data) {
    try {
      const payload = {
        uid,
        timestamp: Date.now(),
        data
      };
      sessionStorage.setItem(CACHE_KEY, JSON.stringify(payload));
    } catch (e) {
      console.warn('Cache save error:', e);
    }
  }

  function getValidCache(uid) {
    try {
      const raw = sessionStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed.uid === uid && Date.now() - parsed.timestamp < CACHE_TTL) {
        return parsed.data;
      }
    } catch (e) {}
    return null;
  }

  function getStaleCache(uid) {
    try {
      const raw = sessionStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed.uid === uid) return parsed.data;
    } catch (e) {}
    return null;
  }

  function showRateLimitAlert(minutes) {
    let alertBox = document.getElementById('rate-limit-alert');
    if (!alertBox) {
      alertBox = document.createElement('div');
      alertBox.id = 'rate-limit-alert';
      alertBox.className = 'legal-callout';
      alertBox.style.borderColor = 'var(--accent)';
      alertBox.style.marginBottom = '1.5rem';
      const container = document.querySelector('.portal-container');
      if (container) container.prepend(alertBox);
    }
    alertBox.innerHTML = `
      <strong>System Notice:</strong> Hourly database request limit reached for this session. 
      Showing cached financial statistics. Fresh data will reload in approximately <strong>${minutes} minutes</strong>.
    `;
  }

  return {
    loadArtistData
  };
})();
