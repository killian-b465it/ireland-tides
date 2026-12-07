/**
 * Irish Fishing Hub - Tackle Marketplace & Private Chat Module
 */

// ==========================================
// TACKLE MARKETPLACE
// ==========================================

let allMarketplaceListings = [];
let currentMarketplaceFilter = 'all';
let currentMarketplaceSearch = '';
let currentMarketplaceCondition = 'all';
let currentMarketplaceSort = 'newest';
let hideSoldMarketplace = false;
let onlyMyMarketplaceListings = false;
let currentListingPhotoData = null;

window.handleMarketplaceSearch = (term) => {
  currentMarketplaceSearch = (term || '').toLowerCase().trim();
  renderMarketplace();
};

window.handleMarketplaceConditionChange = (val) => {
  currentMarketplaceCondition = val || 'all';
  renderMarketplace();
};

window.handleMarketplaceSortChange = (val) => {
  currentMarketplaceSort = val || 'newest';
  renderMarketplace();
};

window.handleMarketplaceHideSold = (checked) => {
  hideSoldMarketplace = !!checked;
  renderMarketplace();
};

window.toggleMyMarketplaceListings = () => {
  if (!state.user) return openAuthModal();
  onlyMyMarketplaceListings = !onlyMyMarketplaceListings;
  const btn = document.getElementById('btn-market-mine');
  if (btn) {
    btn.classList.toggle('active', onlyMyMarketplaceListings);
    btn.classList.toggle('btn-outline', !onlyMyMarketplaceListings);
  }
  renderMarketplace();
};

window.resetMarketplaceFilters = () => {
  currentMarketplaceFilter = 'all';
  currentMarketplaceSearch = '';
  currentMarketplaceCondition = 'all';
  currentMarketplaceSort = 'newest';
  hideSoldMarketplace = false;
  onlyMyMarketplaceListings = false;

  const searchEl = document.getElementById('marketplace-search-input');
  const condEl = document.getElementById('marketplace-condition-filter');
  const sortEl = document.getElementById('marketplace-sort-select');
  const hideEl = document.getElementById('marketplace-hide-sold');
  const mineBtn = document.getElementById('btn-market-mine');
  if (searchEl) searchEl.value = '';
  if (condEl) condEl.value = 'all';
  if (sortEl) sortEl.value = 'newest';
  if (hideEl) hideEl.checked = false;
  if (mineBtn) {
    mineBtn.classList.remove('active');
    mineBtn.classList.add('btn-outline');
  }
  filterMarketplace('all');
};

function formatListingAge(isoDate) {
  if (!isoDate) return '';
  const diffMs = Date.now() - new Date(isoDate).getTime();
  if (isNaN(diffMs) || diffMs < 0) return 'Today';
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return new Date(isoDate).toLocaleDateString('en-IE');
}

let marketplaceListenerAttached = false;
window.loadMarketplaceFromFirebase = () => {
  if (!firebaseDB) return;
  if (marketplaceListenerAttached) return;
  marketplaceListenerAttached = true;
  firebaseDB.ref('marketplace').on('value', (snap) => {
    const data = snap.val();
    if (data) {
      allMarketplaceListings = Object.values(data).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else {
      allMarketplaceListings = [];
    }
    renderMarketplace();
  }, (err) => {
    console.error("Marketplace Firebase read error:", err);
    marketplaceListenerAttached = false;
    const grid = document.getElementById('marketplace-grid');
    if (grid && (!allMarketplaceListings || allMarketplaceListings.length === 0)) {
      grid.innerHTML = '<p style="text-align: center; color: var(--text-muted); width: 100%;">Unable to load listings right now. Please check connection and permissions.</p>';
    }
  });
};

(function patchShowPageForMarketplace() {
  const origShowPage = window.showPage;
  window.showPage = function (pageId) {
    if (origShowPage) origShowPage(pageId);
    if (pageId === 'marketplace') {
      loadMarketplaceFromFirebase();
    }
  };
})();

window.filterMarketplace = (category) => {
  currentMarketplaceFilter = category;
  const btns = ['btn-market-all', 'btn-market-rods', 'btn-market-reels', 'btn-market-lures', 'btn-market-clothing', 'btn-market-other'];
  btns.forEach(btn => {
    const el = document.getElementById(btn);
    if(el) {
      el.classList.remove('active');
      el.classList.add('btn-outline');
    }
  });

  let activeBtnId = 'btn-market-all';
  if(category === 'Rods') activeBtnId = 'btn-market-rods';
  if(category === 'Reels') activeBtnId = 'btn-market-reels';
  if(category === 'Lures & Tackle') activeBtnId = 'btn-market-lures';
  if(category === 'Clothing') activeBtnId = 'btn-market-clothing';
  if(category === 'Other') activeBtnId = 'btn-market-other';
  
  const activeEl = document.getElementById(activeBtnId);
  if (activeEl) {
    activeEl.classList.add('active');
    activeEl.classList.remove('btn-outline');
  }
  
  renderMarketplace();
};

window.renderMarketplace = () => {
  const grid = document.getElementById('marketplace-grid');
  if (!grid) return;

  // Toggle "My Listings" button visibility based on login state
  const mineBtn = document.getElementById('btn-market-mine');
  if (mineBtn) {
    mineBtn.style.display = state.user ? 'inline-flex' : 'none';
    if (!state.user && onlyMyMarketplaceListings) {
      onlyMyMarketplaceListings = false;
      mineBtn.classList.remove('active');
      mineBtn.classList.add('btn-outline');
    }
  }

  let filtered = [...allMarketplaceListings];
  if (currentMarketplaceFilter !== 'all') {
    filtered = filtered.filter(item => item.category === currentMarketplaceFilter);
  }

  if (currentMarketplaceCondition !== 'all') {
    filtered = filtered.filter(item => item.condition === currentMarketplaceCondition);
  }

  if (hideSoldMarketplace) {
    filtered = filtered.filter(item => item.status !== 'sold');
  }

  if (onlyMyMarketplaceListings && state.user) {
    filtered = filtered.filter(item =>
      (item.sellerId && state.user.id === item.sellerId) ||
      (item.sellerEmail && state.user.email === item.sellerEmail)
    );
  }

  if (currentMarketplaceSearch) {
    filtered = filtered.filter(item => {
      const q = currentMarketplaceSearch;
      return (item.title && item.title.toLowerCase().includes(q)) ||
             (item.description && item.description.toLowerCase().includes(q)) ||
             (item.category && item.category.toLowerCase().includes(q)) ||
             (item.condition && item.condition.toLowerCase().includes(q)) ||
             (item.sellerName && item.sellerName.toLowerCase().includes(q));
    });
  }

  // Sort listings (always push sold items to the bottom unless sorted by price)
  if (currentMarketplaceSort === 'price-asc') {
    filtered.sort((a, b) => (parseFloat(a.price) || 0) - (parseFloat(b.price) || 0));
  } else if (currentMarketplaceSort === 'price-desc') {
    filtered.sort((a, b) => (parseFloat(b.price) || 0) - (parseFloat(a.price) || 0));
  } else {
    filtered.sort((a, b) => {
      const aSold = a.status === 'sold' ? 1 : 0;
      const bSold = b.status === 'sold' ? 1 : 0;
      if (aSold !== bSold) return aSold - bSold;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }

  const countEl = document.getElementById('marketplace-results-count');
  if (countEl) {
    countEl.textContent = `Showing ${filtered.length} of ${allMarketplaceListings.length} listing${allMarketplaceListings.length === 1 ? '' : 's'}`;
  }

  const hasActiveFilters = currentMarketplaceFilter !== 'all' ||
    currentMarketplaceCondition !== 'all' ||
    !!currentMarketplaceSearch ||
    hideSoldMarketplace ||
    onlyMyMarketplaceListings;

  if (filtered.length === 0) {
    const msg = currentMarketplaceSearch
      ? `No listings matching "${sanitizeHTML(currentMarketplaceSearch)}".`
      : (onlyMyMarketplaceListings ? 'You have not posted any listings yet.' : 'No listings match your filters.');
    grid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 40px 20px; color: var(--text-muted);">
        <p style="margin-bottom: 14px;">${msg}</p>
        ${hasActiveFilters ? '<button class="btn btn-outline btn-sm" onclick="resetMarketplaceFilters()">Reset Filters</button>' : ''}
      </div>`;
    return;
  }

  grid.innerHTML = filtered.map(item => {
    const isSeller = state.user && (
      (item.sellerId && state.user.id === item.sellerId) ||
      (item.sellerEmail && state.user.email === item.sellerEmail)
    );
    const canDelete = isSeller || isStaff();
    const isSold = item.status === 'sold';
    const isPending = item.status === 'pending';
    const statusBanner = isSold ? `<div style="position:absolute; top:10px; right:10px; background:rgba(255,50,50,0.9); color:white; padding:4px 10px; border-radius:4px; font-weight:bold; z-index:10; font-size:0.8rem; box-shadow: 0 2px 5px rgba(0,0,0,0.5);">SOLD</div>` :
                         isPending ? `<div style="position:absolute; top:10px; right:10px; background:rgba(255,171,0,0.9); color:white; padding:4px 10px; border-radius:4px; font-weight:bold; z-index:10; font-size:0.8rem; box-shadow: 0 2px 5px rgba(0,0,0,0.5);">IN TALKS</div>` : '';
                         
    return `
      <div class="club-card" style="display: flex; flex-direction: column; overflow: hidden; background: var(--bg-card); border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.3); border: 1px solid var(--border-glass); position: relative; ${isSold ? 'opacity: 0.65;' : ''}">
        ${statusBanner}
        ${item.photo ? `<img src="${item.photo}" loading="lazy" style="width: 100%; height: 200px; object-fit: cover;" alt="${sanitizeHTML(item.title)}">` : '<div style="width:100%; height:200px; background:var(--bg-main); display:flex; align-items:center; justify-content:center; color:var(--text-muted);">No Image</div>'}
        <div style="padding: 15px; display: flex; flex-direction: column; flex: 1;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 10px;">
            <h3 style="margin: 0; font-size: 1.15rem; color: #fff;">${sanitizeHTML(item.title)}</h3>
            <span style="font-weight: bold; color: var(--accent-primary); font-size: 1.2rem; white-space: nowrap;">€${item.price}</span>
          </div>
          <div style="display: flex; gap: 8px; margin-bottom: 10px; flex-wrap: wrap;">
            <span class="badge" style="background: rgba(0,212,255,0.2); color: #00d4ff; padding: 4px 8px; border-radius: 4px; font-size: 0.75rem;">${sanitizeHTML(item.category)}</span>
            <span class="badge" style="background: rgba(255,255,255,0.1); color: #fff; padding: 4px 8px; border-radius: 4px; font-size: 0.75rem;">${sanitizeHTML(item.condition)}</span>
            <span class="badge" style="background: rgba(255,255,255,0.06); color: var(--text-muted); padding: 4px 8px; border-radius: 4px; font-size: 0.72rem;">${formatListingAge(item.createdAt)}</span>
          </div>
          <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 15px; flex: 1;">${sanitizeHTML(item.description)}</p>
          <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-glass); padding-top: 15px; margin-top: auto; gap: 8px; flex-wrap: wrap;">
            <div style="font-size: 0.8rem; color: var(--text-muted);">
              <div>Seller: ${sanitizeHTML(item.sellerName)}</div>
            </div>
            <div style="display: flex; gap: 8px; align-items: center;">
              ${canDelete ? `
                <select onchange="updateListingStatus('${item.id}', this.value)" style="padding: 6px; border-radius: 6px; background: var(--bg-main); color: var(--text-main); border: 1px solid var(--border-glass); font-size: 0.8rem;">
                  <option value="available" ${!item.status || item.status === 'available' ? 'selected' : ''}>Available</option>
                  <option value="pending" ${item.status === 'pending' ? 'selected' : ''}>In Talks</option>
                  <option value="sold" ${item.status === 'sold' ? 'selected' : ''}>Sold</option>
                </select>
                <button class="btn btn-outline" style="border-color: #ff4d4d; color: #ff4d4d; padding: 6px 12px;" onclick="deleteListing('${item.id}')">Delete</button>
              ` : ''}
              ${!isSold ? `<button class="btn btn-primary" style="padding: 6px 12px;" onclick="openContactSellerModal('Marketplace: ${encodeURIComponent(item.title)}', '${item.sellerId || ''}')">Contact</button>` : ''}
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');
};

window.openCreateListingModal = () => {
  if (!state.user) return openAuthModal(); // Require login
  document.getElementById('listing-title').value = '';
  document.getElementById('listing-price').value = '';
  document.getElementById('listing-desc').value = '';
  document.getElementById('listing-photo').value = '';
  const previewWrap = document.getElementById('listing-photo-preview-wrap');
  if (previewWrap) previewWrap.style.display = 'none';
  const previewImg = document.getElementById('listing-photo-preview');
  if (previewImg) previewImg.src = '';
  currentListingPhotoData = null;
  document.getElementById('create-listing-modal').classList.add('active');
};

window.closeCreateListingModal = () => {
  document.getElementById('create-listing-modal').classList.remove('active');
  const previewWrap = document.getElementById('listing-photo-preview-wrap');
  if (previewWrap) previewWrap.style.display = 'none';
  const previewImg = document.getElementById('listing-photo-preview');
  if (previewImg) previewImg.src = '';
  currentListingPhotoData = null;
};

const listingPhotoInput = document.getElementById('listing-photo');
if (listingPhotoInput) {
  listingPhotoInput.addEventListener('change', async function(e) {
    const file = e.target.files[0];
    if (!file) return;
    const previewWrap = document.getElementById('listing-photo-preview-wrap');
    const previewImg = document.getElementById('listing-photo-preview');
    try {
      currentListingPhotoData = await compressImage(file, 800);
      if (previewImg && previewWrap) {
        previewImg.src = currentListingPhotoData;
        previewWrap.style.display = 'flex';
      }
    } catch (err) {
      console.error("Compression failed:", err);
      const reader = new FileReader();
      reader.onload = function(event) {
        currentListingPhotoData = event.target.result;
        if (previewImg && previewWrap) {
          previewImg.src = currentListingPhotoData;
          previewWrap.style.display = 'flex';
        }
      };
      reader.readAsDataURL(file);
    }
  });
}

window.submitListing = async () => {
  if (!state.user) return openAuthModal();
  if (typeof ensureFirebaseAuthForWrite === 'function' && !(await ensureFirebaseAuthForWrite('posting a marketplace listing'))) return;
  if (typeof requireVerifiedEmailForAction === 'function' && !requireVerifiedEmailForAction('posting a marketplace listing')) return;
  const title = document.getElementById('listing-title').value.trim();
  const price = document.getElementById('listing-price').value.trim();
  const category = document.getElementById('listing-category').value;
  const condition = document.getElementById('listing-condition').value;
  const description = document.getElementById('listing-desc').value.trim();

  if (!title || !price || !description || !currentListingPhotoData) {
    return alert("Please fill out all fields and upload a photo.");
  }

  const submitBtn = document.getElementById('btn-submit-listing');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Posting...';
  }

  try {
    const listingId = 'listing_' + Date.now();
    await firebaseDB.ref('marketplace/' + listingId).set({
      id: listingId,
      title,
      price: parseFloat(price) || 0,
      category,
      condition,
      description,
      status: 'available',
      photo: currentListingPhotoData,
      sellerName: state.user.name || 'Angler',
      sellerEmail: state.user.email || '',
      sellerId: state.user.id,
      createdAt: new Date().toISOString()
    });
    
    closeCreateListingModal();
  } catch (err) {
    console.error("Failed to submit listing:", err);
    alert("Failed to submit listing. Error: " + err.message);
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Post Listing';
    }
    return;
  }
};

window.deleteListing = async (id) => {
  if (!confirm("Are you sure you want to delete this listing?")) return;
  try {
    await firebaseDB.ref('marketplace/' + id).remove();
    if (isStaff()) {
      logModerationAction('Marketplace Listing Deleted', `Deleted marketplace listing ${id}`, id);
    }
  } catch (err) {
    console.error("Failed to delete listing:", err);
    alert("Failed to delete listing.");
  }
};

window.updateListingStatus = async (id, status) => {
  if (!state.user) return;
  try {
    await firebaseDB.ref('marketplace/' + id).update({ status });
  } catch (err) {
    console.error("Failed to update status:", err);
    alert("Failed to update status. Please try again.");
  }
};

window.openContactSellerModal = (titleSafe, sellerId) => {
  if (!state.user) return openAuthModal();
  if (state.user.id === sellerId && !titleSafe.includes('Reply')) {
    return alert("This is your own listing!");
  }
  document.getElementById('contact-seller-title').value = decodeURIComponent(titleSafe);
  document.getElementById('contact-seller-id').value = (sellerId && sellerId !== 'undefined') ? sellerId : '';
  document.getElementById('contact-seller-msg').value = '';
  document.getElementById('contact-seller-modal').classList.add('active');
};

window.closeContactSellerModal = () => {
  document.getElementById('contact-seller-modal').classList.remove('active');
};

window.submitContactSeller = async () => {
  if (!state.user || !firebaseDB) return;
  if (typeof ensureFirebaseAuthForWrite === 'function' && !(await ensureFirebaseAuthForWrite('messaging a seller'))) return;
  const title = document.getElementById('contact-seller-title').value;
  const sellerId = document.getElementById('contact-seller-id').value;
  const msg = document.getElementById('contact-seller-msg').value.trim();

  if (!msg) {
    return alert("Please enter a message!");
  }
  if (!sellerId) {
    return alert("This listing is missing a seller ID. It may be too old.");
  }

  const chatId = [state.user.id, sellerId].sort().join('_');
  const msgId = 'msg_' + Date.now();
  const chatMsg = {
    senderId: state.user.id,
    text: msg,
    timestamp: Date.now()
  };
  
  try {
    // Save to shared thread
    await firebaseDB.ref(`chats/${chatId}/messages/${msgId}`).set(chatMsg);
    
    // Update both inboxes
    const inboxData = {
      id: chatId,
      title,
      lastMessage: msg,
      timestamp: Date.now(),
    };
    
    await firebaseDB.ref(`users/${state.user.id}/messages/${chatId}`).set({
      ...inboxData,
      read: true,
      otherUserId: sellerId 
    });
    
    await firebaseDB.ref(`users/${sellerId}/messages/${chatId}`).set({
      ...inboxData,
      read: false,
      otherUserId: state.user.id 
    });
    
    alert("Message sent! You can continue the conversation in your Profile Inbox.");
    closeContactSellerModal();
  } catch (err) {
    console.error("Error sending message:", err);
    alert("Failed to send message: " + err.message);
  }
};

let currentPrivateChatListenerRef = null;
let currentPrivateChatId = null;
let currentPrivateChatOtherId = null;
let currentPrivateChatTitle = '';

window.openPrivateChatModal = (chatId, otherUserId, chatTitle) => {
  if (!state.user || !firebaseDB) return;
  currentPrivateChatId = chatId;
  currentPrivateChatOtherId = otherUserId;
  currentPrivateChatTitle = decodeURIComponent(chatTitle);
  document.getElementById('private-chat-header').innerText = currentPrivateChatTitle;
  document.getElementById('private-chat-input').value = '';
  document.getElementById('private-chat-modal').classList.add('active');

  // Mark as read in inbox
  firebaseDB.ref(`users/${state.user.id}/messages/${chatId}`).update({ read: true });

  const listEl = document.getElementById('private-chat-list');
  listEl.innerHTML = '<div style="text-align:center; color:var(--text-muted); width: 100%;">Loading history...</div>';

  if (currentPrivateChatListenerRef) {
    currentPrivateChatListenerRef.off();
  }
  
  currentPrivateChatListenerRef = firebaseDB.ref(`chats/${chatId}/messages`);
  currentPrivateChatListenerRef.on('value', snap => {
    const data = snap.val();
    if (data) {
      const msgs = Object.values(data).sort((a,b) => a.timestamp - b.timestamp);
      listEl.innerHTML = msgs.map(m => {
        const isMe = m.senderId === state.user.id;
        return `
          <div style="display: flex; flex-direction: column; align-items: ${isMe ? 'flex-end' : 'flex-start'}; margin-bottom: 10px;">
            <div style="background: ${isMe ? 'var(--accent-primary)' : 'rgba(255,255,255,0.1)'}; color: ${isMe ? '#000' : 'var(--text-main)'}; padding: 8px 14px; border-radius: 12px; max-width: 80%; word-break: break-word;">
              ${sanitizeHTML(m.text).replace(/\n/g, '<br>')}
            </div>
            <span style="font-size: 0.7rem; color: var(--text-muted); margin-top: 4px;">${new Date(m.timestamp).toLocaleTimeString()}</span>
          </div>
        `;
      }).join('');
      setTimeout(() => listEl.scrollTop = listEl.scrollHeight, 50);
    } else {
      listEl.innerHTML = '<div style="text-align:center; color:var(--text-muted); width: 100%;">No messages yet.</div>';
    }
  });
};

window.closePrivateChatModal = () => {
  document.getElementById('private-chat-modal').classList.remove('active');
  if (currentPrivateChatListenerRef) {
    currentPrivateChatListenerRef.off();
    currentPrivateChatListenerRef = null;
  }
};

window.submitPrivateChatMessage = async () => {
  if (!state.user || !firebaseDB || !currentPrivateChatId || !currentPrivateChatOtherId) return;
  if (typeof ensureFirebaseAuthForWrite === 'function' && !(await ensureFirebaseAuthForWrite('sending a message'))) return;
  const inputEl = document.getElementById('private-chat-input');
  const text = inputEl.value.trim();
  if (!text) return;
  
  inputEl.value = '';
  
  const msgId = 'msg_' + Date.now();
  const msg = {
    senderId: state.user.id,
    text,
    timestamp: Date.now()
  };
  
  try {
    await firebaseDB.ref(`chats/${currentPrivateChatId}/messages/${msgId}`).set(msg);
    
    const inboxData = {
      id: currentPrivateChatId,
      title: currentPrivateChatTitle,
      lastMessage: text,
      timestamp: Date.now()
    };
    
    await firebaseDB.ref(`users/${state.user.id}/messages/${currentPrivateChatId}`).set({
      ...inboxData,
      read: true,
      otherUserId: currentPrivateChatOtherId 
    });
    
    await firebaseDB.ref(`users/${currentPrivateChatOtherId}/messages/${currentPrivateChatId}`).set({
      ...inboxData,
      read: false,
      otherUserId: state.user.id 
    });
  } catch (err) {
    console.error("Error replying to chat:", err);
    alert("Failed to send message: " + err.message);
  }
};
