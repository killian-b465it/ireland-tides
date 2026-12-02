/**
 * Irish Fishing Hub - Real-Time Fishing Tide Data
 * Main Application Logic
 */

// ============================================
// Firebase Configuration (Cross-Device User Sync)
// ============================================
const firebaseConfig = {
  apiKey: "AIzaSyB1dhBLpKJdlkFVQ3R9lajHyuU2L_z_2b0",
  authDomain: "irish-fishing-hub.firebaseapp.com",
  databaseURL: "https://irish-fishing-hub-default-rtdb.firebaseio.com",
  projectId: "irish-fishing-hub",
  storageBucket: "irish-fishing-hub.firebasestorage.app",
  messagingSenderId: "975072154696",
  appId: "1:975072154696:web:d7fc268ea7e89ece63347d",
  measurementId: "G-ETMBTS4K96"
};


// Initialize Firebase
let firebaseApp = null;
let firebaseDB = null;
let firebaseAuth = null;

try {
  if (typeof firebase !== 'undefined') {
    firebaseApp = firebase.initializeApp(firebaseConfig);
    firebaseDB = firebase.database();
    if (typeof firebase.auth === 'function') {
      firebaseAuth = firebase.auth();
    }
    console.log('Firebase initialized for user sync');
  }
} catch (e) {
  console.warn('Firebase initialization skipped:', e.message);
}

// ============================================
// Configuration
// ============================================
const CONFIG = {
  apiBase: 'https://erddap.marine.ie/erddap/tabledap/IrishNationalTideGaugeNetwork',
  mapCenter: [53.5, -8.0],
  mapZoom: 7,
  regions: {
    'IE': { name: 'Ireland', center: [53.5, -8.0], zoom: 7 },
    'UK': { name: 'United Kingdom', center: [54.5, -3.0], zoom: 6 }
  },
  updateInterval: 5 * 60 * 1000,
  // Station IDs must match Marine Ireland ERDDAP API exactly
  stations: [
    // East Coast - LIVE DATA
    { id: 'Dublin Port', name: 'Dublin Port', lat: 53.3478, lon: -6.2044, region: 'East Coast', country: 'IE', live: true },
    { id: 'Howth Water Level 1', name: 'Howth Harbour', lat: 53.3897, lon: -6.0656, region: 'East Coast', country: 'IE', live: true },
    { id: 'Skerries Harbour', name: 'Skerries', lat: 53.5822, lon: -6.1094, region: 'East Coast', country: 'IE', live: true },
    { id: 'Wexford Harbour', name: 'Wexford', lat: 52.3369, lon: -6.4572, region: 'East Coast', country: 'IE', live: true },
    { id: 'Rosslare', name: 'Rosslare', lat: 52.2533, lon: -6.3381, region: 'East Coast', country: 'IE', live: true },

    // South Coast - LIVE DATA
    { id: 'Dunmore East Harbour', name: 'Dunmore East', lat: 52.1489, lon: -6.9903, region: 'South Coast', country: 'IE', live: true },
    { id: 'Ballycotton Harbour', name: 'Ballycotton', lat: 51.8264, lon: -8.0089, region: 'South Coast', country: 'IE', live: true },
    { id: 'Union Hall Harbor', name: 'Union Hall', lat: 51.5361, lon: -9.1372, region: 'South Coast', country: 'IE', live: true },
    { id: 'Castletownbere Port', name: 'Castletownbere', lat: 51.6503, lon: -9.9108, region: 'South Coast', country: 'IE', live: true },

    // South West - LIVE DATA
    { id: 'Dingle Harbour', name: 'Dingle', lat: 52.1408, lon: -10.2686, region: 'South West', country: 'IE', live: true },
    { id: 'Kilrush Lough', name: 'Kilrush', lat: 52.6347, lon: -9.4872, region: 'South West', country: 'IE', live: true },

    // West Coast - LIVE DATA
    { id: 'Galway Port', name: 'Galway', lat: 53.2707, lon: -9.0568, region: 'West Coast', country: 'IE', live: true },
    { id: 'Kinvara - Unreferenced', name: 'Kinvara', lat: 53.1424, lon: -8.9389, region: 'West Coast', country: 'IE', live: true },
    { id: 'Roonagh Pier', name: 'Roonagh (Clare Island)', lat: 53.7597, lon: -9.9036, region: 'West Coast', country: 'IE', live: true },
    { id: 'Ballyglass Harbour', name: 'Ballyglass', lat: 54.2500, lon: -9.8833, region: 'West Coast', country: 'IE', live: true },
    { id: 'Sligo', name: 'Sligo', lat: 54.2697, lon: -8.4761, region: 'West Coast', country: 'IE', live: true },
    { id: 'Inishmore', name: 'Inis Mór (Aran Islands)', lat: 53.0647, lon: -9.6647, region: 'West Coast', country: 'IE', live: true },

    // North West - LIVE DATA
    { id: 'Killybegs Port', name: 'Killybegs', lat: 54.6364, lon: -8.4400, region: 'North West', country: 'IE', live: true },
    { id: 'Aranmore Island - Leabgarrow', name: 'Aranmore Island', lat: 54.9947, lon: -8.5214, region: 'North West', country: 'IE', live: true },
    { id: 'Buncranna', name: 'Buncrana', lat: 55.1333, lon: -7.4500, region: 'North West', country: 'IE', live: true },
    { id: 'Malin Head - Portmore Pier', name: 'Malin Head', lat: 55.3717, lon: -7.3392, region: 'North West', country: 'IE', live: true },

    // Additional stations - attempting live API data
    { id: 'Arklow', name: 'Arklow', lat: 52.7978, lon: -6.1419, region: 'East Coast', country: 'IE', live: true },
    { id: 'Courtown', name: 'Courtown Harbour', lat: 52.6461, lon: -6.2289, region: 'East Coast', country: 'IE', live: true },
    { id: 'Cobh', name: 'Cobh (Cork)', lat: 51.8503, lon: -8.2967, region: 'South Coast', country: 'IE', live: true },
    { id: 'Kinsale', name: 'Kinsale', lat: 51.7058, lon: -8.5222, region: 'South Coast', country: 'IE', live: true },
    { id: 'Schull', name: 'Schull', lat: 51.5278, lon: -9.5417, region: 'South Coast', country: 'IE', live: true },
    { id: 'Bantry', name: 'Bantry', lat: 51.6803, lon: -9.4528, region: 'South West', country: 'IE', live: true },
    { id: 'Fenit', name: 'Fenit', lat: 52.2728, lon: -9.8608, region: 'South West', country: 'IE', live: true },
    { id: 'Tarbert', name: 'Tarbert', lat: 52.5747, lon: -9.3664, region: 'South West', country: 'IE', live: true },
    { id: 'Rossaveal', name: 'Rossaveal', lat: 53.2667, lon: -9.8333, region: 'West Coast', country: 'IE', live: true },
    { id: 'Clifden', name: 'Clifden', lat: 53.4897, lon: -10.0189, region: 'West Coast', country: 'IE', live: true },
    { id: 'Westport', name: 'Westport', lat: 53.8008, lon: -9.5228, region: 'West Coast', country: 'IE', live: true },
    // Northern Ireland - attempting live data from Marine.ie
    { id: 'Portrush', name: 'Portrush', lat: 55.2069, lon: -6.6556, region: 'North of Ireland', country: 'IE', live: true },
    { id: 'Larne', name: 'Larne', lat: 54.8531, lon: -5.7928, region: 'North of Ireland', country: 'IE', live: true },
    { id: 'Bangor', name: 'Bangor', lat: 54.6603, lon: -5.6689, region: 'North of Ireland', country: 'IE', live: true },
    { id: 'Belfast', name: 'Belfast', lat: 54.6097, lon: -5.9289, region: 'North of Ireland', country: 'IE', live: true },
    { id: 'Warrenpoint', name: 'Warrenpoint', lat: 54.0997, lon: -6.2519, region: 'North of Ireland', country: 'IE', live: true },
    { id: 'Carlingford', name: 'Carlingford', lat: 54.0442, lon: -6.1883, region: 'North of Ireland', country: 'IE', live: true },

    // UNITED KINGDOM - INITIAL STATIONS (Calculated Estimates)
    { id: 'Liverpool', name: 'Liverpool (Gladstone)', lat: 53.4497, lon: -3.0183, region: 'West Coast UK', country: 'UK', live: false },
    { id: 'Holyhead', name: 'Holyhead', lat: 53.3147, lon: -4.6311, region: 'Wales', country: 'UK', live: false },
    { id: 'Milford Haven', name: 'Milford Haven', lat: 51.7147, lon: -5.0411, region: 'Wales', country: 'UK', live: false },
    { id: 'Avonmouth', name: 'Avonmouth', lat: 51.5047, lon: -2.7111, region: 'South West UK', country: 'UK', live: false },
    { id: 'Dover', name: 'Dover', lat: 51.1147, lon: 1.3211, region: 'South East UK', country: 'UK', live: false },
    { id: 'Lowestoft', name: 'Lowestoft', lat: 52.4747, lon: 1.7511, region: 'East Coast UK', country: 'UK', live: false },
    { id: 'Immingham', name: 'Immingham', lat: 53.6247, lon: -0.1911, region: 'East Coast UK', country: 'UK', live: false },
    { id: 'North Shields', name: 'North Shields', lat: 55.0047, lon: -1.4411, region: 'North East UK', country: 'UK', live: false },
    { id: 'Aberdeen', name: 'Aberdeen', lat: 57.1447, lon: -2.0811, region: 'Scotland', country: 'UK', live: false },
    { id: 'Stornoway', name: 'Stornoway', lat: 58.2047, lon: -6.3811, region: 'Scotland', country: 'UK', live: false },
    { id: 'Inverness', name: 'Inverness', lat: 57.4778, lon: -4.2247, region: 'Scotland', country: 'UK', live: false },
    { id: 'Edinburgh', name: 'Edinburgh (Leith)', lat: 55.9814, lon: -3.1704, region: 'Scotland', country: 'UK', live: false },
    { id: 'Cardiff', name: 'Cardiff', lat: 51.4816, lon: -3.1791, region: 'Wales', country: 'UK', live: false },
    { id: 'Swansea', name: 'Swansea', lat: 51.6214, lon: -3.9436, region: 'Wales', country: 'UK', live: false },
    { id: 'Bristol', name: 'Bristol', lat: 51.4545, lon: -2.5879, region: 'West Coast UK', country: 'UK', live: false },
    { id: 'Plymouth', name: 'Plymouth', lat: 50.3755, lon: -4.1427, region: 'South West UK', country: 'UK', live: false },
    { id: 'Portsmouth', name: 'Portsmouth', lat: 50.8198, lon: -1.0880, region: 'South Coast UK', country: 'UK', live: false },
    { id: 'Brighton', name: 'Brighton', lat: 50.8225, lon: -0.1372, region: 'South Coast UK', country: 'UK', live: false },
    { id: 'Hull', name: 'Hull', lat: 53.7443, lon: -0.3325, region: 'East Coast UK', country: 'UK', live: false },
    { id: 'Newcastle', name: 'Newcastle', lat: 54.9783, lon: -1.6178, region: 'North East UK', country: 'UK', live: false }
  ],
  API_KEYS: {
    streetView: 'DEMO_KEY_PLACEHOLDER', // Replace with valid Google Maps API Key
    stripePublishable: 'pk_live_51PWJQERsc2tHXy0gV05ejlWaH6mwy4Xfqvfa7cSqUTdZaK6eFr4oEFYlXsZyeutnrlKzOmsRW7VDZkAQ4yO0XVu7004MBj4h9Q'
  },
  // Admin emails - users with these emails get root admin access (authenticated via Firebase Auth)
  ADMIN_EMAILS: ['info@irishfishinghub.com', 'irishfishinghub@gmail.com'],
  // Integration endpoints
  STRIPE_API_ENDPOINT: (window.location.hostname === 'localhost' && !window.Capacitor) ? 'http://localhost:3000' : 'https://api.irishfishinghub.com'
};

// ============================================
// Piers Data (Popular Fishing Piers)
// ============================================
const PIERS = [
  { name: 'Dun Laoghaire Pier', lat: 53.2946, lon: -6.1349, country: 'IE' },
  { name: 'Howth West Pier', lat: 53.3905, lon: -6.0672, country: 'IE' },
  { name: 'Bray Pier', lat: 53.2021, lon: -6.0908, country: 'IE' },
  { name: 'Skerries Pier', lat: 53.5795, lon: -6.1100, country: 'IE' },
  { name: 'Greystones Pier', lat: 53.1433, lon: -6.0639, country: 'IE' },
  { name: 'Cobh Pier', lat: 51.8493, lon: -8.2990, country: 'IE' },
  { name: 'Kinsale Pier', lat: 51.7048, lon: -8.5245, country: 'IE' },
  { name: 'Galway Docks', lat: 53.2695, lon: -9.0590, country: 'IE' },
  { name: 'Kilmore Quay Pier', lat: 52.1726, lon: -6.5857, country: 'IE' },
  { name: 'Dunmore East Pier', lat: 52.1508, lon: -6.9965, country: 'IE' },
  { name: 'Fenit Pier', lat: 52.2698, lon: -9.8680, country: 'IE' },
  { name: 'Dingle Pier', lat: 52.1395, lon: -10.2700, country: 'IE' },
  { name: 'Clifden Pier', lat: 53.4865, lon: -10.0235, country: 'IE' },
  { name: 'Killybegs Pier', lat: 54.6335, lon: -8.4410, country: 'IE' },
  { name: 'Portrush Pier', lat: 55.2050, lon: -6.6580, country: 'IE' },
  // East Coast additions
  { name: 'Courtown Pier', lat: 52.6448, lon: -6.2305, country: 'IE' },
  { name: 'Rush Pier', lat: 53.5231, lon: -6.0858, country: 'IE' },
  { name: 'Laytown Pier', lat: 53.6853, lon: -6.2389, country: 'IE' },
  { name: 'Clogherhead Pier', lat: 53.7894, lon: -6.2336, country: 'IE' },
  { name: 'Wicklow Pier', lat: 52.9795, lon: -6.0355, country: 'IE' },
  { name: 'Arklow Pier', lat: 52.7965, lon: -6.1440, country: 'IE' },
  // South Coast additions
  { name: 'Youghal Pier', lat: 51.9535, lon: -7.8465, country: 'IE' },
  { name: 'Ballycotton Pier', lat: 51.8275, lon: -8.0105, country: 'IE' },
  { name: 'Union Hall Pier', lat: 51.5395, lon: -9.1405, country: 'IE' },
  // West Coast additions
  { name: 'Rossaveal Pier', lat: 53.2675, lon: -9.5585, country: 'IE' },
  { name: 'Roundstone Pier', lat: 53.3985, lon: -9.9255, country: 'IE' },
  { name: 'Cleggan Pier', lat: 53.5603, lon: -10.1256, country: 'IE' },
  { name: 'Westport Quay', lat: 53.7975, lon: -9.5265, country: 'IE' },
  // North West additions
  { name: 'Downings Pier', lat: 55.1897, lon: -7.8328, country: 'IE' },
  { name: 'Burtonport Pier', lat: 54.9897, lon: -8.4328, country: 'IE' },
  // Northern Ireland
  { name: 'Bangor Pier', lat: 54.6590, lon: -5.6710, country: 'IE' },
  { name: 'Donaghadee Pier', lat: 54.6419, lon: -5.5344, country: 'IE' },
  { name: 'Ballycastle Pier', lat: 55.2050, lon: -6.2445, country: 'IE' },
  { name: 'Carrickfergus Pier', lat: 54.7139, lon: -5.8064, country: 'IE' },
  { name: 'Newcastle Pier', lat: 54.2103, lon: -5.8828, country: 'IE' },
  { name: 'Ardglass Pier', lat: 54.2598, lon: -5.6075, country: 'IE' },
  { name: 'Portavogie Pier', lat: 54.4572, lon: -5.4380, country: 'IE' },
  { name: 'Kilkeel Pier', lat: 54.0605, lon: -5.9945, country: 'IE' },
  { name: 'Cushendall Pier', lat: 55.0803, lon: -6.0542, country: 'IE' },
  { name: 'Glenarm Pier', lat: 54.9686, lon: -5.9553, country: 'IE' },
  { name: 'Bangor Pier (North)', lat: 54.6635, lon: -5.6685, country: 'IE' }, // NI
  { name: 'Portrush North Pier', lat: 55.2085, lon: -6.6545, country: 'IE' }, // NI
  // Kerry / Dingle Peninsula (Community Submitted)
  { name: 'Dunquin Pier', lat: 52.1230, lon: -10.4530, country: 'IE' },
  { name: 'Brandon Pier', lat: 52.2770, lon: -10.1030, country: 'IE' },
  { name: 'Brandon Creek', lat: 52.2350, lon: -10.1800, country: 'IE' },
  { name: 'Dingle Lighthouse', lat: 52.1350, lon: -10.2820, country: 'IE' },
  { name: 'Inch Beach', lat: 52.1320, lon: -9.9770, country: 'IE' },
  { name: 'Wine Strand', lat: 52.1600, lon: -10.3600, country: 'IE' },
  { name: 'Killshanig (Castlegregory)', lat: 52.2850, lon: -9.9870, country: 'IE' },
  { name: 'Waterville Pier', lat: 51.8280, lon: -10.1740, country: 'IE' },
  // UNITED KINGDOM
  { name: 'Southsea Pier', lat: 50.7785, lon: -1.0880, country: 'UK' },
  { name: 'Bournemouth Pier', lat: 50.7160, lon: -1.8755, country: 'UK' },
  { name: 'Weymouth Stone Pier', lat: 50.6080, lon: -2.4485, country: 'UK' },
  { name: 'Torquay Haldon Pier', lat: 50.4585, lon: -3.5245, country: 'UK' },
  { name: 'Brixham Breakwater', lat: 50.3985, lon: -3.5045, country: 'UK' },
  { name: 'Penarth Pier', lat: 51.4365, lon: -3.1655, country: 'UK' },
  { name: 'Llandudno Pier', lat: 53.3330, lon: -3.8295, country: 'UK' },
  { name: 'Scarborough Marine Drive', lat: 54.2885, lon: -0.3925, country: 'UK' },
  { name: 'Whitby West Pier', lat: 54.4925, lon: -0.6125, country: 'UK' },
  { name: 'Cromer Pier', lat: 52.9340, lon: 1.3015, country: 'UK' },
  { name: 'Southend Pier', lat: 51.5285, lon: 0.7195, country: 'UK' },
  { name: 'Deal Pier', lat: 51.2225, lon: 1.4055, country: 'UK' },
  { name: 'Brighton Marina', lat: 50.8115, lon: -0.1015, country: 'UK' },
  { name: 'Hastings Pier', lat: 50.8525, lon: 0.5739, country: 'UK' },
  { name: 'Blackpool North Pier', lat: 53.8181, lon: -3.0583, country: 'UK' },
  { name: 'Roker Pier', lat: 54.9215, lon: -1.3530, country: 'UK' },
  { name: 'Holyhead Breakwater', lat: 53.3225, lon: -4.6395, country: 'UK' },
  { name: "St Ives Smeaton's Pier", lat: 50.2155, lon: -5.4785, country: 'UK' },
  { name: 'Middleton Pier', lat: 54.6935, lon: -1.1895, country: 'UK' },
  { name: 'Ayr Harbour Pier', lat: 55.4665, lon: -4.6415, country: 'UK' }
];

// ============================================
// Boat Ramps Data (Public Slipways)
// ============================================
const BOAT_RAMPS = [
  { name: 'Malahide Slipway', lat: 53.4503, lon: -6.1519, country: 'IE' },
  { name: 'Skerries Slipway', lat: 53.5812, lon: -6.1075, country: 'IE' },
  { name: 'Balbriggan Slipway', lat: 53.6103, lon: -6.1833, country: 'IE' },
  { name: 'Howth Slipway', lat: 53.3865, lon: -6.0695, country: 'IE' },
  { name: 'Dun Laoghaire Slipway', lat: 53.2897, lon: -6.1289, country: 'IE' },
  { name: 'Arklow Slipway', lat: 52.7990, lon: -6.1395, country: 'IE' },
  { name: 'Wexford Slipway', lat: 52.3336, lon: -6.4575, country: 'IE' },
  { name: 'Dunmore East Slipway', lat: 52.1475, lon: -6.9920, country: 'IE' },
  { name: 'Cobh Slipway', lat: 51.8475, lon: -8.2995, country: 'IE' },
  { name: 'Kinsale Slipway', lat: 51.7035, lon: -8.5260, country: 'IE' },
  { name: 'Fenit Slipway', lat: 52.2685, lon: -9.8695, country: 'IE' },
  { name: 'Galway Slipway', lat: 53.2685, lon: -9.0615, country: 'IE' },
  { name: 'Clifden Slipway', lat: 53.4875, lon: -10.0185, country: 'IE' },
  { name: 'Killybegs Slipway', lat: 54.6315, lon: -8.4425, country: 'IE' },
  { name: 'Malin Head Slipway', lat: 55.3757, lon: -7.3906, country: 'IE' },
  // Northern Ireland
  { name: 'Bangor Marina Slipway', lat: 54.6635, lon: -5.6690, country: 'IE' },
  { name: 'Donaghadee Slipway', lat: 54.6430, lon: -5.5325, country: 'IE' },
  { name: 'Strangford Slipway', lat: 54.3675, lon: -5.5536, country: 'IE' },
  { name: 'Portaferry Slipway', lat: 54.3803, lon: -5.5519, country: 'IE' },
  { name: 'Kilkeel Slipway', lat: 54.0590, lon: -5.9960, country: 'IE' },
  { name: 'Carlingford Marina Slipway', lat: 54.0428, lon: -6.1905, country: 'IE' },
  { name: 'Warrenpoint Slipway', lat: 54.0980, lon: -6.2540, country: 'IE' },
  { name: 'Portavogie Slipway', lat: 54.4560, lon: -5.4395, country: 'IE' },
  { name: 'Ballycastle Slipway', lat: 55.2035, lon: -6.2430, country: 'IE' },
  // UNITED KINGDOM
  { name: 'Portsmouth Camber Slip', lat: 50.7925, lon: -1.1055, country: 'UK' },
  { name: 'Plymouth Mount Batten Slip', lat: 50.3585, lon: -4.1305, country: 'UK' },
  { name: 'Swansea Marina Slipway', lat: 51.6110, lon: -3.9350, country: 'UK' },
  { name: 'Cardiff Bay Slipway', lat: 51.4505, lon: -3.1615, country: 'UK' },
  { name: 'Liverpool Marina Slip', lat: 53.3884, lon: -2.9716, country: 'UK' },
  { name: 'Blackpool Slipway', lat: 53.8181, lon: -3.0583, country: 'UK' },
  { name: 'Aberdeen Nigg Bay Slip', lat: 57.1355, lon: -2.0525, country: 'UK' },
  { name: 'Weymouth Slipway', lat: 50.6075, lon: -2.4465, country: 'UK' },
  { name: 'St Ives Harbour Slipway', lat: 50.2145, lon: -5.4795, country: 'UK' },
  { name: 'Largs Marina Slipway', lat: 55.7725, lon: -4.8585, country: 'UK' }
];

// ============================================
// Harbours Data (Major Harbours)
// ============================================
const HARBOURS = [
  { name: 'Dublin Port', lat: 53.3490, lon: -6.2020, country: 'IE' },       // Offset from station
  { name: 'Cork Harbour', lat: 51.8520, lon: -8.2940, country: 'IE' },      // Offset from Cobh pier/slipway
  { name: 'Galway Harbour', lat: 53.2725, lon: -9.0540, country: 'IE' },    // Offset from pier
  { name: 'Waterford Harbour', lat: 52.2633, lon: -7.0911, country: 'IE' },
  { name: 'Limerick Harbour', lat: 52.6639, lon: -8.6308, country: 'IE' },
  { name: 'Drogheda Port', lat: 53.7189, lon: -6.3475, country: 'IE' },
  { name: 'Rosslare Harbour', lat: 52.2550, lon: -6.3360, country: 'IE' },  // Offset from station
  { name: 'Dun Laoghaire Harbour', lat: 53.2960, lon: -6.1320, country: 'IE' },  // Offset from pier
  { name: 'Howth Harbour', lat: 53.3920, lon: -6.0640, country: 'IE' },     // Offset from pier/station
  { name: 'Killybegs Harbour', lat: 54.6370, lon: -8.4360, country: 'IE' }, // Offset from pier/station
  { name: 'Greencastle Harbour', lat: 55.1997, lon: -6.9836, country: 'IE' },
  { name: 'Castletownbere Harbour', lat: 51.6520, lon: -9.9080, country: 'IE' }, // Offset from station
  { name: 'Bantry Harbour', lat: 51.6820, lon: -9.4500, country: 'IE' },    // Offset from station
  { name: 'Schull Harbour', lat: 51.5295, lon: -9.5390, country: 'IE' },    // Offset from station
  { name: 'Baltimore Harbour', lat: 51.4828, lon: -9.3722, country: 'IE' },
  // East Coast additions
  { name: 'Courtown Harbour', lat: 52.6480, lon: -6.2260, country: 'IE' },  // Offset from pier/station
  { name: 'Wicklow Harbour', lat: 52.9825, lon: -6.0305, country: 'IE' },   // Offset from pier
  { name: 'Arklow Harbour', lat: 52.7995, lon: -6.1390, country: 'IE' },    // Offset from pier/station/slipway
  { name: 'Skerries Harbour', lat: 53.5835, lon: -6.1060, country: 'IE' },  // Offset from pier/station/slipway
  { name: 'Balbriggan Harbour', lat: 53.6120, lon: -6.1805, country: 'IE' }, // Offset from slipway
  { name: 'Dundalk Harbour', lat: 53.9875, lon: -6.3833, country: 'IE' },
  // South Coast additions
  { name: 'Youghal Harbour', lat: 51.9565, lon: -7.8420, country: 'IE' },   // Offset from pier
  { name: 'Kinsale Harbour', lat: 51.7075, lon: -8.5195, country: 'IE' },   // Offset from pier/slipway/station
  { name: 'Union Hall Harbour', lat: 51.5425, lon: -9.1360, country: 'IE' }, // Offset from pier/station
  // West Coast additions
  { name: 'Westport Harbour', lat: 53.7995, lon: -9.5195, country: 'IE' },  // Offset from pier/station
  { name: 'Sligo Harbour', lat: 54.2715, lon: -8.4720, country: 'IE' },     // Offset from station
  { name: 'Roundstone Harbour', lat: 53.4015, lon: -9.9210, country: 'IE' }, // Offset from pier
  { name: 'Cleggan Harbour', lat: 53.5585, lon: -10.1215, country: 'IE' },  // Offset from pier
  { name: 'Belfast Harbour', lat: 54.6110, lon: -5.9250, country: 'IE' },   // Offset from station
  { name: 'Bangor Marina', lat: 54.6640, lon: -5.6675, country: 'IE' },     // Offset from pier/slipway
  { name: 'Larne Harbour', lat: 54.8550, lon: -5.8100, country: 'IE' },     // Offset from station
  { name: 'Portrush Harbour', lat: 55.2080, lon: -6.6530, country: 'IE' },  // Offset from pier/station
  { name: 'Coleraine Marina', lat: 55.1333, lon: -6.6667, country: 'IE' },
  { name: 'Ardglass Harbour', lat: 54.2630, lon: -5.6030, country: 'IE' },  // Offset from pier
  { name: 'Portavogie Harbour', lat: 54.4600, lon: -5.4335, country: 'IE' }, // Offset from pier/slipway
  { name: 'Kilkeel Harbour', lat: 54.0635, lon: -5.9900, country: 'IE' },   // Offset from pier/slipway
  { name: 'Warrenpoint Harbour', lat: 54.1015, lon: -6.2490, country: 'IE' }, // Offset from slipway
  { name: 'Carlingford Marina', lat: 54.0460, lon: -6.1855, country: 'IE' },
  // UNITED KINGDOM
  { name: 'Portsmouth Harbour', lat: 50.8198, lon: -1.1080, country: 'UK' },
  { name: 'Plymouth Barbican', lat: 50.3665, lon: -4.1365, country: 'UK' },
  { name: 'Falmouth Harbour', lat: 50.1545, lon: -5.0645, country: 'UK' },
  { name: 'Milford Haven', lat: 51.7147, lon: -5.0411, country: 'UK' },
  { name: 'Holyhead Harbour', lat: 53.3147, lon: -4.6311, country: 'UK' },
  { name: 'Liverpool Docks', lat: 53.4084, lon: -2.9916, country: 'UK' },
  { name: 'Hull Docks', lat: 53.7443, lon: -0.3325, country: 'UK' },
  { name: 'Newcastle Quayside', lat: 54.9705, lon: -1.6025, country: 'UK' },
  { name: 'Aberdeen Harbour', lat: 57.1447, lon: -2.0811, country: 'UK' },
  { name: 'Edinburgh (Leith) Port', lat: 55.9814, lon: -3.1704, country: 'UK' },
  { name: 'Cardiff Bay', lat: 51.4580, lon: -3.1650, country: 'UK' },
  { name: 'Swansea Marina', lat: 51.6110, lon: -3.9350, country: 'UK' },
  { name: 'Dover Harbour', lat: 51.1215, lon: 1.3155, country: 'UK' },
  { name: 'Shoreham Harbour', lat: 50.8325, lon: -0.2525, country: 'UK' },
  { name: 'Poole Harbour', lat: 50.7085, lon: -1.9855, country: 'UK' },
  { name: 'Padstow Harbour', lat: 50.5415, lon: -4.9355, country: 'UK' },
  { name: 'Whitehaven Harbour', lat: 54.5495, lon: -3.5935, country: 'UK' },
  { name: 'Eyemouth Harbour', lat: 55.8715, lon: -2.0885, country: 'UK' },
  { name: 'Oban North Pier', lat: 56.4155, lon: -5.4765, country: 'UK' },
  { name: 'Whitby Harbour', lat: 54.4885, lon: -0.6125, country: 'UK' },
  { name: 'Falmouth Custom House Quay', lat: 50.1525, lon: -5.0685, country: 'UK' },
  { name: 'Crail Harbour', lat: 56.2585, lon: -2.6245, country: 'UK' },
  { name: 'Pittenweem Harbour', lat: 56.2125, lon: -2.7295, country: 'UK' }
];


// ============================================
// State
// ============================================
let state = {
  map: null,
  communityMap: null,
  depthMap: null,
  chart: null,
  selectedStation: null,
  markers: {},
  shopMarkers: null,
  pierMarkers: null,
  rampMarkers: null,
  harbourMarkers: null,
  activeFilters: { stations: true, shops: true, piers: true, ramps: true, harbours: true },
  tideData: {},
  currentWeatherData: null,
  currentSwellData: null,
  currentWeatherDaily: null, // Store 7-day weather
  forecastOffset: 0, // 0 = Today, 1 = Tomorrow, etc.
  isLoading: false,
  catches: [], // Will be loaded from Firebase
  currentModalLatLng: null,
  user: JSON.parse(localStorage.getItem('fishing_user') || sessionStorage.getItem('fishing_user') || 'null'),
  authMode: 'login', // 'login' or 'signup'
  allUsers: JSON.parse(localStorage.getItem('fishing_all_users') || '[]'),
  supportMessages: JSON.parse(localStorage.getItem('fishing_support_messages') || '[]'),
  moderatorRequests: [],
  modRequestFilter: 'pending',
  auditLogs: [],
  ticketMeta: {},
  currentReplyUserId: null,
  visibleCatchesCount: 10, // Limit of catches displayed in community feed
  feedSearchQuery: '', // Filter search query for the community feed
  fishingMode: 'sea', // 'sea' or 'freshwater'
  currentRegion: localStorage.getItem('fishing_region') || 'IE' // 'IE' or 'UK'
};

// ============================================
// Freshwater Fishing Spots Data
// ============================================
const FRESHWATER_SPOTS = [
  // ===== CONNACHT (Galway, Mayo, Sligo, Roscommon, Leitrim) =====
  { id: 'lough_corrib', name: 'Lough Corrib', type: 'Lake', lat: 53.4167, lng: -9.1833, species: ['Brown Trout', 'Pike', 'Salmon', 'Perch'], licenseRequired: true, licenseType: 'Salmon/Sea Trout License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: "Ireland's largest lake. Famous mayfly hatches May-June." },
  { id: 'lough_mask', name: 'Lough Mask', type: 'Lake', lat: 53.60, lng: -9.40, species: ['Brown Trout', 'Pike', 'Ferox Trout'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Crystal clear water. Excellent fly fishing.' },
  { id: 'lough_conn', name: 'Lough Conn', type: 'Lake', lat: 53.95, lng: -9.53, species: ['Salmon', 'Brown Trout', 'Sea Trout'], licenseRequired: true, licenseType: 'Salmon/Sea Trout License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Best April-September.' },
  { id: 'lough_cullin', name: 'Lough Cullin', type: 'Lake', lat: 53.87, lng: -9.47, species: ['Brown Trout', 'Pike'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Connected to Lough Conn.' },
  { id: 'lough_beltra', name: 'Lough Beltra', type: 'Lake', lat: 53.83, lng: -9.70, species: ['Salmon', 'Sea Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Scenic Mayo lake.' },
  { id: 'lough_inagh', name: 'Lough Inagh', type: 'Lake', lat: 53.48, lng: -9.85, species: ['Salmon', 'Sea Trout', 'Brown Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Connemara. Part of Ballynahinch system.' },
  { id: 'kylemore_lough', name: 'Kylemore Lough', type: 'Lake', lat: 53.55, lng: -9.88, species: ['Salmon', 'Sea Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'At base of Kylemore Abbey.' },
  { id: 'derryclare_lough', name: 'Derryclare Lough', type: 'Lake', lat: 53.48, lng: -9.82, species: ['Salmon', 'Brown Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Connemara scenic lake.' },
  { id: 'lough_gill', name: 'Lough Gill', type: 'Lake', lat: 54.25, lng: -8.40, species: ['Pike', 'Perch', 'Brown Trout'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Sligo/Leitrim border. Isle of Innisfree.' },
  { id: 'glencar_lake', name: 'Glencar Lake', type: 'Lake', lat: 54.35, lng: -8.38, species: ['Brown Trout'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Scenic lake near waterfall.' },
  { id: 'lough_allen', name: 'Lough Allen', type: 'Lake', lat: 54.08, lng: -8.05, species: ['Pike', 'Perch', 'Bream'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Source of River Shannon.' },
  { id: 'lough_key', name: 'Lough Key', type: 'Lake', lat: 53.98, lng: -8.18, species: ['Pike', 'Perch', 'Bream', 'Roach'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Roscommon. Forest park nearby.' },
  { id: 'lough_rinn', name: 'Lough Rinn', type: 'Lake', lat: 53.90, lng: -7.95, species: ['Pike', 'Perch', 'Bream'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Leitrim. Good coarse fishing.' },
  { id: 'river_moy', name: 'River Moy', type: 'River', lat: 54.10, lng: -9.15, species: ['Salmon', 'Sea Trout'], licenseRequired: true, licenseType: 'Salmon License + Local Permit', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Top salmon river. Ridge Pool famous.' },
  { id: 'river_erriff', name: 'River Erriff', type: 'River', lat: 53.63, lng: -9.72, species: ['Salmon', 'Sea Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Excellent spate river.' },
  { id: 'owenmore_river', name: 'Owenmore River', type: 'River', lat: 53.90, lng: -9.92, species: ['Salmon'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Mayo salmon fishery.' },

  // ===== MUNSTER (Kerry, Cork, Clare, Limerick, Tipperary, Waterford) =====
  { id: 'killarney_lakes', name: 'Killarney Lakes (Lough Leane)', type: 'Lake', lat: 52.02, lng: -9.52, species: ['Salmon', 'Brown Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Free fishing. Stunning scenery.' },
  { id: 'muckross_lake', name: 'Muckross Lake', type: 'Lake', lat: 52.00, lng: -9.50, species: ['Brown Trout'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Middle Killarney lake.' },
  { id: 'lough_currane', name: 'Lough Currane', type: 'Lake', lat: 51.82, lng: -10.15, species: ['Salmon', 'Sea Trout'], licenseRequired: true, licenseType: 'Salmon/Sea Trout License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Waterville. World famous sea trout.' },
  { id: 'lough_gill_kerry', name: 'Lough Gill (Dingle)', type: 'Lake', lat: 52.1590, lng: -10.0420, species: ['Brown Trout'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Dingle Peninsula. Wadeable. Stocked with big brownies.' },
  { id: 'caragh_lake', name: 'Caragh Lake', type: 'Lake', lat: 52.00, lng: -9.87, species: ['Salmon', 'Brown Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Kerry gem.' },
  { id: 'barfinnihy_lake', name: 'Barfinnihy Lake', type: 'Lake', lat: 51.93, lng: -9.85, species: ['Rainbow Trout'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Stocked monthly with rainbows.' },
  { id: 'lough_derg', name: 'Lough Derg', type: 'Lake', lat: 52.92, lng: -8.33, species: ['Pike', 'Brown Trout', 'Perch', 'Bream'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Third largest lake. Great pike fishing.' },
  { id: 'lake_inchiquin', name: 'Lake Inchiquin', type: 'Lake', lat: 52.90, lng: -9.05, species: ['Brown Trout', 'Pike'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Clare. Scenic limestone lake.' },
  { id: 'lough_bofinne', name: 'Lough Bofinne', type: 'Lake', lat: 51.70, lng: -9.50, species: ['Rainbow Trout', 'Brown Trout', 'Pike'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Near Bantry. IFI stocked.' },
  { id: 'shepperton_lakes', name: 'Shepperton Lakes', type: 'Lake', lat: 51.55, lng: -9.27, species: ['Rainbow Trout', 'Brown Trout'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Skibbereen. IFI stocked.' },
  { id: 'river_shannon', name: 'River Shannon', type: 'River', lat: 52.67, lng: -8.63, species: ['Salmon', 'Brown Trout', 'Pike', 'Bream', 'Roach'], licenseRequired: true, licenseType: 'Salmon License (salmon only)', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: "Ireland's longest river." },
  { id: 'river_blackwater_munster', name: 'Munster Blackwater', type: 'River', lat: 52.13, lng: -8.00, species: ['Salmon', 'Brown Trout', 'Sea Trout'], licenseRequired: true, licenseType: 'Salmon License + Permit', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'The Irish Rhine.' },
  { id: 'river_laune', name: 'River Laune', type: 'River', lat: 52.07, lng: -9.75, species: ['Salmon', 'Sea Trout', 'Brown Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Flows from Killarney Lakes.' },
  { id: 'river_feale', name: 'River Feale', type: 'River', lat: 52.45, lng: -9.40, species: ['Salmon', 'Sea Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Kerry/Limerick border.' },
  { id: 'river_suir', name: 'River Suir', type: 'River', lat: 52.35, lng: -7.50, species: ['Salmon', 'Brown Trout', 'Sea Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Three Sisters river.' },
  { id: 'river_bandon', name: 'River Bandon', type: 'River', lat: 51.73, lng: -8.73, species: ['Salmon', 'Sea Trout', 'Brown Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Cork river.' },
  { id: 'river_lee', name: 'River Lee', type: 'River', lat: 51.90, lng: -8.90, species: ['Salmon', 'Sea Trout', 'Brown Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Flows through Cork city.' },

  // ===== LEINSTER (Dublin, Wicklow, Wexford, Carlow, Kilkenny, Laois, Offaly, Westmeath, Longford, Meath, Louth, Kildare) =====
  // Dublin Area
  { id: 'river_liffey', name: 'River Liffey', type: 'River', lat: 53.35, lng: -6.30, species: ['Brown Trout', 'Salmon', 'Sea Trout', 'Roach'], licenseRequired: true, licenseType: 'Salmon License (salmon only)', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Dublin. Free stretch at Islandbridge & above Leixlip.' },
  { id: 'leixlip_reservoir', name: 'Leixlip Reservoir', type: 'Lake', lat: 53.37, lng: -6.48, species: ['Roach', 'Rudd', 'Tench', 'Pike', 'Perch'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Free fishing. Good coarse & pike.' },
  { id: 'royal_canal', name: 'Royal Canal', type: 'River', lat: 53.40, lng: -6.45, species: ['Roach', 'Perch', 'Tench', 'Pike', 'Carp'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Dublin to Shannon. Free coarse fishing. Maynooth stretch good.' },
  { id: 'grand_canal_dublin', name: 'Grand Canal (Dublin)', type: 'River', lat: 53.33, lng: -6.32, species: ['Bream', 'Roach', 'Rudd', 'Tench', 'Carp'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Free fishing. Clondalkin & Dolphins Barn areas.' },
  { id: 'river_tolka', name: 'River Tolka', type: 'River', lat: 53.38, lng: -6.25, species: ['Brown Trout', 'Sea Trout'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'North Dublin. Urban stream with trout.' },
  { id: 'river_dodder', name: 'River Dodder', type: 'River', lat: 53.30, lng: -6.23, species: ['Brown Trout', 'Sea Trout'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'South Dublin. Runs through city.' },
  // Drogheda/Boyne Valley Area
  { id: 'river_boyne', name: 'River Boyne', type: 'River', lat: 53.72, lng: -6.35, species: ['Brown Trout', 'Salmon', 'Sea Trout', 'Bream', 'Roach'], licenseRequired: true, licenseType: 'Salmon License (salmon only)', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Premier trout fishery. Slane, Navan, Trim.' },
  { id: 'river_fane', name: 'River Fane', type: 'River', lat: 54.00, lng: -6.42, species: ['Brown Trout', 'Salmon', 'Sea Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Louth/Monaghan. Good wild brown trout.' },
  { id: 'river_dee', name: 'River Dee', type: 'River', lat: 53.95, lng: -6.55, species: ['Brown Trout', 'Salmon'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Louth. Runs to Ardee.' },
  { id: 'river_glyde', name: 'River Glyde', type: 'River', lat: 53.92, lng: -6.57, species: ['Brown Trout', 'Salmon'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Louth. Good brown trout.' },
  // Wicklow
  { id: 'blessington_lakes', name: 'Blessington Lakes', type: 'Lake', lat: 53.15, lng: -6.55, species: ['Brown Trout', 'Pike', 'Perch', 'Roach'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Near Glendalough. Permit required.' },
  { id: 'lough_dan', name: 'Lough Dan', type: 'Lake', lat: 53.08, lng: -6.28, species: ['Brown Trout', 'Minnow', 'Eel'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Wicklow Mountains. Scenic.' },
  { id: 'lough_tay', name: 'Lough Tay (Guinness Lake)', type: 'Lake', lat: 53.10, lng: -6.25, species: ['Brown Trout'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Private but worth noting. Dramatic views.' },
  { id: 'annamoe_trout_fishery', name: 'Annamoe Trout Fishery', type: 'Lake', lat: 53.05, lng: -6.25, species: ['Rainbow Trout', 'Brown Trout'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Near Glendalough. Fly fishing.' },
  { id: 'roundwood_lakes', name: 'Roundwood Lakes', type: 'Lake', lat: 53.07, lng: -6.23, species: ['Brown Trout'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Wicklow. Scenic trout fishing.' },
  // Midlands & Rest of Leinster
  { id: 'lough_ennell', name: 'Lough Ennell', type: 'Lake', lat: 53.45, lng: -7.38, species: ['Brown Trout', 'Perch', 'Pike'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Westmeath. Good trout & coarse.' },
  { id: 'lough_owel', name: 'Lough Owel', type: 'Lake', lat: 53.55, lng: -7.37, species: ['Brown Trout'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Westmeath. Quality trout.' },
  { id: 'lough_derravaragh', name: 'Lough Derravaragh', type: 'Lake', lat: 53.62, lng: -7.32, species: ['Brown Trout', 'Pike', 'Perch'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Children of Lir legend.' },
  { id: 'lough_sheelin', name: 'Lough Sheelin', type: 'Lake', lat: 53.78, lng: -7.33, species: ['Brown Trout'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Famous mayfly fishing.' },
  { id: 'lough_boora', name: 'Lough Boora', type: 'Lake', lat: 53.25, lng: -7.70, species: ['Tench', 'Roach', 'Perch'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Offaly. Great for kids.' },
  { id: 'grand_canal', name: 'Grand Canal (Midlands)', type: 'River', lat: 53.27, lng: -7.05, species: ['Bream', 'Rudd', 'Tench', 'Roach', 'Perch'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Enfield & Edenderry sections.' },
  { id: 'river_barrow', name: 'River Barrow', type: 'River', lat: 52.50, lng: -6.95, species: ['Pike', 'Bream', 'Roach', 'Tench'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Carlow/Kilkenny. Coarse paradise.' },
  { id: 'river_slaney', name: 'River Slaney', type: 'River', lat: 52.67, lng: -6.55, species: ['Salmon', 'Brown Trout', 'Sea Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Wexford/Wicklow salmon river.' },
  { id: 'river_dargle', name: 'River Dargle', type: 'River', lat: 53.18, lng: -6.10, species: ['Salmon', 'Sea Trout', 'Brown Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Wicklow spate river.' },
  { id: 'avonmore_river', name: 'Avonmore River', type: 'River', lat: 52.95, lng: -6.20, species: ['Brown Trout'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Wicklow. Near Glendalough.' },
  { id: 'river_nore', name: 'River Nore', type: 'River', lat: 52.65, lng: -7.25, species: ['Salmon', 'Brown Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Kilkenny. Three Sisters.' },

  // ===== ULSTER - Republic (Donegal, Cavan, Monaghan) =====
  { id: 'rosses_lakes', name: 'Rosses Lakes', type: 'Lake', lat: 54.95, lng: -8.35, species: ['Brown Trout', 'Sea Trout', 'Salmon'], licenseRequired: true, licenseType: 'Salmon License for salmon', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Donegal. 130+ small lakes.' },
  { id: 'dunfanaghy_lakes', name: 'Dunfanaghy Lakes', type: 'Lake', lat: 55.18, lng: -7.97, species: ['Brown Trout'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Donegal. Scenic fishing.' },
  { id: 'lough_eske', name: 'Lough Eske', type: 'Lake', lat: 54.72, lng: -8.02, species: ['Brown Trout', 'Salmon'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Donegal. Near Donegal town.' },
  { id: 'lough_melvin', name: 'Lough Melvin', type: 'Lake', lat: 54.42, lng: -8.15, species: ['Brown Trout', 'Salmon', 'Gillaroo', 'Sonaghan'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Border lake. Unique trout varieties.' },
  { id: 'lough_gowna', name: 'Lough Gowna', type: 'Lake', lat: 53.83, lng: -7.53, species: ['Pike', 'Bream', 'Perch'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Cavan. Excellent pike.' },
  { id: 'river_finn', name: 'River Finn', type: 'River', lat: 54.80, lng: -7.72, species: ['Salmon', 'Sea Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Donegal. Spring salmon.' },
  { id: 'river_drowes', name: 'River Drowes', type: 'River', lat: 54.47, lng: -8.25, species: ['Salmon', 'Sea Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Donegal/Leitrim. First salmon often here.' },
  { id: 'gweebarra_river', name: 'Gweebarra River', type: 'River', lat: 54.90, lng: -8.25, species: ['Salmon', 'Sea Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Donegal spate river.' },
  { id: 'owenea_river', name: 'Owenea River', type: 'River', lat: 54.77, lng: -8.37, species: ['Salmon', 'Sea Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Donegal spate river.' },

  // ===== NORTHERN IRELAND =====
  { id: 'lower_lough_erne', name: 'Lower Lough Erne', type: 'Lake', lat: 54.45, lng: -7.75, species: ['Pike', 'Bream', 'Roach', 'Brown Trout'], licenseRequired: true, licenseType: 'DAERA Rod License + Permit', licenseUrl: 'https://www.nidirect.gov.uk/articles/freshwater-angling', notes: 'Fermanagh. Excellent coarse & pike.' },
  { id: 'upper_lough_erne', name: 'Upper Lough Erne', type: 'Lake', lat: 54.18, lng: -7.52, species: ['Pike', 'Bream', 'Roach', 'Perch', 'Tench'], licenseRequired: true, licenseType: 'DAERA Rod License + Permit', licenseUrl: 'https://www.nidirect.gov.uk/articles/freshwater-angling', notes: 'Fermanagh. Exceptional pike.' },
  { id: 'lough_neagh', name: 'Lough Neagh', type: 'Lake', lat: 54.62, lng: -6.40, species: ['Pike', 'Perch', 'Bream', 'Roach', 'Pollan', 'Trout'], licenseRequired: true, licenseType: 'DAERA Rod License + Permit/Ticket', licenseUrl: 'https://www.nidirect.gov.uk/articles/freshwater-angling', notes: 'Largest lake in British Isles.' },
  { id: 'lough_beg', name: 'Lough Beg', type: 'Lake', lat: 54.78, lng: -6.48, species: ['Pike'], licenseRequired: true, licenseType: 'DAERA Rod License + Permit/Ticket', licenseUrl: 'https://www.nidirect.gov.uk/articles/freshwater-angling', notes: 'Antrim. Premier pike fishery.' },
  { id: 'camlough_lake', name: 'Camlough Lake', type: 'Lake', lat: 54.12, lng: -6.38, species: ['Pike', 'Bream', 'Roach', 'Perch'], licenseRequired: true, licenseType: 'DAERA Rod License + Permit', licenseUrl: 'https://www.nidirect.gov.uk/articles/freshwater-angling', notes: 'Armagh. Coarse fishing.' },
  { id: 'clay_lake', name: 'Clay Lake', type: 'Lake', lat: 54.25, lng: -6.72, species: ['Pike', 'Perch'], licenseRequired: true, licenseType: 'DAERA Rod License + Permit', licenseUrl: 'https://www.nidirect.gov.uk/articles/freshwater-angling', notes: 'Armagh pike fishery.' },
  { id: 'river_bush', name: 'River Bush', type: 'River', lat: 55.20, lng: -6.52, species: ['Salmon', 'Sea Trout', 'Brown Trout'], licenseRequired: true, licenseType: 'DAERA Rod License + Local Permit', licenseUrl: 'https://www.nidirect.gov.uk/articles/game-angling', notes: 'Famous NI salmon river.' },
  { id: 'river_bann_lower', name: 'Lower River Bann', type: 'River', lat: 54.85, lng: -6.67, species: ['Salmon', 'Roach', 'Bream', 'Pike'], licenseRequired: true, licenseType: 'DAERA Rod License + Permit', licenseUrl: 'https://www.nidirect.gov.uk/articles/game-angling', notes: 'Portglenone. Top coarse venue.' },
  { id: 'river_foyle', name: 'River Foyle', type: 'River', lat: 54.98, lng: -7.32, species: ['Salmon', 'Sea Trout'], licenseRequired: true, licenseType: 'Loughs Agency License + Permit', licenseUrl: 'https://www.loughs-agency.org/', notes: 'Cross-border. Excellent salmon.', country: 'IE' },
  { id: 'river_mourne_ni', name: 'River Mourne/Strule', type: 'River', lat: 54.60, lng: -7.30, species: ['Salmon', 'Sea Trout'], licenseRequired: true, licenseType: 'Loughs Agency License + Permit', licenseUrl: 'https://www.loughs-agency.org/', notes: 'Tyrone. Salmon & sea trout.', country: 'IE' },

  // UNITED KINGDOM
  { id: 'windermere', name: 'Windermere', type: 'Lake', lat: 54.36, lng: -2.93, species: ['Pike', 'Perch', 'Trout'], country: 'UK', notes: 'Largest natural lake in England.' },
  { id: 'loch_lomond', name: 'Loch Lomond', type: 'Lake', lat: 56.10, lng: -4.63, species: ['Salmon', 'Trout', 'Pike'], country: 'UK', notes: 'Largest lake in GB by surface area.' },
  { id: 'river_thames_oxford', name: 'River Thames (Oxford)', type: 'River', lat: 51.75, lng: -1.25, species: ['Chub', 'Perch', 'Pike'], country: 'UK', notes: 'Excellent coarse fishing.' },
  { id: 'loch_ness', name: 'Loch Ness', type: 'Lake', lat: 57.32, lng: -4.42, species: ['Salmon', 'Trout', 'Pike'], country: 'UK', notes: 'Famous for its depth and legends.' },
  { id: 'loch_tay_uk', name: 'Loch Tay', type: 'Lake', lat: 56.51, lng: -4.13, species: ['Salmon', 'Trout'], country: 'UK', notes: 'Deep loch in Perthshire.' },
  { id: 'lake_vyrnwy', name: 'Lake Vyrnwy', type: 'Lake', lat: 52.76, lng: -3.46, species: ['Trout'], country: 'UK', notes: 'Beautiful reservoir in Wales.' },
  { id: 'river_tweed', name: 'River Tweed', type: 'River', lat: 55.65, lng: -2.48, species: ['Salmon', 'Trout'], country: 'UK', notes: 'World famous salmon river.' },
  { id: 'river_wye', name: 'River Wye', type: 'River', lat: 51.85, lng: -2.63, species: ['Barbel', 'Chub', 'Pike'], country: 'UK', notes: 'Scenic river on the border.' },
  { id: 'river_severn', name: 'River Severn', type: 'River', lat: 52.41, lng: -2.25, species: ['Barbel', 'Chub', 'Pike', 'Zander'], country: 'UK', notes: 'Longest river in GB.' },
  { id: 'rutland_water', name: 'Rutland Water', type: 'Lake', lat: 52.65, lng: -0.66, species: ['Trout', 'Zander', 'Pike'], country: 'UK', notes: 'Premier trout reservoir.' },
  { id: 'grafham_water', name: 'Grafham Water', type: 'Lake', lat: 52.2925, lng: -0.3225, species: ['Trout', 'Perch', 'Zander'], country: 'UK', notes: 'Famous for large perch.' },
  { id: 'loch_awe', name: 'Loch Awe', type: 'Lake', lat: 56.2955, lng: -5.2055, species: ['Salmon', 'Trout', 'Pike'], country: 'UK', notes: 'Known for record-breaking pike.' },
  { id: 'river_tyne_hexham', name: 'River Tyne (Hexham)', type: 'River', lat: 54.9705, lng: -2.1005, species: ['Salmon', 'Trout'], country: 'UK', notes: 'Great salmon river.' },
  { id: 'river_test_romsey', name: 'River Test (Romsey)', type: 'River', lat: 50.9885, lng: -1.5015, species: ['Brown Trout', 'Grayling'], country: 'UK', notes: 'Premier chalk stream.' },
  { id: 'bewl_water', name: 'Bewl Water', type: 'Lake', lat: 51.0775, lng: 0.3925, species: ['Trout', 'Pike'], country: 'UK', notes: 'Large reservoir.' },
  { id: 'chew_valley_lake', name: 'Chew Valley Lake', type: 'Lake', lat: 51.3415, lng: -2.6125, species: ['Trout', 'Pike'], country: 'UK', notes: 'Top pike and trout water.' },
  { id: 'bala_lake', name: 'Bala Lake', type: 'Lake', lat: 52.8945, lng: -3.6045, species: ['Trout', 'Pike'], country: 'UK', notes: 'Wales largest natural lake.' },
  { id: 'river_wye_hereford', name: 'River Wye (Hereford)', type: 'River', lat: 52.0545, lng: -2.7155, species: ['Barbel', 'Chub'], country: 'UK', notes: 'Excellent coarse section.' },

  // ===== MORE IRELAND CANALS & RIVERS =====
  { id: 'barrow_navigation', name: 'Barrow Navigation (Canal)', type: 'Canal', lat: 52.65, lng: -6.98, species: ['Bream', 'Roach', 'Perch', 'Tench', 'Pike'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Carlow to St Mullins. 69km of navigation. Excellent coarse fishing from towpath.', country: 'IE' },
  { id: 'shannon_erne_waterway', name: 'Shannon-Erne Waterway', type: 'Canal', lat: 54.05, lng: -7.82, species: ['Bream', 'Roach', 'Perch', 'Pike', 'Tench'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Links Leitrim to Fermanagh. 60km restored canal. Excellent pike & bream.', country: 'IE' },
  { id: 'ulster_canal', name: 'Ulster Canal (Restored Section)', type: 'Canal', lat: 54.30, lng: -7.05, species: ['Bream', 'Perch', 'Roach', 'Pike'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Monaghan/Fermanagh. Undergoing restoration. Free coarse fishing.', country: 'IE' },
  { id: 'newry_canal', name: 'Newry Canal', type: 'Canal', lat: 54.18, lng: -6.34, species: ['Bream', 'Roach', 'Perch', 'Tench', 'Rudd'], licenseRequired: true, licenseType: 'DAERA Rod License', licenseUrl: 'https://www.nidirect.gov.uk/articles/freshwater-angling', notes: 'Oldest summit-level canal in Britain & Ireland. Good coarse fishing along towpath.', country: 'IE' },
  { id: 'lagan_navigation', name: 'Lagan Navigation', type: 'Canal', lat: 54.50, lng: -6.05, species: ['Bream', 'Roach', 'Perch', 'Pike'], licenseRequired: true, licenseType: 'DAERA Rod License', licenseUrl: 'https://www.nidirect.gov.uk/articles/freshwater-angling', notes: 'Belfast to Lough Neagh. Good access along towpath for coarse fish.', country: 'IE' },
  { id: 'river_erne', name: 'River Erne', type: 'River', lat: 54.25, lng: -7.65, species: ['Pike', 'Bream', 'Roach', 'Brown Trout', 'Salmon'], licenseRequired: true, licenseType: 'Loughs Agency / DAERA License', licenseUrl: 'https://www.loughs-agency.org/', notes: 'Flows through Lough Erne system. Exceptional pike. Cross-border fishery.', country: 'IE' },
  { id: 'river_corrib', name: 'River Corrib', type: 'River', lat: 53.27, lng: -9.05, species: ['Salmon', 'Sea Trout', 'Brown Trout'], licenseRequired: true, licenseType: 'Salmon License + Corrib Permit', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Galway city. Short but prolific salmon river. Famous weir pools.', country: 'IE' },
  { id: 'river_bann_upper', name: 'Upper River Bann', type: 'River', lat: 54.38, lng: -6.48, species: ['Salmon', 'Sea Trout', 'Brown Trout'], licenseRequired: true, licenseType: 'DAERA Rod License + Permit', licenseUrl: 'https://www.nidirect.gov.uk/articles/game-angling', notes: 'From Banbridge to Lough Neagh. Good salmon & trout water.', country: 'IE' },
  { id: 'river_suck', name: 'River Suck', type: 'River', lat: 53.50, lng: -8.18, species: ['Bream', 'Roach', 'Pike', 'Perch', 'Tench'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Roscommon/Galway border. Excellent coarse fishing. Irish match record venue.', country: 'IE' },
  { id: 'river_inny', name: 'River Inny', type: 'River', lat: 53.58, lng: -7.62, species: ['Pike', 'Perch', 'Bream', 'Roach'], licenseRequired: false, licenseType: null, licenseUrl: null, notes: 'Westmeath/Longford. Flows into Lough Ree. Good pike & coarse.', country: 'IE' },
  { id: 'river_deel_limerick', name: 'River Deel', type: 'River', lat: 52.55, lng: -9.22, species: ['Salmon', 'Sea Trout', 'Brown Trout'], licenseRequired: true, licenseType: 'Salmon License', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Limerick/Mayo. Spring salmon. Spate river, best after rain.', country: 'IE' },
  { id: 'river_mulkear', name: 'River Mulkear', type: 'River', lat: 52.60, lng: -8.48, species: ['Salmon', 'Sea Trout', 'Brown Trout'], licenseRequired: true, licenseType: 'Salmon License + Local Permit', licenseUrl: 'https://fisheriesireland.ie/angling-licences/', notes: 'Limerick. Spring & summer salmon. Excellent wild trout.', country: 'IE' },

  // ===== MORE UK CANALS & RIVERS =====
  { id: 'grand_union_canal', name: 'Grand Union Canal', type: 'Canal', lat: 51.97, lng: -1.04, species: ['Bream', 'Roach', 'Perch', 'Tench', 'Carp', 'Pike'], country: 'UK', notes: 'London to Birmingham. 220 miles. One of the most popular canal fishing venues in England.' },
  { id: 'oxford_canal', name: 'Oxford Canal', type: 'Canal', lat: 52.22, lng: -1.40, species: ['Roach', 'Bream', 'Tench', 'Perch', 'Carp'], country: 'UK', notes: 'Coventry to Oxford. 77 miles. Scenic with good all-round coarse fishing.' },
  { id: 'kennet_avon_canal', name: 'Kennet & Avon Canal', type: 'Canal', lat: 51.40, lng: -1.78, species: ['Tench', 'Bream', 'Roach', 'Carp', 'Perch', 'Pike'], country: 'UK', notes: 'Bath to Reading. 87 miles. Popular for tench & bream. Free fishing EA licence required.' },
  { id: 'leeds_liverpool_canal', name: 'Leeds & Liverpool Canal', type: 'Canal', lat: 53.72, lng: -2.48, species: ['Bream', 'Roach', 'Perch', 'Tench', 'Carp', 'Chub'], country: 'UK', notes: 'Longest single canal in England. Great variety of coarse fish throughout.' },
  { id: 'shropshire_union_canal', name: 'Shropshire Union Canal', type: 'Canal', lat: 52.82, lng: -2.60, species: ['Chub', 'Perch', 'Roach', 'Bream', 'Tench', 'Pike'], country: 'UK', notes: 'Chester to Wolverhampton. Known for big chub and perch. Good match venue.' },
  { id: 'trent_mersey_canal', name: 'Trent & Mersey Canal', type: 'Canal', lat: 52.97, lng: -1.95, species: ['Bream', 'Roach', 'Perch', 'Chub', 'Carp', 'Tench'], country: 'UK', notes: 'Great Haywood to Daresbury. 93 miles. Very popular match canal. Prolific bream shoals.' },
  { id: 'river_trent', name: 'River Trent', type: 'River', lat: 52.95, lng: -1.15, species: ['Barbel', 'Chub', 'Bream', 'Roach', 'Perch', 'Pike', 'Zander'], country: 'UK', notes: 'Third longest river in UK. Home of the English record barbel. Prolific year-round fishing.' },
  { id: 'river_avon_warwickshire', name: 'River Avon (Warwickshire)', type: 'River', lat: 52.19, lng: -1.70, species: ['Barbel', 'Chub', 'Bream', 'Roach', 'Pike', 'Perch'], country: 'UK', notes: 'Stratford-upon-Avon to Tewkesbury. Excellent barbel & chub water. Free EA licence required.' },
  { id: 'river_great_ouse', name: 'River Great Ouse', type: 'River', lat: 52.35, lng: -0.28, species: ['Bream', 'Roach', 'Chub', 'Barbel', 'Pike', 'Perch', 'Zander'], country: 'UK', notes: 'Northamptonshire to The Wash. Famous for bream & pike. Good zander in lower reaches.' },
  { id: 'river_nene', name: 'River Nene', type: 'River', lat: 52.38, lng: -0.55, species: ['Bream', 'Roach', 'Perch', 'Pike', 'Zander', 'Chub'], country: 'UK', notes: 'Northampton to the Wash. Excellent coarse river. Good match fishing throughout.' },
  { id: 'river_dee_wales', name: 'River Dee (Wales)', type: 'River', lat: 52.95, lng: -3.00, species: ['Salmon', 'Brown Trout', 'Grayling', 'Chub', 'Barbel'], country: 'UK', notes: 'North Wales & Chester. World class salmon & grayling river. Spectacular scenery.' },
  { id: 'river_spey', name: 'River Spey', type: 'River', lat: 57.42, lng: -3.55, species: ['Salmon', 'Sea Trout', 'Brown Trout', 'Grayling'], country: 'UK', notes: 'Scotland. Fastest flowing major river in UK. Famous for Spey casting & spring salmon.' },
  { id: 'caledonian_canal', name: 'Caledonian Canal', type: 'Canal', lat: 57.19, lng: -4.48, species: ['Salmon', 'Brown Trout', 'Pike', 'Perch'], country: 'UK', notes: 'Fort William to Inverness. Links the lochs of the Great Glen. Unique fishing experience.' }
];

// ============================================
// Freshwater Fishing Parks Data
// ============================================
const FRESHWATER_PARKS = [
  { id: 'lough_boora', name: 'Lough Boora Discovery Park', lat: 53.25, lng: -7.70, county: 'Offaly', species: ['Tench', 'Roach', 'Perch'], notes: 'Excellent for families. April-October.', website: 'https://www.loughboora.com/' },
  { id: 'lough_key_park', name: 'Lough Key Forest Park', lat: 53.98, lng: -8.18, county: 'Roscommon', species: ['Pike', 'Perch', 'Bream'], notes: 'Fishing from docks. Coillte managed.', website: 'https://www.loughkey.ie/' },
  { id: 'corkagh_park', name: 'Corkagh Park Fishery', lat: 53.31, lng: -6.40, county: 'Dublin', species: ['Rainbow Trout', 'Brown Trout'], notes: 'Wheelchair accessible. Urban fishery.', website: null },
  { id: 'rathbeggan_lakes', name: 'Rathbeggan Lakes', lat: 53.62, lng: -6.62, county: 'Meath', species: ['Rainbow Trout'], notes: 'Stocked fishery. Family friendly.', website: 'https://www.rathbegganlakes.ie/' },
  { id: 'lough_muckno', name: 'Lough Muckno Leisure Park', lat: 54.07, lng: -6.70, county: 'Monaghan', species: ['Pike', 'Bream', 'Rudd', 'Perch'], notes: 'Public park. Good coarse fishing.', website: null },
  { id: 'annagh_lake_park', name: 'Annagh Lake', lat: 53.83, lng: -6.95, county: 'Cavan', species: ['Rainbow Trout', 'Brown Trout'], notes: 'Stocked May-September.', website: null },
  { id: 'castle_lake', name: 'Castle Lake (Virginia)', lat: 53.83, lng: -7.08, county: 'Cavan', species: ['Pike', 'Perch', 'Bream'], notes: 'Disabled angling facilities.', website: null },
  { id: 'oaklands_lake', name: 'Oaklands Lake', lat: 52.40, lng: -6.95, county: 'Wexford', species: ['Coarse Fish'], notes: 'New Ross. Accessible stands.', website: null },
  { id: 'ballyshunnock', name: 'Ballyshunnock Reservoir', lat: 52.22, lng: -7.18, county: 'Waterford', species: ['Brown Trout'], notes: 'Scenic reservoir. Fly fishing.', website: null },
  { id: 'laois_angling', name: 'Laois Angling Centre', lat: 53.05, lng: -7.55, county: 'Laois', species: ['Rainbow Trout', 'Brown Trout', 'Carp', 'Bream'], notes: 'Multiple lakes. Well stocked.', website: 'https://www.laoisanglingcentre.ie/' },
  { id: 'angling_for_all', name: 'Angling for All (Aughrim)', lat: 52.85, lng: -6.32, county: 'Wicklow', species: ['Rainbow Trout', 'Brown Trout'], notes: 'National disabled facility. Year round.', website: null },
  { id: 'tinnehinch', name: 'Tinnehinch Fly Fishery', lat: 53.18, lng: -6.17, county: 'Wicklow', species: ['Rainbow Trout'], notes: 'Enniskerry. Open all year.', website: null, country: 'IE' },
  { id: 'annamoe_fishery', name: 'Annamoe Trout Fishery', lat: 53.05, lng: -6.25, county: 'Wicklow', species: ['Rainbow Trout', 'Brown Trout'], notes: 'Near Glendalough. Fly & bait.', website: null, country: 'IE' },
  { id: 'rathcon_fishery', name: 'Rathcon Trout Fishery', lat: 53.02, lng: -6.28, county: 'Wicklow', species: ['Rainbow Trout'], notes: '8.5 acre lake. Open all year.', website: null, country: 'IE' },
  { id: 'loch_mahon_wexford', name: 'Loch Mahon Fishing Lakes', lat: 52.3780, lng: -6.6430, county: 'Wexford', species: ['Rainbow Trout', 'Brown Trout', 'Carp', 'Roach', 'Tench'], notes: 'Adamstown, Enniscorthy. Three spring-fed lakes, specimen carp & coarse lake.', website: 'https://lochmahon.com/', country: 'IE' },
  { id: 'linear_fisheries_oxford', name: 'Linear Fisheries', lat: 51.7280, lng: -1.4110, county: 'Oxfordshire', species: ['Carp', 'Pike', 'Tench', 'Roach'], notes: 'Witney. The premier day-ticket carp complex in the UK.', website: 'https://www.linear-fisheries.co.uk/', country: 'UK' },
  { id: 'bluebell_lakes_oundle', name: 'Bluebell Lakes', lat: 52.5204, lng: -0.4516, county: 'Northamptonshire', species: ['Carp', 'Pike', 'Bream', 'Tench'], notes: 'Tansor, Oundle. Famous specimen carp waters (Kingfisher Lake).', website: 'http://www.bluebelllakes.co.uk/', country: 'UK' },
  { id: 'avington_trout_fishery', name: 'Avington Trout Fishery', lat: 51.0925, lng: -1.2260, county: 'Hampshire', species: ['Rainbow Trout', 'Brown Trout'], notes: 'Winchester. Famous crystal-clear stillwater stalking trout fishery.', website: 'https://www.avingtontrout.org.uk/', country: 'UK' },
  { id: 'anglers_paradise_devon', name: 'Anglers Paradise', lat: 50.7863, lng: -4.2103, county: 'Devon', species: ['Carp', 'Rainbow Trout', 'Catfish', 'Perch'], notes: 'Halwill. Famous holiday park with 30 fishing lakes.', website: 'https://www.anglers-paradise.co.uk/', country: 'UK' },
  { id: 'redmire_pool_hereford', name: 'Redmire Pool', lat: 51.8545, lng: -2.6325, county: 'Herefordshire', species: ['Carp'], notes: 'The legendary birthplace of modern UK carp fishing.', website: 'https://www.carpsociety.com/', country: 'UK' }
];

// ============================================
// Freshwater Boat Ramps/Slipways Data
// ============================================
const FRESHWATER_RAMPS = [
  { id: 'killaloe_slip', name: 'Killaloe Slipway', lat: 52.80, lng: -8.44, waterway: 'Lough Derg', type: 'Public', notes: 'Main access to Lough Derg south.' },
  { id: 'dromineer_slip', name: 'Dromineer Slipway', lat: 52.93, lng: -8.27, waterway: 'Lough Derg', type: 'Public', notes: 'Good parking. Marina nearby.' },
  { id: 'garrykennedy_slip', name: 'Garrykennedy Slipway', lat: 52.90, lng: -8.22, waterway: 'Lough Derg', type: 'Public', notes: 'Scenic harbour access.' },
  { id: 'portumna_slip', name: 'Portumna Slipway', lat: 53.09, lng: -8.22, waterway: 'Lough Derg', type: 'Public', notes: 'Near Portumna Castle.' },
  { id: 'carrick_shannon', name: 'Carrick-on-Shannon Slipway', lat: 53.95, lng: -8.10, waterway: 'River Shannon', type: 'Public', notes: 'Town centre. Waterways Ireland.' },
  { id: 'athlone_slip', name: 'Athlone Slipway', lat: 53.42, lng: -7.95, waterway: 'River Shannon', type: 'Public', notes: 'Central location.' },
  { id: 'banagher_slip', name: 'Banagher Slipway', lat: 53.19, lng: -7.99, waterway: 'River Shannon', type: 'Public', notes: 'River access. Good facilities.' },
  { id: 'roosky_slip', name: 'Roosky Slipway', lat: 53.83, lng: -7.92, waterway: 'River Shannon', type: 'Public', notes: 'Shannon navigation access.' },
  { id: 'lough_key_slip', name: 'Lough Key Slipway', lat: 53.97, lng: -8.17, waterway: 'Lough Key', type: 'Public', notes: 'Forest park access.' },
  { id: 'enniskillen_slip', name: 'Enniskillen Slipway', lat: 54.35, lng: -7.63, waterway: 'Lower Lough Erne', type: 'Public', notes: 'NI. Waterways Ireland.' },
  { id: 'belturbet_slip', name: 'Belturbet Slipway', lat: 54.10, lng: -7.45, waterway: 'River Erne', type: 'Public', notes: 'Border area access.', country: 'IE' },
  { id: 'graiguenamanagh', name: 'Graiguenamanagh Slipway', lat: 52.54, lng: -6.95, waterway: 'River Barrow', type: 'Public', notes: 'Barrow Navigation.', country: 'IE' },
  { id: 'windermere_slipway', name: 'Windermere Ferry Nab Slipway', lat: 54.3545, lng: -2.9185, waterway: 'Windermere', type: 'Public', notes: 'Main public launch point on Windermere.', country: 'UK' },
  { id: 'loch_lomond_slipway', name: 'Loch Lomond Balloch Castle Slipway', lat: 56.0095, lng: -4.5935, waterway: 'Loch Lomond', type: 'Public', notes: 'Excellent slipway at Balloch Castle Country Park.', country: 'UK' }
];

// ============================================
// Freshwater Piers/Platforms Data
// ============================================
const FRESHWATER_PIERS = [
  { id: 'athlone_platform', name: 'Athlone Fishing Platform', lat: 53.42, lng: -7.94, waterway: 'River Shannon', accessible: true, notes: 'Wheelchair accessible stand.' },
  { id: 'moy_platform', name: 'River Moy Angling Platform', lat: 54.11, lng: -9.17, waterway: 'River Moy', accessible: true, notes: '76m wheelchair accessible. IFI built.' },
  { id: 'lough_ree_pier', name: 'Lough Ree Fishing Stand', lat: 53.52, lng: -7.95, waterway: 'Lough Ree', accessible: true, notes: 'Access for All boat available.' },
  { id: 'portumna_pier', name: 'Portumna Fishing Pier', lat: 53.09, lng: -8.21, waterway: 'Lough Derg', accessible: false, notes: 'Stone pier. Good for pike.' },
  { id: 'ballina_pier', name: 'Ballina Ridge Pool Stand', lat: 54.11, lng: -9.15, waterway: 'River Moy', accessible: false, notes: 'Famous salmon pool.' },
  { id: 'enniskillen_stand', name: 'Enniskillen Fishing Stand', lat: 54.35, lng: -7.64, waterway: 'Lower Lough Erne', accessible: true, notes: 'NI. Good coarse fishing.' },
  { id: 'cootehill_stand', name: 'Cootehill Lake Stand', lat: 54.07, lng: -7.08, waterway: 'Cootehill Lakes', accessible: false, notes: 'Cavan. Pike & bream.' },
  { id: 'virginia_stand', name: 'Virginia Lake Stand', lat: 53.83, lng: -7.08, waterway: 'Virginia Lake', accessible: true, notes: 'Disabled facilities.' },
  { id: 'mullingar_stand', name: 'Lough Ennell Stand', lat: 53.45, lng: -7.40, waterway: 'Lough Ennell', accessible: false, notes: 'Westmeath. Trout fishing.', country: 'IE' },
  { id: 'carrick_stand', name: 'Carrick-on-Shannon Stand', lat: 53.94, lng: -8.09, waterway: 'River Shannon', accessible: true, notes: 'Town centre. Coarse fishing.', country: 'IE' },
  { id: 'derwentwater_platform', name: 'Derwentwater Kettlewell Platform', lat: 54.5825, lng: -3.1415, waterway: 'Derwentwater', accessible: true, notes: 'Scenic accessible fishing platform near Keswick.', country: 'UK' }
];

// ============================================
// Utility Functions
// ============================================
function getTimeAgo(timestamp) {
  if (!timestamp) return 'Unknown';

  const now = Date.now();
  const diff = now - timestamp;

  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);

  if (months > 0) return `${months} month${months > 1 ? 's' : ''} ago`;
  if (weeks > 0) return `${weeks} week${weeks > 1 ? 's' : ''} ago`;
  if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (minutes > 0) return `${minutes} min${minutes > 1 ? 's' : ''} ago`;
  return 'Just now';
}

// ============================================
// Firebase Community Sync Functions
// ============================================
function syncCatchToFirebase(catchData) {
  if (!firebaseDB || !catchData || !catchData.id) return;

  try {
    const catchRef = firebaseDB.ref('catches/' + catchData.id);
    catchRef.set(catchData);
  } catch (e) {
    console.warn('Firebase catch sync failed:', e.message);
  }
}

function loadCatchesFromFirebase() {
  if (!firebaseDB) {
    // Fallback to localStorage if Firebase not available
    state.catches = JSON.parse(localStorage.getItem('fishing_catches') || '[]');
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    try {
      const catchesRef = firebaseDB.ref('catches');
      catchesRef.orderByChild('id').once('value', (snapshot) => {
        const catches = [];
        snapshot.forEach((childSnapshot) => {
          catches.push(childSnapshot.val());
        });
        // Sort by newest first
        state.catches = catches.sort((a, b) => b.id - a.id);
        resolve();
      }, (error) => {
        console.warn('Firebase catches load failed:', error.message);
        state.catches = JSON.parse(localStorage.getItem('fishing_catches') || '[]');
        resolve();
      });
    } catch (e) {
      console.warn('Firebase catches load error:', e.message);
      state.catches = JSON.parse(localStorage.getItem('fishing_catches') || '[]');
      resolve();
    }
  });
}

function syncMessageToFirebase(msg) {
  if (!firebaseDB || !msg || !msg.id) return;
  try {
    firebaseDB.ref('support_messages/' + msg.id).set(msg);
  } catch (e) {
    console.warn('Firebase message sync failed:', e.message);
  }
}

function loadMessagesFromFirebase() {
  if (!firebaseDB) return;
  const messagesRef = firebaseDB.ref('support_messages');
  messagesRef.on('value', (snapshot) => {
    const messages = [];
    snapshot.forEach((childSnapshot) => {
      messages.push(childSnapshot.val());
    });
    state.supportMessages = messages.sort((a, b) => a.timestamp - b.timestamp);
    localStorage.setItem('fishing_support_messages', JSON.stringify(state.supportMessages));

    // Refresh relevant UIs
    if (document.getElementById('page-admin').style.display === 'block') {
      loadAdminMessages();

      // Also refresh active reply thread if open
      if (document.getElementById('admin-reply-modal').classList.contains('active') && state.currentReplyUserId) {
        const thread = state.supportMessages.filter(m => getTicketThreadId(m) === state.currentReplyUserId);
        renderAdminReplyThread(thread);
      }
    }
    if (document.getElementById('support-modal').classList.contains('active')) {
      renderUserSupportThread();
    }
    updateNotificationBadge();
  });
}

function updateCatchInFirebase(catchId, updates) {
  if (!firebaseDB) return;

  try {
    const catchRef = firebaseDB.ref('catches/' + catchId);
    catchRef.update(updates);
  } catch (e) {
    console.warn('Firebase catch update failed:', e.message);
  }
}



// ============================================
// Navigation Logic
// ============================================
window.showPage = (pageId, skipHistory = false) => {
  if (!skipHistory) {
    window.history.pushState({ page: pageId }, '', '#' + pageId);
  }

  // Gating check for Community tab
  if (pageId === 'community') {
    const overlay = document.getElementById('community-gating-overlay');
    const loginPrompt = document.getElementById('community-login-prompt');
    const premiumPrompt = document.getElementById('community-premium-prompt');

    if (overlay && loginPrompt && premiumPrompt) {
      if (!state.user) {
        // User not logged in - show login prompt
        overlay.style.display = 'flex';
        loginPrompt.style.display = 'block';
        premiumPrompt.style.display = 'none';
      } else if (state.user.plan !== 'pro') {
        // User logged in but not pro - show premium prompt
        overlay.style.display = 'flex';
        loginPrompt.style.display = 'none';
        premiumPrompt.style.display = 'block';
      } else {
        // User is pro - hide overlay
        overlay.style.display = 'none';
      }
    }
  }

  // Staff page requires admin or moderator access
  if (pageId === 'admin' && !isStaff()) {
    return showPage('home');
  }

  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.toggle('active', link.id === `nav-${pageId}`);
  });

  document.querySelectorAll('.mobile-menu-link').forEach(link => {
    link.classList.toggle('active', link.id === `m-nav-${pageId}`);
  });

  document.querySelectorAll('.page').forEach(page => {
    page.style.display = 'none';
    page.classList.remove('active');
  });

  const activePage = document.getElementById(`page-${pageId}`);
  activePage.style.display = 'block';

  // Refresh admin sponsor and team tables on tab switch (admin only)
  if (pageId === 'admin' && isStaff()) {
    applyDashboardRoleUI();
    if (isAdmin()) {
      if (window.loadAdminSponsors) window.loadAdminSponsors();
      if (window.loadAdminTeamMembers) window.loadAdminTeamMembers();
    }
  }

  // Guide page specific initialization could go here in the future
  if (pageId === 'guide') {
    // Currently static content, smooth scroll to top on open
    window.scrollTo(0, 0);
  }

  setTimeout(() => activePage.classList.add('active'), 10);

  if (pageId === 'home' && state.map) {
    setTimeout(() => state.map.invalidateSize(), 50);
  }
  if (pageId === 'community') {
    state.visibleCatchesCount = 10;
    state.feedSearchQuery = '';
    const searchInput = document.getElementById('feed-search');
    if (searchInput) searchInput.value = '';
    if (!state.communityMap) {
      if (typeof window.initCommunityMap === 'function') {
        window.initCommunityMap();
      }
    } else {
      setTimeout(() => state.communityMap.invalidateSize(), 50);
      renderCatchFeed();
    }
  }
  if (pageId === 'leaderboard') {
    if (typeof window.renderLeaderboard === 'function') {
      window.renderLeaderboard();
    }
  }
  if (pageId === 'depth') {
    if (!state.depthMap) {
      if (typeof window.initDepthMap === 'function') {
        window.initDepthMap();
      }
    } else {
      setTimeout(() => state.depthMap.invalidateSize(), 50);
    }
  }
  if (pageId === 'directory') {
    loadNationalDirectory();
  }
  if (pageId === 'admin') {
    loadAdminDashboard();
    if (isAdmin()) {
      setTimeout(() => initAdminMap(), 100);
    }
  }
};

// Role & Permission Helpers
function isRootAdminEmail(email) {
  if (!email) return false;
  return CONFIG.ADMIN_EMAILS.map(e => e.toLowerCase()).includes(String(email).toLowerCase());
}

function getUserRole(user = state.user) {
  if (!user) return 'guest';
  if (isRootAdminEmail(user.email)) return 'admin';
  if (user.role === 'admin' || user.isAdmin === true) return 'admin';
  if (user.role === 'moderator' || user.isModerator === true) return 'moderator';
  return 'member';
}

function normalizeUserRoleFields(user) {
  if (!user) return user;
  const role = getUserRole(user);
  user.role = role;
  user.isAdmin = role === 'admin';
  user.isModerator = role === 'moderator';
  return user;
}

// Check if current user (or provided user) is admin
function isAdmin(user = state.user) {
  return getUserRole(user) === 'admin';
}

// Check if current user (or provided user) is moderator
function isModerator(user = state.user) {
  return getUserRole(user) === 'moderator';
}

// Check if current user (or provided user) is staff (admin or moderator)
function isStaff(user = state.user) {
  const role = getUserRole(user);
  return role === 'admin' || role === 'moderator';
}

// Refresh community gating overlay based on current user state
window.refreshCommunityGating = function () {
  const overlay = document.getElementById('community-gating-overlay');
  const loginPrompt = document.getElementById('community-login-prompt');
  const premiumPrompt = document.getElementById('community-premium-prompt');

  if (overlay && loginPrompt && premiumPrompt) {
    if (!state.user) {
      // User not logged in - show login prompt
      overlay.style.display = 'flex';
      loginPrompt.style.display = 'block';
      premiumPrompt.style.display = 'none';
    } else if (state.user.plan !== 'pro') {
      // User logged in but not pro - show premium prompt
      overlay.style.display = 'flex';
      loginPrompt.style.display = 'none';
      premiumPrompt.style.display = 'block';
    } else {
      // User is pro - hide overlay
      overlay.style.display = 'none';
    }
  }
};

function updateClock() {
  const now = new Date();
  const options = {
    weekday: 'short', day: '2-digit', month: 'short',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false
  };
  const timeStr = now.toLocaleString('en-GB', options);
  const el = document.getElementById('current-time');
  if (el) el.innerText = timeStr;
}

// ============================================
// Subscription Verification Logic
// ============================================

/**
 * Subscription verification — DISABLED.
 * All accounts have permanent free Pro access.
 * This function is kept as a stub to avoid call-site errors.
 */
function verifySubscriptionStatus() {
  // All plans are permanently pro — nothing to verify.
  return;
}

function saveAllUsersCache(users = state.allUsers) {
  try {
    const compact = (users || []).map(u => {
      if (!u || typeof u !== 'object') return u;
      const copy = { ...u };
      delete copy.notifications;
      delete copy.messages;
      if (typeof copy.avatar === 'string' && copy.avatar.length > 4096) {
        delete copy.avatar;
      }
      return copy;
    });
    localStorage.setItem('fishing_all_users', JSON.stringify(compact));
  } catch (e) {
    console.warn('Could not cache allUsers in localStorage:', e.message);
  }
}

/**
 * Save user session locally without pushing to Firebase
 */
function saveLocalUserSession() {
  if (!state.user) return;
  normalizeUserRoleFields(state.user);

  try {
    if (state.user.remember || localStorage.getItem('fishing_user')) {
      localStorage.setItem('fishing_user', JSON.stringify(state.user));
    } else {
      sessionStorage.setItem('fishing_user', JSON.stringify(state.user));
    }
  } catch (e) {
    console.warn('Could not save local user session:', e.message);
  }
}

/**
 * Helper to persist user data to appropriate storage
 */
function persistUserData(syncToCloud = true) {
  if (!state.user) return;
  saveLocalUserSession();

  if (syncToCloud) {
    // Sync to Firebase for cross-device visibility
    syncUserToFirebase(state.user);
  }
}

// ============================================
// Firebase User Sync Functions
// ============================================
function syncUserToFirebase(user) {
  if (!firebaseDB || !user || !user.id) return;

  try {
    const userRef = firebaseDB.ref('users/' + user.id);
    const cleanPayload = {};
    Object.keys(user).forEach((key) => {
      if (user[key] !== undefined) {
        cleanPayload[key] = user[key];
      }
    });
    cleanPayload.lastActive = Date.now();
    // Use update() so server/admin-updated fields (e.g. role, badges, active) are preserved
    userRef.update(cleanPayload).catch(err => console.error('Firebase sync failed:', err));
  } catch (e) {
    console.warn('Firebase sync failed:', e.message);
  }
}

function loadUsersFromFirebase(callback) {
  if (!firebaseDB) {
    callback(state.allUsers || []);
    return;
  }

  try {
    const usersRef = firebaseDB.ref('users');
    usersRef.once('value', (snapshot) => {
      const users = [];
      snapshot.forEach((childSnapshot) => {
        const val = childSnapshot.val();
        if (val && typeof val === 'object') {
          if (!val.id) val.id = childSnapshot.key;
          users.push(val);
        }
      });
      callback(users);
    }, (error) => {
      console.warn('Firebase load failed:', error.message);
      callback(state.allUsers || []);
    });
  } catch (e) {
    console.warn('Firebase load error:', e.message);
    callback(state.allUsers || []);
  }
}

// ============================================
// Initialization
// ============================================
document.addEventListener('DOMContentLoaded', () => {
  // Verify if current session is still active (not deactivated by admin)
  verifySessionStatus();

  updateClock();
  setInterval(updateClock, 1000);
  initMap();
  loadStationList();
  // Delay to ensure DOM elements are ready before syncing live data
  setTimeout(() => fetchAllLiveStationData(), 500);
  startAutoUpdate();

  // All accounts are permanently pro — upgrade any free users and clear any expired flags locally first
  if (state.user) {
    if (state.user.plan !== 'pro') {
      state.user.plan = 'pro';
    }
    state.user.subscriptionExpired = false;
    state.user.proExpirationDate = null;
    saveLocalUserSession();
  }

  // Fetch latest user data from Firebase FIRST before syncing back so remote role/status changes aren't overwritten
  if (state.user && firebaseDB) {
    firebaseDB.ref('users/' + state.user.id).once('value', (snapshot) => {
      const fbUser = snapshot.val();
      if (fbUser) {
        state.user = normalizeUserRoleFields({ ...state.user, ...fbUser, id: state.user.id });
        saveLocalUserSession();
        updateAuthUI();
      }
      syncUserToFirebase(state.user);
    });
  } else if (state.user) {
    syncUserToFirebase(state.user);
  }

  // Ensure all users are loaded so community profiles work for everyone
  loadUsersFromFirebase((users) => {
    state.allUsers = users;
    saveAllUsersCache(users);
  });

  // Verify Pro subscription status on app load (runs once daily)
  verifySubscriptionStatus();

  // Check for Stripe redirect results
  checkPaymentStatus();

  loadMessagesFromFirebase();
  trackSiteHit();

  updateAuthUI();
  updateRegionUI();
  initConnectionMonitoring();
  showPage('home');

  // Dismiss loading screen after animation
  const appAlreadyLoaded = sessionStorage.getItem('appLoaded');
  const loader = document.getElementById('loading-screen');

  if (appAlreadyLoaded && loader) {
    loader.style.display = 'none';
    checkLegalConsent();
  } else {
    setTimeout(() => {
      if (loader) loader.classList.add('hidden');
      sessionStorage.setItem('appLoaded', 'true');
      // Check for mandatory legal consent after loading
      checkLegalConsent();
    }, 6500); // 1s delay + 5s fill animation
  }
});

// [BETA BANNER LOGIC REMOVED FOR V1.1.0]

/**
 * Handle Stripe redirect parameters (success/cancel)
 */
function checkPaymentStatus() {
  const urlParams = new URLSearchParams(window.location.search);
  const paymentStatus = urlParams.get('payment');

  if (paymentStatus === 'success') {
    if (state.user) {
      state.user.plan = 'pro';
      const now = Date.now();
      state.user.proStartDate = state.user.proStartDate || now;
      state.user.subscriptionCycleStart = now;
      state.user.lastVerifiedDate = now;
      state.user.subscriptionExpired = false;

      persistUserData();
      updateAuthUI();

      // Clean up URL parameters without reloading
      window.history.replaceState({}, document.title, window.location.pathname);

      alert('Welcome to Irish Fishing Hub Pro! Your payment was successful.');
      showPage('community');
    }
  } else if (paymentStatus === 'cancel') {
    window.history.replaceState({}, document.title, window.location.pathname);
    alert('Payment cancelled. You can upgrade anytime from your profile.');
  }
}

// ============================================
// Main Map Functions
// ============================================
function initMap() {
  state.map = L.map('map', {
    zoomControl: true,
    attributionControl: true,
    zoomSnap: 0,
    zoomDelta: 0.25,
    wheelPxPerZoomLevel: 60
  });

  const regionConfig = CONFIG.regions[state.currentRegion] || CONFIG;
  state.map.setView(regionConfig.center, regionConfig.zoom);

  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: '',
    maxZoom: 19
  }).addTo(state.map);

  // Create layer groups (but don't add to map yet - map starts empty)
  state.shopMarkers = L.layerGroup();
  state.pierMarkers = L.layerGroup();
  state.rampMarkers = L.layerGroup();
  state.harbourMarkers = L.layerGroup();

  // Prepare station markers (but don't add to map yet)
  CONFIG.stations.filter(s => s.country === state.currentRegion).forEach(station => {
    addStationMarker(station);
  });

  // Prepare pier markers
  // Prepare pier markers
  PIERS.filter(p => p.country === state.currentRegion).forEach(pier => {
    addPierMarker(pier);
  });

  // Prepare boat ramp markers
  BOAT_RAMPS.filter(r => r.country === state.currentRegion).forEach(ramp => {
    addRampMarker(ramp);
  });

  // Prepare harbour markers
  HARBOURS.filter(h => h.country === state.currentRegion).forEach(harbour => {
    addHarbourMarker(harbour);
  });

  // Prepare tackle shops from static array and Firebase (but don't add to map yet)
  loadShopsToMainMap();

  // Prepare freshwater fishing markers (but don't add to map yet)
  renderFreshwaterSpots();
  renderFreshwaterParks();
  renderFreshwaterRamps();
  renderFreshwaterPiers();

  // Log that map is ready but empty
  console.log(`Map loaded for region: ${state.currentRegion}. Apply filters to show locations.`);
}

window.setRegion = (region) => {
  if (state.currentRegion === region) return;

  state.currentRegion = region;
  localStorage.setItem('fishing_region', region);

  const regionConfig = CONFIG.regions[region];
  if (state.map && regionConfig) {
    state.map.flyTo(regionConfig.center, regionConfig.zoom);
  }

  // Clear and reload all markers for the new region
  if (state.map) {
    // Clear groups
    state.shopMarkers.clearLayers();
    state.pierMarkers.clearLayers();
    state.rampMarkers.clearLayers();
    state.harbourMarkers.clearLayers();

    // CRITICAL: Clear and remove old station markers
    Object.values(state.markers).forEach(m => state.map.removeLayer(m));
    state.markers = {};

    // Re-initialize markers
    CONFIG.stations.filter(s => s.country === state.currentRegion).forEach(station => addStationMarker(station));
    PIERS.filter(p => p.country === state.currentRegion).forEach(p => addPierMarker(p));
    BOAT_RAMPS.filter(r => r.country === state.currentRegion).forEach(r => addRampMarker(r));
    HARBOURS.filter(h => h.country === state.currentRegion).forEach(h => addHarbourMarker(h));

    loadShopsToMainMap();
    renderFreshwaterSpots();
    renderFreshwaterParks();
    renderFreshwaterRamps();
    renderFreshwaterPiers();

    // Refresh the station list sidebar
    loadStationList();

    // Ensure dashboard shows the first station of the new region
    const firstStation = CONFIG.stations.find(s => s.country === state.currentRegion);
    if (firstStation) {
      selectStation(firstStation);
    }

    // Re-apply the correct mode's markers — DO NOT mix sea + freshwater on region switch
    updateMapForFishingMode();
  }

  updateRegionUI();

  // Close any open menus
  if (window.innerWidth < 768) {
    closeMobileMenu();
  }
};

function updateRegionUI() {
  const btnIE = document.getElementById('region-btn-ie');
  const btnUK = document.getElementById('region-btn-uk');

  if (btnIE) btnIE.classList.toggle('active', state.currentRegion === 'IE');
  if (btnUK) btnUK.classList.toggle('active', state.currentRegion === 'UK');

  // Also update header title or subtitle if needed
  const subTitle = document.querySelector('.header-subtitle');
  if (subTitle) {
    subTitle.textContent = state.currentRegion === 'IE' ? 'Irish Tide & Fishing Data' : 'UK Tide & Fishing Data';
  }
}

// Load all shops (static + Firebase) to main map
async function loadShopsToMainMap() {
  if (!state.shopMarkers) return;
  state.shopMarkers.clearLayers();

  // Add static TACKLE_SHOPS
  TACKLE_SHOPS.filter(s => s.country === state.currentRegion).forEach(shop => {
    const icon = L.divIcon({
      className: 'shop-marker-wrapper',
      html: '<div class="shop-marker" style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:1.3rem;">🏪</div>',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
    const marker = L.marker([shop.lat, shop.lng || shop.lon], { icon })
      .bindPopup(`
        <div class="popup-content">
          <strong>${shop.name}</strong>
          <span class="popup-type">Tackle Shop</span>
          ${shop.address ? `<p style="font-size:0.8rem;margin:4px 0">${shop.address}</p>` : ''}
          ${shop.phone ? `<a href="tel:${shop.phone}" style="font-size:0.8rem">📞 ${shop.phone}</a>` : ''}
          <button class="popup-directions-btn" onclick="getDirections(${shop.lat}, ${shop.lng || shop.lon})">📍 Get Directions</button>
        </div>
      `);
    state.shopMarkers.addLayer(marker);
  });

  // Load admin-added locations from Firebase
  try {
    const snapshot = await firebase.database().ref('locations').once('value');
    const data = snapshot.val();
    if (data) {
      // Parse Sea locations into adminLocations
      if (data.sea) {
        adminLocations.sea.piers = Object.values(data.sea.piers || {});
        adminLocations.sea.ramps = Object.values(data.sea.ramps || {});
        adminLocations.sea.harbours = Object.values(data.sea.harbours || {});
        adminLocations.sea.shops = Object.values(data.sea.shops || {});
      }

      // Parse Freshwater locations into adminLocations
      if (data.freshwater) {
        adminLocations.freshwater.spots = Object.values(data.freshwater.spots || {});
        adminLocations.freshwater.parks = Object.values(data.freshwater.parks || {});
        adminLocations.freshwater.ramps = Object.values(data.freshwater.ramps || {});
        adminLocations.freshwater.piers = Object.values(data.freshwater.piers || {});
        adminLocations.freshwater.shops = Object.values(data.freshwater.shops || {});
      }

      // Repopulate all main map layers with combined custom locations
      repopulateMapLayers();
    }
  } catch (err) {
    console.warn('Failed to load admin locations from Firebase:', err);
  }
}

// Dynamically repopulates all map layers with merged static + custom data
function repopulateMapLayers() {
  if (!state.map) return;

  // 1. Sea Piers
  if (state.pierMarkers) {
    state.pierMarkers.clearLayers();
    const customPiers = (adminLocations.sea && adminLocations.sea.piers) || [];
    const allPiers = [...PIERS, ...customPiers];
    allPiers.filter(p => (p.country || 'IE') === state.currentRegion).forEach(pier => {
      addPierMarker(pier);
    });
  }

  // 2. Sea Ramps
  if (state.rampMarkers) {
    state.rampMarkers.clearLayers();
    const customRamps = (adminLocations.sea && adminLocations.sea.ramps) || [];
    const allRamps = [...BOAT_RAMPS, ...customRamps];
    allRamps.filter(r => (r.country || 'IE') === state.currentRegion).forEach(ramp => {
      addRampMarker(ramp);
    });
  }

  // 3. Sea Harbours
  if (state.harbourMarkers) {
    state.harbourMarkers.clearLayers();
    const customHarbours = (adminLocations.sea && adminLocations.sea.harbours) || [];
    const allHarbours = [...HARBOURS, ...customHarbours];
    allHarbours.filter(h => (h.country || 'IE') === state.currentRegion).forEach(harbour => {
      addHarbourMarker(harbour);
    });
  }

  // 4. Tackle Shops (Freshwater + Sea Shops from Firebase)
  if (state.shopMarkers) {
    // Clear and add static shops first
    state.shopMarkers.clearLayers();
    TACKLE_SHOPS.filter(s => (s.country || 'IE') === state.currentRegion).forEach(shop => {
      const icon = L.divIcon({
        className: 'shop-marker-wrapper',
        html: '<div class="shop-marker" style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:1.3rem;">🏪</div>',
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });
      const marker = L.marker([shop.lat, shop.lng || shop.lon], { icon })
        .bindPopup(`
          <div class="popup-content">
            <strong>${shop.name}</strong>
            <span class="popup-type">Tackle Shop</span>
            ${shop.address ? `<p style="font-size:0.8rem;margin:4px 0">${shop.address}</p>` : ''}
            ${shop.phone ? `<a href="tel:${shop.phone}" style="font-size:0.8rem">📞 ${shop.phone}</a>` : ''}
            <button class="popup-directions-btn" onclick="getDirections(${shop.lat}, ${shop.lng || shop.lon})">📍 Get Directions</button>
          </div>
        `);
      state.shopMarkers.addLayer(marker);
    });

    // Add custom shops
    const customShops = [
      ...((adminLocations.sea && adminLocations.sea.shops) || []),
      ...((adminLocations.freshwater && adminLocations.freshwater.shops) || [])
    ];
    customShops.filter(s => (s.country || 'IE') === state.currentRegion).forEach(shop => {
      if (shop.id) addFirebaseShopMarker(shop);
    });
  }

  // 5. Freshwater Layers
  renderFreshwaterSpots();
  renderFreshwaterParks();
  renderFreshwaterRamps();
  renderFreshwaterPiers();

  // 6. Refresh Visible Layers based on current filter check boxes
  if (typeof state.activeFilters !== 'undefined') {
    applyFilters(false);
  }

  // Only show freshwater layers if we're actually in freshwater mode
  const fwSidebar = document.getElementById('freshwater-filter-sidebar');
  if (fwSidebar && state.fishingMode === 'freshwater') {
    applyFreshwaterFilters(false);
  }
}

function addFirebaseShopMarker(shop) {
  const icon = L.divIcon({
    className: 'shop-marker-wrapper',
    html: '<div class="shop-marker" style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:1.3rem;">🏪</div>',
    iconSize: [28, 28],
    iconAnchor: [14, 14]
  });
  const marker = L.marker([shop.lat, shop.lon], { icon })
    .bindPopup(`
      <div class="popup-content">
        <strong>${shop.name}</strong>
        <span class="popup-type">Tackle Shop</span>
        ${shop.description ? `<p style="font-size:0.8rem;margin:4px 0">${shop.description}</p>` : ''}
        <button class="popup-directions-btn" onclick="getDirections(${shop.lat}, ${shop.lon})">📍 Get Directions</button>
      </div>
    `);
  state.shopMarkers.addLayer(marker);
}

function addPierMarker(pier) {
  const icon = L.divIcon({
    className: 'pier-marker-wrapper',
    html: `<div class="pier-marker" title="${pier.name}" style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:1.3rem;">🎣</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14]
  });
  const marker = L.marker([pier.lat, pier.lon], { icon })
    .bindPopup(`
      <div class="popup-content">
        <strong>${pier.name}</strong>
        <span class="popup-type">Fishing Pier</span>
        <button class="popup-directions-btn" onclick="getDirections(${pier.lat}, ${pier.lon})">📍 Get Directions</button>
      </div>
    `);
  state.pierMarkers.addLayer(marker);
}

function addRampMarker(ramp) {
  const icon = L.divIcon({
    className: 'ramp-marker-wrapper',
    html: `<div class="ramp-marker" title="${ramp.name}" style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:1.3rem;">🚤</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14]
  });
  const marker = L.marker([ramp.lat, ramp.lon], { icon })
    .bindPopup(`
      <div class="popup-content">
        <strong>${ramp.name}</strong>
        <span class="popup-type">Boat Ramp / Slipway</span>
        <button class="popup-directions-btn" onclick="getDirections(${ramp.lat}, ${ramp.lon})">📍 Get Directions</button>
      </div>
    `);
  state.rampMarkers.addLayer(marker);
}

function addHarbourMarker(harbour) {
  const icon = L.divIcon({
    className: 'harbour-marker-wrapper',
    html: `<div class="harbour-marker" title="${harbour.name}" style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:1.3rem;">🛥️</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14]
  });
  const marker = L.marker([harbour.lat, harbour.lon], { icon })
    .bindPopup(`
      <div class="popup-content">
        <strong>${harbour.name}</strong>
        <span class="popup-type">Harbour</span>
        <button class="popup-directions-btn" onclick="getDirections(${harbour.lat}, ${harbour.lon})">📍 Get Directions</button>
      </div>
    `);
  state.harbourMarkers.addLayer(marker);
}

// Open Google Maps with directions to coordinates
window.getDirections = (lat, lon) => {
  const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
  window.open(url, '_blank');
};

// Helper to update the filter button state
window.updateFilterButton = (mode) => {
  const btn = document.getElementById('filter-toggle-btn');
  if (!btn) return;

  if (mode === 'confirm') {
    btn.classList.add('confirm-mode');
    btn.innerHTML = '<span class="filter-toggle-icon">✅</span><span class="filter-toggle-text">Confirm</span>';
  } else if (mode === 'sea') {
    btn.classList.remove('confirm-mode');
    btn.innerHTML = '<span class="filter-toggle-icon">🗺️</span><span class="filter-toggle-text">Map Layers</span>';
  } else if (mode === 'freshwater') {
    btn.classList.remove('confirm-mode');
    btn.innerHTML = '<span class="filter-toggle-icon">🏞️</span><span class="filter-toggle-text">Filters</span>';
  }
};

window.toggleFilterPanel = () => {
  const sidebar = document.getElementById('filter-sidebar');
  const overlay = document.getElementById('filter-overlay');

  if (sidebar && overlay) {
    const isOpen = sidebar.classList.contains('open');
    if (isOpen) {
      // If open, button acts as Apply
      applyFilters();
    } else {
      // If closed, open and change button to Confirm
      sidebar.classList.add('open');
      overlay.classList.add('active');
      updateFilterButton('confirm');
    }
  }
};

window.closeFilterPanel = () => {
  const sidebar = document.getElementById('filter-sidebar');
  const overlay = document.getElementById('filter-overlay');

  if (sidebar) sidebar.classList.remove('open');
  if (overlay) overlay.classList.remove('active');
  updateFilterButton('sea');
};

window.applyFilters = (closePanel = true) => {
  if (closePanel) {
    closeFilterPanel();
  }
  // Read checkbox states
  const filters = {
    stations: document.getElementById('filter-stations')?.checked ?? true,
    shops: document.getElementById('filter-shops')?.checked ?? true,
    piers: document.getElementById('filter-piers')?.checked ?? true,
    ramps: document.getElementById('filter-ramps')?.checked ?? true,
    harbours: document.getElementById('filter-harbours')?.checked ?? true
  };

  // Apply stations filter
  Object.values(state.markers).forEach(marker => {
    if (filters.stations) {
      marker.addTo(state.map);
    } else {
      state.map.removeLayer(marker);
    }
  });

  // Apply shops filter
  if (filters.shops) {
    state.shopMarkers.addTo(state.map);
  } else {
    state.map.removeLayer(state.shopMarkers);
  }

  // Apply piers filter
  if (filters.piers) {
    state.pierMarkers.addTo(state.map);
  } else {
    state.map.removeLayer(state.pierMarkers);
  }

  // Apply ramps filter
  if (filters.ramps) {
    state.rampMarkers.addTo(state.map);
  } else {
    state.map.removeLayer(state.rampMarkers);
  }

  // Apply harbours filter
  if (filters.harbours) {
    state.harbourMarkers.addTo(state.map);
  } else {
    state.map.removeLayer(state.harbourMarkers);
  }

  // Update state
  state.activeFilters = filters;

  // Close the panel if requested
  if (closePanel) closeFilterPanel();
};

// Toggle Station List (Collapsible)
window.toggleStationList = () => {
  const list = document.getElementById('station-list');
  const icon = document.getElementById('station-collapse-icon');

  if (list && icon) {
    if (list.classList.contains('collapsed')) {
      list.classList.remove('collapsed');
      icon.textContent = '▲';
    } else {
      list.classList.add('collapsed');
      icon.textContent = '▼';
    }
  }
};

// Toggle Region Areas (East Coast, North West, etc.)
window.toggleRegion = (headerElement) => {
  const regionContent = headerElement.nextElementSibling;

  if (regionContent && regionContent.classList.contains('region-content')) {
    // Toggle collapsed class
    regionContent.classList.toggle('collapsed');

    // Toggle expanded class on header for chevron rotation
    headerElement.classList.toggle('expanded');
  }
};

// Toggle map filter layers
window.toggleMapFilter = (layerName) => {
  const btn = document.querySelector(`.filter-btn[data-layer="${layerName}"]`);
  state.activeFilters[layerName] = !state.activeFilters[layerName];

  if (btn) {
    btn.classList.toggle('active', state.activeFilters[layerName]);
  }

  switch (layerName) {
    case 'stations':
      Object.values(state.markers).forEach(marker => {
        if (state.activeFilters.stations) {
          marker.addTo(state.map);
        } else {
          state.map.removeLayer(marker);
        }
      });
      break;
    case 'shops':
      if (state.activeFilters.shops) {
        state.shopMarkers.addTo(state.map);
      } else {
        state.map.removeLayer(state.shopMarkers);
      }
      break;
    case 'piers':
      if (state.activeFilters.piers) {
        state.pierMarkers.addTo(state.map);
      } else {
        state.map.removeLayer(state.pierMarkers);
      }
      break;
    case 'ramps':
      if (state.activeFilters.ramps) {
        state.rampMarkers.addTo(state.map);
      } else {
        state.map.removeLayer(state.rampMarkers);
      }
      break;
    case 'harbours':
      if (state.activeFilters.harbours) {
        state.harbourMarkers.addTo(state.map);
      } else {
        state.map.removeLayer(state.harbourMarkers);
      }
      break;
  }
};


function addStationMarker(station) {
  const isActiveNow = checkIfStationActiveNow(station);
  const icon = L.divIcon({
    className: 'tide-marker-wrapper',
    html: `<div class="tide-marker ${station.status === 'offline' ? 'offline' : ''} ${isActiveNow ? 'solunar-hotspot-active' : ''}" data-station="${station.id}" style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:1.3rem;">🌊</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14]
  });

  const marker = L.marker([station.lat, station.lon], { icon })
    .on('click', () => selectStation(station));

  state.markers[station.id] = marker;
}

function selectStation(station) {
  state.selectedStation = station;

  document.querySelectorAll('.tide-marker').forEach(el => el.classList.remove('active'));
  const activeMarker = document.querySelector(`.tide-marker[data-station="${station.id}"]`);
  if (activeMarker) activeMarker.classList.add('active');

  document.querySelectorAll('.station-item').forEach(el => {
    el.classList.toggle('active', el.dataset.station === station.id);
  });

  state.map.flyTo([station.lat, station.lon], 10, { duration: 0.5 });
  updateStationStatusUI(station.id, station.status || 'online');
  showTideCards();
  updateLocationInfo(station);

  if (station.status !== 'offline') {
    fetchTideData(station);
  } else {
    displayCalculatedTides(station);
  }

  fetchWeatherData(station);
  fetchSwellData(station);
  fetchNearbyShops(station);
  renderSolunarCard();
}

// Fetch and display nearby fishing shops based on station region
function fetchNearbyShops(station) {
  const shopsCard = document.getElementById('shops-card');
  const shopList = document.getElementById('shop-list');

  if (!shopsCard || !shopList) return;

  // Always show the card so the user knows we checked
  shopsCard.style.display = 'block';
  shopList.innerHTML = '<div class="loading"><div class="loading-spinner"></div><span>Searching for shops...</span></div>';

  // Find shops in the same region as the station
  const stationRegion = station.region || 'East Coast';
  // Use a slightly larger radius (60km) to catch more rural shops
  const nearbyShops = TACKLE_SHOPS.filter(shop => {
    // Match by region or find closest shops by distance
    const dist = getDistanceKm(station.lat, station.lon, shop.lat, shop.lng || shop.lon);
    return (shop.county && stationRegion.toLowerCase().includes(shop.county.toLowerCase().split(' ')[0])) || dist < 60;
  });

  // Sort by distance
  nearbyShops.sort((a, b) => {
    const distA = getDistanceKm(station.lat, station.lon, a.lat, a.lng || a.lon);
    const distB = getDistanceKm(station.lat, station.lon, b.lat, b.lng || b.lon);
    return distA - distB;
  });

  if (nearbyShops.length === 0) {
    shopList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🏪</div>
        <p>No tackle shops found within 60km.</p>
        <button class="btn btn-sm btn-outline" onclick="loadPage('directory')">View National Directory</button>
      </div>
    `;
    return;
  }

  shopList.innerHTML = nearbyShops.slice(0, 5).map(shop => {
    const dist = getDistanceKm(station.lat, station.lon, shop.lat, shop.lng || shop.lon).toFixed(1);
    const lat = shop.lat;
    const lon = shop.lng || shop.lon;
    const name = shop.name.replace(/'/g, "\\'");
    const addr = (shop.address || '').replace(/'/g, "\\'");
    const phone = (shop.phone || '').replace(/'/g, "\\'");

    return `
    <div class="shop-item" onclick="openShopDetails(${lat}, ${lon}, '${name}', '${addr}', '', '${phone}', '')">
      <div class="shop-name">${shop.name}</div>
      <div class="shop-meta">
        <span>📍 ${dist}km away</span>
        <span>${shop.phone ? '📞 ' + shop.phone : ''}</span>
      </div>
    </div>
  `}).join('');
}


// Calculate distance between two coordinates in kilometers
function getDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function findNearestLiveStation(inputStation) {
  if (inputStation.live) return inputStation;

  let nearest = null;
  let minDistance = Infinity;

  CONFIG.stations.filter(s => s.live).forEach(s => {
    const dist = getDistanceKm(inputStation.lat, inputStation.lon, s.lat, s.lon);
    if (dist < minDistance) {
      minDistance = dist;
      nearest = s;
    }
  });

  return nearest;
}


function showTideCards() {
  const cards = ['tide-card', 'weather-card', 'swell-card', 'solunar-card', 'shops-card', 'tide-times-card', 'chart-card'];
  cards.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'block';
  });
}

function loadStationList() {
  const container = document.getElementById('station-list');
  const stationsByRegion = {};
  const now = new Date();

  CONFIG.stations.filter(s => s.country === state.currentRegion).forEach(station => {
    const region = station.region || 'Other';
    if (!stationsByRegion[region]) stationsByRegion[region] = [];
    stationsByRegion[region].push(station);
  });

  const regions = Object.keys(stationsByRegion).sort();

  container.innerHTML = regions.map(region => {
    const stations = stationsByRegion[region].sort((a, b) => a.name.localeCompare(b.name));
    return `
      <div class="region-group collapsed">
        <div class="region-header" onclick="toggleRegion(this)">
          <span class="region-title">${region}</span>
          <span class="region-chevron">▼</span>
        </div>
        <div class="region-content">
          ${stations.map(station => {
      const { level, direction } = calculateTideLevel(now, station);
      const arrow = direction === 'rising' ? '↑' : direction === 'falling' ? '↓' : '';
      // LIVE badge will be added dynamically when API data is received
      return `
              <div class="station-item" data-station="${station.id}" data-station-index="${CONFIG.stations.indexOf(station)}">
                <div class="station-indicator ${station.status === 'offline' ? 'offline' : ''}"></div>
                <span class="station-name">${station.name}<span id="live-badge-${station.id}"></span></span>
                <span class="station-level" id="level-${station.id}">${level.toFixed(1)}m ${arrow}</span>
              </div>
            `;
    }).join('')}
        </div>
      </div >
      `;
  }).join('');

  container.addEventListener('click', (e) => {
    const stationItem = e.target.closest('.station-item');
    if (stationItem) {
      const idx = parseInt(stationItem.dataset.stationIndex, 10);
      if (!isNaN(idx) && CONFIG.stations[idx]) selectStation(CONFIG.stations[idx]);
    }
  });

  setInterval(updateAllStationLevels, 60000);
  renderLiveHotspotsPanel();
}

window.toggleRegion = (header) => {
  header.parentElement.classList.toggle('collapsed');
};

window.filterStations = (query) => {
  const cleanQuery = query.toLowerCase().trim();
  const regionGroups = document.querySelectorAll('#station-list .region-group');

  regionGroups.forEach(group => {
    const stationItems = group.querySelectorAll('.station-item');
    let visibleCount = 0;

    stationItems.forEach(item => {
      const name = item.querySelector('.station-name').innerText.toLowerCase();
      if (name.includes(cleanQuery)) {
        item.style.display = 'flex';
        visibleCount++;
      } else {
        item.style.display = 'none';
      }
    });

    if (cleanQuery === '') {
      group.classList.add('collapsed');
      group.style.display = 'block';
    } else if (visibleCount > 0) {
      group.classList.remove('collapsed');
      group.style.display = 'block';
    } else {
      group.style.display = 'none';
    }
  });
};

function updateAllStationLevels() {
  const now = new Date();
  // Update non-live stations with calculated values
  CONFIG.stations.forEach(station => {
    const levelEl = document.getElementById(`level-${station.id}`);
    if (levelEl && !state.tideData[station.id]) {
      const { level, direction } = calculateTideLevel(now, station);
      const arrow = direction === 'rising' ? '↑' : direction === 'falling' ? '↓' : '';
      levelEl.textContent = `${level.toFixed(1)}m ${arrow}`;
    }
  });
}

// Fetch real tide data for all live stations and sync sidebar
async function fetchAllLiveStationData() {
  console.log('🔄 fetchAllLiveStationData() called');
  try {
    const now = new Date();
    const past24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const url = `${CONFIG.apiBase}.json?station_id,time,Water_Level_LAT&time>=${past24h.toISOString()}&orderBy("time")`;

    const response = await fetch(url);
    if (!response.ok) throw new Error('API request failed');
    const data = await response.json();

    // Group data by station
    const stationDataMap = {};
    data.table.rows.forEach(row => {
      const stationId = row[0];
      if (!stationDataMap[stationId]) stationDataMap[stationId] = [];
      stationDataMap[stationId].push(row);
    });

    console.log('API returned station IDs:', Object.keys(stationDataMap));
    console.log('Config station IDs:', CONFIG.stations.map(s => s.id));

    // Update sidebar for live stations
    let updatedCount = 0;
    CONFIG.stations.forEach(station => {
      const sidebarLevel = document.getElementById(`level-${station.id}`);
      if (!sidebarLevel) {
        console.warn(`Element not found for station: ${station.id}`);
        return;
      }

      const stationData = stationDataMap[station.id];
      if (stationData && stationData.length > 0) {
        const latest = stationData[stationData.length - 1];
        const level = latest[2];

        // Skip if level is null or undefined
        if (level == null) {
          console.warn(`Null water level for station: ${station.id}`);
          return;
        }

        let dir = 'stable';
        if (stationData.length >= 2) {
          const prev = stationData[stationData.length - 2][2];
          if (prev != null) {
            dir = level > prev ? 'rising' : level < prev ? 'falling' : 'stable';
          }
        }
        const icon = dir === 'rising' ? '↑' : dir === 'falling' ? '↓' : '';
        sidebarLevel.innerHTML = `${level.toFixed(1)}m ${icon}`;
        state.tideData[station.id] = stationData;

        // Add LIVE badge since we have real API data
        const liveBadge = document.getElementById(`live-badge-${station.id}`);
        if (liveBadge && !liveBadge.innerHTML) {
          liveBadge.innerHTML = '<span class="live-badge">LIVE</span>';
        }

        updatedCount++;
      } else {
        console.warn(`No API data for station: ${station.id}`);
      }
    });

    console.log(`All live station data synced to sidebar (${updatedCount} stations updated)`);
  } catch (err) {
    console.error('Failed to fetch all station data:', err);
  }
}

function updateLocationInfo(station) {
  const container = document.getElementById('location-info');
  let maintHtml = '';

  if (station.status === 'offline') {
    const m = station.maintenance || { reason: 'Offline', duration: 'Unknown', restoration: 'TBD' };
    maintHtml = `
      <div class="maintenance-info fade-in">
        <div class="maintenance-icon">⚠️</div>
        <div class="maintenance-text">
          <div class="maintenance-title"><span class="maintenance-dot"></span>OFFLINE</div>
          <div class="maintenance-detail"><strong>Reason:</strong> ${m.reason}</div>
          <div class="maintenance-detail"><strong>Restoration:</strong> ${m.restoration}</div>
        </div>
      </div >
      `;
  }

  container.innerHTML = `
    <h2 class="location-name">${station.name}</h2>
    <div class="location-coords">${station.lat.toFixed(4)}°N, ${Math.abs(station.lon).toFixed(4)}°W</div>
    ${maintHtml}
    `;
}

// ============================================
// Tide Data logic
// ============================================
async function fetchTideData(station) {
  const container = document.getElementById('tide-current');
  container.innerHTML = `<div class="loading"><div class="loading-spinner"></div><span>Loading...</span></div>`;

  // If station doesn't have live data, use calculated estimates directly
  if (station.live === false) {
    console.log(`${station.name}: No live API data available, using estimates.`);
    displayCalculatedTides(station);
    return;
  }

  try {
    const now = new Date();
    const past24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const url = `${CONFIG.apiBase}.json?station_id,time,Water_Level_LAT&station_id="${station.id}"&time>=${past24h.toISOString()}&orderBy("time")`;

    const response = await fetch(url);
    if (!response.ok) throw new Error('API request failed');
    const data = await response.json();

    // Use exact station ID matching
    const stationData = data.table.rows.filter(row => row[0] === station.id);

    if (stationData.length > 0) {
      state.tideData[station.id] = stationData;
      displayTideData(station, stationData);
      updateChart(stationData);
      updateFishingConditions(station);
    } else {
      console.warn(`No tide data found for ${station.id}, using estimate.`);
      displayCalculatedTides(station);
    }
  } catch (err) {
    console.error(`Failed to fetch tide data for ${station.id}: `, err);
    displayCalculatedTides(station);
  }
}

function displayTideData(station, data) {
  const container = document.getElementById('tide-current');
  const latest = data[data.length - 1];
  const level = latest[2];
  const time = new Date(latest[1]);

  let dir = 'stable';
  if (data.length >= 2) {
    const prev = data[data.length - 2][2];
    dir = level > prev ? 'rising' : level < prev ? 'falling' : 'stable';
  }

  const icon = dir === 'rising' ? '↑' : dir === 'falling' ? '↓' : '→';
  container.innerHTML = `
    <div class="tide-level">${level.toFixed(2)}<span class="tide-unit">m</span></div>
    <div class="tide-status ${dir}">${icon} ${dir.toUpperCase()}</div>
    <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 8px;">
      Updated: ${time.toLocaleTimeString('en-IE', { hour: '2-digit', minute: '2-digit' })}
    </div>
    `;

  displayTideTimes(data);

  // Sync sidebar list with live data if it exists
  const sidebarLevel = document.getElementById(`level-${station.id}`);
  if (sidebarLevel) {
    sidebarLevel.innerHTML = `${level.toFixed(1)}m ${icon}`;
    sidebarLevel.classList.add('live-data-active'); // Optional: add class to show it's live
  }
}

function findTideExtremes(data) {
  const extremes = [];
  for (let i = 1; i < data.length - 1; i++) {
    const p = data[i - 1][2], c = data[i][2], n = data[i + 1][2];
    if (p === null || c === null || n === null) continue;
    if (c > p && c > n) extremes.push({ type: 'high', time: data[i][1], level: c });
    else if (c < p && c < n) extremes.push({ type: 'low', time: data[i][1], level: c });
  }
  return extremes;
}

// Inline Forecast Navigation
window.navigateForecast = (delta) => {
  const newOffset = state.forecastOffset + delta;

  // Limit: -7 days (past) to +7 days (future)
  if (newOffset < -7 || newOffset > 7) return;

  state.forecastOffset = newOffset;

  // Re-render components that depend on the day
  updateForecastHeaders();

  // Re-fetch or re-render
  // If we have daily weather data, update display
  const weatherData = state.currentWeatherDaily;
  if (weatherData) {
    // Determine index for daily data.
    const idx = newOffset;

    if (idx >= 0 && idx < weatherData.time.length) {
      // We need to render the forecast view directly as displayWeatherData is for current weather
      renderForecastView();
    } else {
      const wContainer = document.getElementById('weather-display');
      if (wContainer) wContainer.innerHTML = '<div class="empty-state"><p>No forecast data available for this day.</p></div>';
    }
  }

  // Re-render tides
  displayTideTimes([]);

  // Re-render Solunar
  renderSolunarCard();
};

function updateForecastHeaders() {
  const date = new Date();
  date.setDate(date.getDate() + state.forecastOffset);

  const options = { weekday: 'short', day: 'numeric', month: 'short' };
  const dateStr = state.forecastOffset === 0 ? "Today" : date.toLocaleDateString('en-IE', options);

  const weatherTitle = document.getElementById('weather-card-title');
  const tideTitle = document.getElementById('tide-card-title');
  const solunarTitle = document.getElementById('solunar-card-title');

  if (weatherTitle) weatherTitle.innerText = state.forecastOffset === 0 ? "🌦️ Local Weather" : `🌦️ Weather(${dateStr})`;
  if (tideTitle) tideTitle.innerText = state.forecastOffset === 0 ? "⏰ Today's Tides" : `⏰ Tides(${dateStr})`;
  if (solunarTitle) solunarTitle.innerText = state.forecastOffset === 0 ? "🌙 Solunar Activity" : `🌙 Solunar(${dateStr})`;
}

function renderForecastView() {
  if (!state.selectedStation || !state.currentWeatherDaily) return;

  // Update Weather Card
  const d = state.currentWeatherDaily;
  // Limit offset to 0-6 for now as API default is 7 days forward
  const idx = state.forecastOffset;

  if (idx >= 0 && idx < d.time.length) {
    const container = document.getElementById('weather-display');
    const w = mapWeatherCode(d.weather_code[idx]);

    container.innerHTML = `
      <div class="weather-main fade-in" style="display: flex; flex-direction: column; width: 100%;">
        <div class="weather-temp-section" style="display: flex; align-items: center; width: 100%;">
          <div class="weather-icon">${w.icon}</div>
          <div style="flex: 1;">
            <div class="weather-temp">${Math.round(d.temperature_2m_max[idx])}°C</div>
            <div class="weather-condition">${w.description}</div>
            <div class="weather-label">Low: ${Math.round(d.temperature_2m_min[idx])}°C</div>
          </div>
        </div>
        <button class="btn btn-xs btn-outline" style="margin-top: 12px; width: 100%; border-radius: 8px; font-size: 0.75rem; padding: 6px 10px;" onclick="openForecastModal()">
          📅 View 7-Day Forecast
        </button>
      </div>
      `;
  } else {
    document.getElementById('weather-display').innerHTML = '<div class="empty-state"><p>No forecast data available for this day.</p></div>';
  }
}

// Override displayTideTimes to handle offset
function displayTideTimes(data) {
  const container = document.getElementById('tide-times');

  // We need to generate tides for the specific offset day
  // generateSevenDayTides returns an array of days.
  // We can reuse that or calculate on fly.

  if (!state.selectedStation) {
    container.innerHTML = '<div class="empty-state"><p>Select a station</p></div>';
    return;
  }

  const station = state.selectedStation;
  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  dayStart.setDate(dayStart.getDate() + state.forecastOffset);

  // Calculate tides for this specific day using improved logic
  const dayExtremes = [];
  const step = 15 * 60 * 1000;
  const tStart = dayStart.getTime();
  const tEnd = tStart + 24 * 60 * 60 * 1000;

  let prevLvl = calculateTideLevel(new Date(tStart - step), station).level;
  let currLvl = calculateTideLevel(new Date(tStart), station).level;

  for (let t = tStart + step; t <= tEnd; t += step) {
    const nextLvl = calculateTideLevel(new Date(t), station).level;
    if (currLvl > prevLvl && currLvl > nextLvl) dayExtremes.push({ type: 'High', time: t, level: currLvl });
    else if (currLvl < prevLvl && currLvl < nextLvl) dayExtremes.push({ type: 'Low', time: t, level: currLvl });
    prevLvl = currLvl;
    currLvl = nextLvl;
  }

  container.innerHTML = dayExtremes.map(e => `
    <div class="tide-time-item ${e.type.toLowerCase()}">
      <div class="tide-time-label">${e.type.toUpperCase()} TIDE</div>
      <div class="tide-time-value">${new Date(e.time).toLocaleTimeString('en-IE', { hour: '2-digit', minute: '2-digit' })}</div>
      <div class="tide-time-height">${e.level.toFixed(2)}m</div>
    </div >
      `).join('');

  // Show empty if none found (rare for semidiurnal)
  if (dayExtremes.length === 0) {
    container.innerHTML = '<div class="empty-state"><p>No highs/lows calculated.</p></div>';
  }
}



function generateSevenDayTides(station) {
  const days = [];
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  // Generate for next 7 days
  for (let i = 0; i < 7; i++) {
    const dayDate = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
    const dateStr = dayDate.toLocaleDateString('en-IE', { weekday: 'short', day: 'numeric', month: 'short' });

    // Simple harmonic prediction for daily highs/lows
    // A full tidal day is approx 24h 50m. Highs shift by ~50m each day.
    // We start from current time and project forward.
    // This is improved by using the calculateTideLevel over a 24h window for each day.

    // Find highs/lows for this specific day
    const dayExtremes = [];
    const step = 15 * 60 * 1000; // 15 min steps
    const dayStart = dayDate.getTime();
    const dayEnd = dayStart + 24 * 60 * 60 * 1000;

    let prevLvl = calculateTideLevel(new Date(dayStart - step), station).level;
    let currLvl = calculateTideLevel(new Date(dayStart), station).level;

    for (let t = dayStart + step; t <= dayEnd; t += step) {
      const nextLvl = calculateTideLevel(new Date(t), station).level;

      if (currLvl > prevLvl && currLvl > nextLvl) {
        dayExtremes.push({ type: 'High', time: t, level: currLvl });
      } else if (currLvl < prevLvl && currLvl < nextLvl) {
        dayExtremes.push({ type: 'Low', time: t, level: currLvl });
      }
      prevLvl = currLvl;
      currLvl = nextLvl;
    }

    days.push({ date: dateStr, tides: dayExtremes });
  }
  return days;
}

// Keeping this for fallback/legacy display if needed
function generateEstimatedTides(base) {
  const tides = [];
  const period = 6.2 * 60 * 60 * 1000;
  for (let i = 0; i < 4; i++) {
    const t = new Date(base.getTime() + i * period);
    tides.push({
      type: i % 2 === 0 ? 'high' : 'low',
      time: t.toLocaleTimeString('en-IE', { hour: '2-digit', minute: '2-digit' }),
      height: i % 2 === 0 ? '~4.2m' : '~1.3m'
    });
  }
  return tides;
}


function calculateTideLevel(time, station) {
  // 1. Try to find a nearby live reference station
  const refStation = findNearestLiveStation(station);
  let refData = null;

  if (refStation && state.tideData[refStation.id]) {
    refData = state.tideData[refStation.id];
  }

  // 2. Base Calculation (harmonic approximation)
  const period = 12.42 * 60 * 60 * 1000;
  const mean = 2.5;
  const phase = station.lon * (period / 360);

  // If we have live reference data, use it to improve the phase and amplitude
  let t = time.getTime() + phase;
  let amp = 1.8;

  if (refData && refData.length > 0) {
    // Find the latest high tide in reference data
    const extremes = findTideExtremes(refData);
    const lastHigh = extremes.find(e => e.type === 'high');

    if (lastHigh) {
      // Align projected phase to the known real high tide nearby
      // Time difference roughly corresponds to longitude difference (approx 1h per 15 deg, but simplified here)
      // A small offset per km distance can be added if needed, typically 2-5 mins per 10km along coast
      const timeOffset = (station.lon - refStation.lon) * 4 * 60 * 1000; // 4 mins per degree roughly
      const refTime = new Date(lastHigh.time).getTime();

      // We want cos(...) to be 1 at (refTime + offset)
      // So 2*PI*t_sim/period = 0 (mod 2PI) at t_sim = time
      // This is complex to splice into the simple harmonic model perfectly without a full solver,
      // so we use the reference Amplitude directly and shift the curve.

      amp = lastHigh.level - mean; // Scale amplitude to match recent local conditions

      // Re-calculate t to align peaks
      // The peak of cos(2*PI*t/P) is at t=0. We want peak at refTime + offset.
      // So we shift time input:
      t = time.getTime() - (refTime + timeOffset);
    }
  }

  const level = mean + amp * Math.cos(2 * Math.PI * t / period);
  const prevLevel = mean + amp * Math.cos(2 * Math.PI * (t - 60000) / period); // 1 min ago

  const dir = level > prevLevel + 0.001 ? 'rising' : level < prevLevel - 0.001 ? 'falling' : 'stable';
  return { level, direction: dir };
}

function displayCalculatedTides(station) {
  const container = document.getElementById('tide-current');
  const now = new Date();
  const { level, direction } = calculateTideLevel(now, station);
  const icon = direction === 'rising' ? '↑' : direction === 'falling' ? '↓' : '→';

  container.innerHTML = `
    <div class="tide-level">${level.toFixed(2)}<span class="tide-unit">m</span></div>
    <div class="tide-status ${direction}">${icon} ${direction.toUpperCase()}</div>
    <div style="font-size: 0.75rem; color: var(--accent-warning); margin-top: 8px;">⚠️ Estimated</div>
    `;

  // Sync sidebar list with calculated data
  const sidebarLevel = document.getElementById(`level-${station.id}`);
  if (sidebarLevel) {
    sidebarLevel.innerHTML = `${level.toFixed(1)}m ${icon}`;
  }

  displayTideTimes([]);
  updateCalculatedChart(station);
  updateFishingConditions(station);
}

// ============================================
// Weather logic
// ============================================
async function fetchWeatherData(station) {
  const container = document.getElementById('weather-display');

  // Determine proxy URL: use server-side proxy when running locally or on Vercel
  // Falls back to direct calls on static/mobile/Capacitor hosts
  const isLocalOrVercel = window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname.includes('vercel.app') ||
    window.location.hostname.includes('irishfishinghub.com');

  const proxyUrl = `/api/weather?lat=${station.lat}&lon=${station.lon}`;
  const directWttrUrl = `https://wttr.in/${station.lat},${station.lon}?format=j1`;
  const directMeteoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${station.lat}&longitude=${station.lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto`;

  const tryFetch = async (url, timeoutMs) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal, headers: { 'User-Agent': 'IrishFishingHub/3.0' } });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      clearTimeout(timer);
      throw e;
    }
  };

  const parseWttrData = (wttr) => {
    const wttrToWmo = {
      113: 0, 116: 2, 119: 3, 122: 3, 143: 45, 176: 61, 179: 71, 182: 66,
      185: 56, 200: 95, 227: 75, 230: 75, 248: 45, 260: 48, 263: 51, 266: 51,
      281: 56, 284: 57, 293: 61, 296: 61, 299: 63, 302: 63, 305: 65, 308: 65,
      311: 66, 314: 67, 317: 66, 320: 67, 323: 71, 326: 71, 329: 73, 332: 73,
      335: 75, 338: 75, 350: 77, 353: 80, 356: 81, 359: 82, 362: 85, 365: 85,
      368: 85, 371: 86, 374: 85, 377: 86, 386: 95, 389: 95, 392: 95, 395: 95
    };
    const mapCode = c => wttrToWmo[parseInt(c)] ?? 0;

    const parseTime = (dateStr, timeStr) => {
      const match = timeStr.trim().match(/(\d+):(\d+)\s*(AM|PM)/i);
      if (!match) return `${dateStr}T06:00`;
      let h = parseInt(match[1]), m = parseInt(match[2]);
      const pm = match[3].toUpperCase() === 'PM';
      if (pm && h !== 12) h += 12;
      if (!pm && h === 12) h = 0;
      return `${dateStr}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    };

    const cur = wttr.current_condition[0];
    const days = wttr.weather;

    return {
      current: {
        temperature_2m: parseFloat(cur.temp_C),
        apparent_temperature: parseFloat(cur.FeelsLikeC),
        weather_code: mapCode(cur.weatherCode),
        wind_speed_10m: parseFloat(cur.windspeedKmph),
        wind_direction_10m: parseFloat(cur.winddirDegree),
        relative_humidity_2m: parseFloat(cur.humidity)
      },
      daily: {
        time: days.map(d => d.date),
        weather_code: days.map(d => mapCode(d.hourly[4]?.weatherCode ?? 113)),
        temperature_2m_max: days.map(d => parseFloat(d.maxtempC)),
        temperature_2m_min: days.map(d => parseFloat(d.mintempC)),
        sunrise: days.map(d => parseTime(d.date, d.astronomy[0].sunrise)),
        sunset: days.map(d => parseTime(d.date, d.astronomy[0].sunset))
      }
    };
  };

  const parseMetNoData = (metNo, lat, lon) => {
    const timeseries = metNo.properties.timeseries;
    const currentItem = timeseries[0];
    const curDetails = currentItem.data.instant.details;
    const curSymbol = currentItem.data.next_1_hours?.summary?.symbol_code ||
      currentItem.data.next_6_hours?.summary?.symbol_code || 'clearsky';

    const metNoSymbolToWmo = (sym) => {
      const s = sym.toLowerCase();
      if (s.includes('thunder')) return 95;
      if (s.includes('heavyrain')) return 63;
      if (s.includes('rain')) return 61;
      if (s.includes('showers')) return 80;
      if (s.includes('sleet')) return 66;
      if (s.includes('snow')) return 71;
      if (s.includes('fog')) return 45;
      if (s.includes('cloudy')) return 3;
      if (s.includes('partlycloudy')) return 2;
      if (s.includes('fair')) return 1;
      return 0; // clearsky
    };

    const currentWeatherCode = metNoSymbolToWmo(curSymbol);

    // Group forecast data by YYYY-MM-DD
    const daysMap = {};
    timeseries.forEach(item => {
      const dateStr = item.time.substring(0, 10);
      if (!daysMap[dateStr]) {
        daysMap[dateStr] = { temps: [], symbols: [] };
      }
      const temp = item.data.instant.details.air_temperature;
      if (temp !== undefined && temp !== null) {
        daysMap[dateStr].temps.push(temp);
      }
      const sym = item.data.next_1_hours?.summary?.symbol_code ||
        item.data.next_6_hours?.summary?.symbol_code;
      if (sym) {
        daysMap[dateStr].symbols.push(sym);
      }
    });

    const dailyDates = Object.keys(daysMap).sort().slice(0, 7);
    const dailyWeatherCode = [];
    const dailyTempMax = [];
    const dailyTempMin = [];
    const dailySunrise = [];
    const dailySunset = [];

    dailyDates.forEach(dateStr => {
      const dayData = daysMap[dateStr];
      const maxTemp = dayData.temps.length > 0 ? Math.max(...dayData.temps) : 15;
      const minTemp = dayData.temps.length > 0 ? Math.min(...dayData.temps) : 10;
      dailyTempMax.push(maxTemp);
      dailyTempMin.push(minTemp);

      const sym = dayData.symbols[Math.floor(dayData.symbols.length / 2)] || 'clearsky';
      dailyWeatherCode.push(metNoSymbolToWmo(sym));

      // SunCalc precision sunrise/sunset
      const date = new Date(dateStr + 'T12:00:00');
      let sunriseStr = `${dateStr}T06:00`;
      let sunsetStr = `${dateStr}T21:00`;
      if (typeof SunCalc !== 'undefined' && SunCalc.getTimes) {
        try {
          const sunTimes = SunCalc.getTimes(date, lat, lon);
          if (sunTimes && sunTimes.sunrise && sunTimes.sunset) {
            const pad = n => String(n).padStart(2, '0');
            sunriseStr = `${dateStr}T${pad(sunTimes.sunrise.getHours())}:${pad(sunTimes.sunrise.getMinutes())}`;
            sunsetStr = `${dateStr}T${pad(sunTimes.sunset.getHours())}:${pad(sunTimes.sunset.getMinutes())}`;
          }
        } catch (e) {
          console.warn('SunCalc sunrise/sunset failed:', e);
        }
      }
      dailySunrise.push(sunriseStr);
      dailySunset.push(sunsetStr);
    });

    return {
      current: {
        temperature_2m: curDetails.air_temperature,
        apparent_temperature: curDetails.air_temperature,
        weather_code: currentWeatherCode,
        wind_speed_10m: (curDetails.wind_speed || 0) * 3.6, // m/s to km/h
        wind_direction_10m: curDetails.wind_from_direction || 0,
        relative_humidity_2m: curDetails.relative_humidity || 80
      },
      daily: {
        time: dailyDates,
        weather_code: dailyWeatherCode,
        temperature_2m_max: dailyTempMax,
        temperature_2m_min: dailyTempMin,
        sunrise: dailySunrise,
        sunset: dailySunset
      }
    };
  };

  try {
    let data = null;
    let fetchErrors = [];

    // 1. Try Local Node Proxy first (on web environments)
    if (isLocalOrVercel) {
      try {
        data = await tryFetch(proxyUrl, 6000);
      } catch (e) {
        fetchErrors.push(`Proxy API error: ${e.message}`);
      }
    }

    // 2. Fall back to direct client-side MET Norway locationforecast API (fully open CORS, highly reliable)
    if (!data) {
      try {
        const directMetNoUrl = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${station.lat}&lon=${station.lon}`;
        const rawMetNo = await tryFetch(directMetNoUrl, 6000);
        data = parseMetNoData(rawMetNo, station.lat, station.lon);
      } catch (e) {
        fetchErrors.push(`Direct MET Norway error: ${e.message}`);
      }
    }

    // 3. Fall back to direct client-side wttr.in
    if (!data) {
      try {
        const rawWttr = await tryFetch(directWttrUrl, 6000);
        data = parseWttrData(rawWttr);
      } catch (e) {
        fetchErrors.push(`Direct wttr.in error: ${e.message}`);
      }
    }

    // 4. Fall back to direct client-side Open-Meteo
    if (!data) {
      try {
        data = await tryFetch(directMeteoUrl, 6000);
      } catch (e) {
        fetchErrors.push(`Direct Open-Meteo error: ${e.message}`);
        throw new Error(`All weather sources failed: [${fetchErrors.join(', ')}]`);
      }
    }

    displayWeatherData(data.current);
    state.currentWeatherData = data.current;
    state.currentWeatherDaily = data.daily;
    renderForecastView();
    renderSolunarCard();
    updateFishingConditions(station);

  } catch (err) {
    const isTimeout = err.name === 'AbortError';
    console.warn(`Weather fetch ${isTimeout ? 'timed out' : 'failed'} for ${station.id}:`, err);
    container.innerHTML = `
      <div class="error-message fade-in">
        <span>⚠️ ${isTimeout ? 'Weather timed out' : 'Weather unavailable'}</span>
        <button class="btn btn-sm btn-outline" onclick="fetchWeatherData(state.selectedStation)" style="margin-top:8px">Retry</button>
      </div>`;
  }
}

window.openForecastModal = () => {
  if (!state.selectedStation) return;

  const station = state.selectedStation;
  const tideDays = generateSevenDayTides(station);
  const weatherDays = state.currentWeatherDaily;

  const container = document.getElementById('forecast-list');
  if (!container) return;

  container.innerHTML = tideDays.map((day, i) => {
    // Weather for this day
    let weatherHtml = '<div class="forecast-weather">No Data</div>';
    if (weatherDays && weatherDays.weather_code && weatherDays.weather_code[i] !== undefined) {
      const w = mapWeatherCode(weatherDays.weather_code[i]);
      const maxT = Math.round(weatherDays.temperature_2m_max[i]);
      const minT = Math.round(weatherDays.temperature_2m_min[i]);
      weatherHtml = `
        <div class="forecast-weather">
          <span class="f-icon">${w.icon}</span>
          <div class="f-temps">
            <span class="f-high">${maxT}°</span>
            <span class="f-low">${minT}°</span>
          </div>
        </div>
      `;
    }

    return `
      <div class="forecast-item">
        <div class="forecast-date">
          <span class="f-day">${day.date.split(',')[0]}</span>
          <span class="f-date-num">${day.date.split(',')[1]}</span>
        </div>
        
        <div class="forecast-tides">
          ${day.tides.map(t => `
            <div class="f-tide-row">
              <span class="f-type ${t.type.toLowerCase()}">${t.type}</span>
              <span class="f-time">${new Date(t.time).toLocaleTimeString('en-IE', { hour: '2-digit', minute: '2-digit' })}</span>
              <span class="f-level">${t.level.toFixed(2)}m</span>
            </div>
          `).join('')}
        </div>
        
        ${weatherHtml}
      </div>
    `;
  }).join('');

  document.getElementById('forecast-station-name').innerText = station.name;
  document.getElementById('forecast-modal').classList.add('active');
};

window.closeForecastModal = () => {
  document.getElementById('forecast-modal').classList.remove('active');
};

function displayWeatherData(d) {
  const container = document.getElementById('weather-display');
  const w = mapWeatherCode(d.weather_code);
  container.innerHTML = `
    <div class="weather-main fade-in">
      <div class="weather-temp-section">
        <div class="weather-icon">${w.icon}</div>
        <div>
          <div class="weather-temp">${Math.round(d.temperature_2m)}°C</div>
          <div class="weather-condition">${w.description}</div>
          <div class="weather-label">Feels like ${Math.round(d.apparent_temperature)}°C</div>
        </div>
      </div>
    </div>
    <div class="weather-grid fade-in" style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 12px;">
      <div class="weather-item">
        <span class="weather-label">Wind</span>
        <span class="weather-value"><span style="display:inline-block; transform:rotate(${d.wind_direction_10m}deg)">⬆</span> ${Math.round(d.wind_speed_10m)} km/h</span>
      </div>
      <div class="weather-item">
        <span class="weather-label">Humidity</span>
        <span class="weather-value">${d.relative_humidity_2m}%</span>
      </div>
    </div>
    <button class="btn btn-xs btn-outline" style="margin-top: 12px; width: 100%; border-radius: 8px; font-size: 0.75rem; padding: 6px 10px;" onclick="openForecastModal()">
      📅 View 7-Day Forecast
    </button>
  `;
}

function mapWeatherCode(c) {
  const map = {
    0: '☀️ Clear Sky',
    1: '🌤️ Mostly Clear',
    2: '⛅ Partly Cloudy',
    3: '☁️ Overcast',
    45: '🌫️ Fog',
    48: '🌫️ Rime Fog',
    51: '🌦️ Light Drizzle',
    53: '🌦️ Drizzle',
    55: '🌦️ Heavy Drizzle',
    56: '🌨️ Freezing Drizzle',
    57: '🌨️ Heavy Freezing Drizzle',
    61: '🌧️ Slight Rain',
    63: '🌧️ Moderate Rain',
    65: '🌧️ Heavy Rain',
    66: '🌨️ Light Freezing Rain',
    67: '🌨️ Heavy Freezing Rain',
    71: '❄️ Slight Snow',
    73: '❄️ Moderate Snow',
    75: '❄️ Heavy Snow',
    77: '❄️ Snow Grains',
    80: '🌦️ Slight Showers',
    81: '🌦️ Moderate Showers',
    82: '🌧️ Violent Showers',
    85: '❄️ Snow Showers',
    86: '❄️ Heavy Snow Showers',
    95: '⛈️ Thunderstorm',
    96: '⛈️ Thunderstorm & Hail',
    99: '⛈️ Heavy Thunderstorm & Hail'
  };
  const desc = map[c] || 'Unknown';
  return { icon: desc.split(' ')[0], description: desc.split(' ').slice(1).join(' ') };
}

// ============================================
// Wave & Swell Forecast
// ============================================

async function fetchSwellData(station) {
  const container = document.getElementById('swell-display');
  if (!container) return;

  container.innerHTML = '<div class="loading"><div class="loading-spinner"></div><span>Fetching swell data...</span></div>';

  try {
    const url = `https://marine-api.open-meteo.com/v1/marine?latitude=${station.lat}&longitude=${station.lon}` +
      `&hourly=wave_height,wave_period,wave_direction,swell_wave_height,swell_wave_period,swell_wave_direction,wind_wave_height` +
      `&length_unit=metric&timezone=auto&forecast_days=2`;

    const res = await fetch(url);
    if (!res.ok) throw new Error(`Marine API ${res.status}`);
    const data = await res.json();

    state.currentSwellData = data.hourly;
    displaySwellData(data);
    updateFishingConditions(station);
  } catch (err) {
    console.warn(`Swell fetch failed for ${station.id}:`, err);
    container.innerHTML = `
      <div class="swell-unavailable">
        <span style="font-size:1.8rem;">🏔️</span>
        <p style="color:var(--text-secondary); margin: 6px 0 0; font-size:0.85rem;">Marine swell data is only available for coastal locations.</p>
      </div>`;
  }
}

function displaySwellData(data) {
  const container = document.getElementById('swell-display');
  const hourly = data.hourly;
  if (!hourly || !hourly.time) {
    container.innerHTML = '<div class="empty-state"><p>No swell data available.</p></div>';
    return;
  }

  // Find current hour index
  const now = new Date();
  const nowIso = now.toISOString().slice(0, 13); // 'YYYY-MM-DDTHH'
  let currentIdx = hourly.time.findIndex(t => t.startsWith(nowIso));
  if (currentIdx === -1) currentIdx = 0;

  // Current readings
  const waveH = hourly.wave_height[currentIdx];
  const wavePer = hourly.wave_period?.[currentIdx];
  const waveDir = hourly.wave_direction?.[currentIdx];
  const swellH = hourly.swell_wave_height?.[currentIdx];
  const swellPer = hourly.swell_wave_period?.[currentIdx];
  const swellDir = hourly.swell_wave_direction?.[currentIdx];
  const windWave = hourly.wind_wave_height?.[currentIdx];

  // Safety rating based on wave height
  let safety, safetyClass, safetyIcon;
  if (waveH === null || waveH === undefined) {
    safety = 'Unknown'; safetyClass = 'swell-unknown'; safetyIcon = '❓';
  } else if (waveH < 0.5) {
    safety = 'Calm — Excellent'; safetyClass = 'swell-safe'; safetyIcon = '✅';
  } else if (waveH < 1.0) {
    safety = 'Slight — Good'; safetyClass = 'swell-safe'; safetyIcon = '🟢';
  } else if (waveH < 1.5) {
    safety = 'Moderate — Fair'; safetyClass = 'swell-caution'; safetyIcon = '🟡';
  } else if (waveH < 2.5) {
    safety = 'Rough — Caution'; safetyClass = 'swell-caution'; safetyIcon = '🟠';
  } else if (waveH < 4.0) {
    safety = 'Very Rough — Danger'; safetyClass = 'swell-danger'; safetyIcon = '🔴';
  } else {
    safety = 'High Seas — Stay Ashore'; safetyClass = 'swell-danger'; safetyIcon = '⛔';
  }

  // Compass direction helper
  function bearingToCompass(deg) {
    if (deg === null || deg === undefined) return '—';
    const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    return dirs[Math.round(deg / 22.5) % 16];
  }

  // Next 6 hours bar chart
  const barCount = 6;
  const barData = [];
  for (let i = 0; i < barCount; i++) {
    const idx = currentIdx + i;
    if (idx >= hourly.time.length) break;
    const t = new Date(hourly.time[idx]);
    const label = t.toLocaleTimeString('en-IE', { hour: '2-digit', minute: '2-digit', hour12: false });
    barData.push({ label, h: hourly.wave_height[idx] ?? 0 });
  }
  const maxH = Math.max(...barData.map(b => b.h), 0.5);

  const barsHtml = barData.map(b => {
    const pct = Math.min(100, (b.h / maxH) * 100);
    let barColor = '#00d4ff';
    if (b.h >= 2.5) barColor = '#ff4444';
    else if (b.h >= 1.0) barColor = '#ffab00';
    return `
      <div class="swell-bar-col">
        <div class="swell-bar-track">
          <div class="swell-bar-fill" style="height:${pct}%; background:${barColor};"></div>
        </div>
        <div class="swell-bar-val">${b.h !== null ? b.h.toFixed(1) : '—'}m</div>
        <div class="swell-bar-lbl">${b.label}</div>
      </div>`;
  }).join('');

  container.innerHTML = `
    <div class="swell-main fade-in">
      <div class="swell-safety ${safetyClass}">
        <span class="swell-safety-icon">${safetyIcon}</span>
        <div>
          <div class="swell-safety-label">Fishing Safety</div>
          <div class="swell-safety-status">${safety}</div>
        </div>
      </div>

      <div class="swell-stats-grid">
        <div class="swell-stat">
          <span class="swell-stat-label">Wave Height</span>
          <span class="swell-stat-value">${waveH !== null && waveH !== undefined ? waveH.toFixed(2) + 'm' : '—'}</span>
        </div>
        <div class="swell-stat">
          <span class="swell-stat-label">Wave Period</span>
          <span class="swell-stat-value">${wavePer !== null && wavePer !== undefined ? Math.round(wavePer) + 's' : '—'}</span>
        </div>
        <div class="swell-stat">
          <span class="swell-stat-label">Wave Dir</span>
          <span class="swell-stat-value">
            <span style="display:inline-block; transform:rotate(${waveDir ?? 0}deg); margin-right:3px;">⬆</span>${bearingToCompass(waveDir)}
          </span>
        </div>
        <div class="swell-stat">
          <span class="swell-stat-label">Swell Height</span>
          <span class="swell-stat-value">${swellH !== null && swellH !== undefined ? swellH.toFixed(2) + 'm' : '—'}</span>
        </div>
        <div class="swell-stat">
          <span class="swell-stat-label">Swell Period</span>
          <span class="swell-stat-value">${swellPer !== null && swellPer !== undefined ? Math.round(swellPer) + 's' : '—'}</span>
        </div>
        <div class="swell-stat">
          <span class="swell-stat-label">Swell Dir</span>
          <span class="swell-stat-value">
            <span style="display:inline-block; transform:rotate(${swellDir ?? 0}deg); margin-right:3px;">⬆</span>${bearingToCompass(swellDir)}
          </span>
        </div>
      </div>

      <div class="swell-bars-section">
        <div class="swell-bars-title">6-Hour Outlook</div>
        <div class="swell-bars">${barsHtml}</div>
      </div>

      ${windWave !== null && windWave !== undefined ? `
      <div style="margin-top:10px; font-size:0.78rem; color:var(--text-secondary); border-top:1px solid rgba(255,255,255,0.06); padding-top:8px;">
        💨 Wind Wave: <strong>${windWave.toFixed(2)}m</strong> &nbsp;·&nbsp; Data: Open-Meteo Marine
      </div>` : ''}
    </div>`;
}

// ============================================
// Charts & Conditions logic
// ============================================
function updateChart(data) {
  const ctx = document.getElementById('tide-chart').getContext('2d');
  if (state.chart) state.chart.destroy();
  state.chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: data.map(r => new Date(r[1]).toLocaleTimeString('en-IE', { hour: '2-digit', minute: '2-digit' })),
      datasets: [{ label: 'Water Level (m)', data: data.map(r => r[2]), borderColor: '#00d4ff', backgroundColor: 'rgba(0, 212, 255, 0.1)', fill: true, tension: 0.4, pointRadius: 0 }]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { maxTicksLimit: 6, color: '#5a7a94' } }, y: { ticks: { color: '#5a7a94' } } } }
  });
}

function updateCalculatedChart(station) {
  const ctx = document.getElementById('tide-chart').getContext('2d');
  if (state.chart) state.chart.destroy();
  const now = new Date();
  const labels = [], levels = [];
  for (let i = -12; i <= 12; i++) {
    const t = new Date(now.getTime() + i * 3600000);
    labels.push(t.toLocaleTimeString('en-IE', { hour: '2-digit', minute: '2-digit' }));
    levels.push(calculateTideLevel(t, station).level);
  }
  state.chart = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets: [{ label: 'Estimated (m)', data: levels, borderColor: '#ffab00', fill: false, borderDash: [5, 5], tension: 0.4, pointRadius: 0 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { maxTicksLimit: 6, color: '#5a7a94' } } } }
  });
}

function updateFishingConditions(station) {
  const container = document.getElementById('conditions-card');
  const display = document.getElementById('conditions-display');
  if (!container || !display) return;
  
  if (!station) {
    container.style.display = 'none';
    return;
  }
  
  container.style.display = 'block';

  const now = new Date();
  
  // 1. Solunar Factor
  const moon = calculateMoonState(now);
  const distToExtreme = Math.min(moon.age, 29.53059 - moon.age, Math.abs(moon.age - 14.76));
  let solunarScore = 50 + 45 * (1 - (distToExtreme / 7.38));
  solunarScore = Math.max(15, Math.min(99, Math.round(solunarScore)));
  
  // 2. Weather/Wind Factor
  let windScore = 50;
  let windDesc = "Unknown";
  let windSpeed = null;
  if (state.currentWeatherData) {
    windSpeed = state.currentWeatherData.wind_speed_10m; // km/h
    if (windSpeed < 10) { windScore = 100; windDesc = "Calm"; }
    else if (windSpeed < 20) { windScore = 80; windDesc = "Breezy"; }
    else if (windSpeed < 30) { windScore = 50; windDesc = "Gusty"; }
    else if (windSpeed < 45) { windScore = 20; windDesc = "Windy"; }
    else { windScore = 0; windDesc = "Gale Force"; }
  }

  // 3. Swell Factor (for sea fishing)
  let swellScore = 50;
  let swellDesc = "Unknown";
  let isCoastal = state.fishingMode === 'sea';
  
  if (isCoastal && state.currentSwellData && state.currentSwellData.time) {
    const nowIso = now.toISOString().slice(0, 13);
    let currentIdx = state.currentSwellData.time.findIndex(t => t.startsWith(nowIso));
    if (currentIdx === -1) currentIdx = 0;
    
    const waveH = state.currentSwellData.wave_height[currentIdx];
    if (waveH !== null && waveH !== undefined) {
      if (waveH < 0.5) { swellScore = 100; swellDesc = "Calm"; }
      else if (waveH < 1.0) { swellScore = 85; swellDesc = "Slight"; }
      else if (waveH < 1.5) { swellScore = 60; swellDesc = "Moderate"; }
      else if (waveH < 2.5) { swellScore = 30; swellDesc = "Rough"; }
      else { swellScore = 0; swellDesc = "Dangerous"; }
    }
  } else if (!isCoastal) {
    swellScore = 100;
    swellDesc = "N/A (Inland)";
  }

  // 4. Tide Factor (for sea fishing)
  let tideScore = 50;
  let tideDesc = "Unknown";
  if (isCoastal) {
    let dir = 'Stable';
    const tData = state.tideData[station.id];
    if (tData && tData.length >= 2) {
      const level = tData[tData.length - 1][2];
      const prev = tData[tData.length - 2][2];
      dir = level > prev ? 'Rising' : level < prev ? 'Falling' : 'Stable';
      tideDesc = dir;
      if (dir === 'Rising') tideScore = 90;
      else if (dir === 'Falling') tideScore = 75;
      else tideScore = 40;
    } else {
      const currLvl = calculateTideLevel(now, station);
      dir = currLvl.direction;
      tideDesc = dir === 'rising' ? 'Rising' : dir === 'falling' ? 'Falling' : 'Slack Water';
      if (dir === 'rising') tideScore = 90;
      else if (dir === 'falling') tideScore = 75;
      else tideScore = 40;
    }
  } else {
    tideScore = 100;
    tideDesc = "N/A (Inland)";
  }

  // Calculate Overall Score
  let finalScore = 0;
  if (isCoastal) {
    finalScore = (solunarScore * 0.3) + (windScore * 0.25) + (swellScore * 0.25) + (tideScore * 0.2);
  } else {
    finalScore = (solunarScore * 0.5) + (windScore * 0.5);
  }
  
  finalScore = Math.max(1, Math.min(100, Math.round(finalScore)));
  
  let rating = 'Poor';
  let ratingColor = '#ff4444';
  let summaryText = 'Stay home. High winds or dangerous swells make fishing unviable today.';
  
  if (finalScore >= 80) {
    rating = 'Excellent';
    ratingColor = '#00ff88';
    summaryText = 'Prime conditions! ' + (isCoastal ? 'Tide, wind, and swell are aligning perfectly.' : 'Great weather and solunar activity.');
  } else if (finalScore >= 60) {
    rating = 'Good';
    ratingColor = '#00d4ff';
    summaryText = 'Favorable conditions. Definitely worth heading out for a session.';
  } else if (finalScore >= 40) {
    rating = 'Fair';
    ratingColor = '#ffab00';
    summaryText = 'Tougher conditions. You might need to work hard for a bite.';
  }

  display.innerHTML = `
    <div class="conditions-header">
      <div class="conditions-score-wrapper" style="--score-color: ${ratingColor}; --score-deg: ${finalScore * 3.6}deg;">
        <div class="conditions-score-inner">
          <div class="conditions-score-value">${finalScore}</div>
          <div class="conditions-score-text">${rating}</div>
        </div>
      </div>
      <div class="conditions-summary">
        <div class="conditions-title">${rating} Conditions</div>
        <div class="conditions-desc">${summaryText}</div>
      </div>
    </div>
    <div class="conditions-grid">
      <div class="condition-factor">
        <div class="factor-icon">🌙</div>
        <div class="factor-info">
          <span class="factor-name">Solunar</span>
          <span class="factor-value">${solunarScore}% Peak</span>
          <span class="factor-status ${solunarScore >= 70 ? 'status-good' : solunarScore >= 40 ? 'status-fair' : 'status-poor'}">${solunarScore >= 70 ? 'High Activity' : solunarScore >= 40 ? 'Moderate' : 'Low Activity'}</span>
        </div>
      </div>
      <div class="condition-factor">
        <div class="factor-icon">💨</div>
        <div class="factor-info">
          <span class="factor-name">Wind</span>
          <span class="factor-value">${windSpeed !== null ? Math.round(windSpeed) + ' km/h' : 'Unknown'}</span>
          <span class="factor-status ${windScore >= 70 ? 'status-good' : windScore >= 40 ? 'status-fair' : 'status-poor'}">${windDesc}</span>
        </div>
      </div>
      ${isCoastal ? `
      <div class="condition-factor">
        <div class="factor-icon">🌊</div>
        <div class="factor-info">
          <span class="factor-name">Swell</span>
          <span class="factor-value">${swellDesc !== 'Unknown' && swellDesc !== 'N/A (Inland)' ? swellDesc : 'Unknown'}</span>
          <span class="factor-status ${swellScore >= 70 ? 'status-good' : swellScore >= 40 ? 'status-fair' : 'status-poor'}">${swellScore >= 60 ? 'Safe' : 'Caution'}</span>
        </div>
      </div>
      <div class="condition-factor">
        <div class="factor-icon">📈</div>
        <div class="factor-info">
          <span class="factor-name">Tide</span>
          <span class="factor-value">${tideDesc}</span>
          <span class="factor-status ${tideScore >= 70 ? 'status-good' : 'status-fair'}">${tideScore >= 70 ? 'Moving Water' : 'Slack'}</span>
        </div>
      </div>
      ` : ''}
    </div>
  `;
}




window.getDirections = (lat, lon) => {
  window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`, '_blank');
};

function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180, dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function updateStationStatusUI(id, status) {
  const ind = document.querySelector(`.station-item[data-station="${id}"] .station-indicator`);
  if (ind) ind.classList.toggle('offline', status === 'offline');
}

function startAutoUpdate() {
  setInterval(() => {
    // Update currently selected station
    if (state.selectedStation) fetchTideData(state.selectedStation);
    // Update all station data in sidebar
    fetchAllLiveStationData();
  }, CONFIG.updateInterval);
}

// ============================================
// Community Logic
// ============================================
function initCommunityMap() {
  state.communityMap = L.map('social-map', {
    zoomSnap: 0,
    zoomDelta: 0.25,
    wheelPxPerZoomLevel: 60
  }).setView([53.5, -8], 7);
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: '',
    maxZoom: 19
  }).addTo(state.communityMap);
  state.communityMap.on('click', e => {
    openPostModal(e.latlng);
  });
  loadCommunityCatches();
}

window.openPostModal = (latlng) => {
  if (!state.user) return openPremiumModal();

  state.currentModalLatLng = latlng; // null if general post

  const modalTitle = document.querySelector('#catch-modal h3');
  const detailsLabel = document.querySelector('#catch-details').previousElementSibling; // Label for details
  const speciesLabel = document.querySelector('#catch-species').previousElementSibling; // Label for species

  if (latlng) {
    // Catch Report (Map Click)
    modalTitle.innerText = "🎣 Share Your Catch";
    if (speciesLabel) speciesLabel.innerText = "What did you catch?";
    if (detailsLabel) detailsLabel.innerText = "Details";
    document.getElementById('catch-species').placeholder = "e.g., Sea Bass, Mackerel";
    document.getElementById('catch-details').placeholder = "How was the fight? What bait did you use?";
  } else {
    // General Update (Button Click)
    modalTitle.innerText = "📝 Share Update";
    if (speciesLabel) speciesLabel.innerText = "Title / Topic";
    if (detailsLabel) detailsLabel.innerText = "Message";
    document.getElementById('catch-species').placeholder = "e.g., Heading out to Howth";
    document.getElementById('catch-details').placeholder = "Share a tip, question, or update...";
  }

  document.getElementById('catch-modal').classList.add('active');
};

window.openPostModal = (latlng) => {
  if (!state.user) return openPremiumModal();

  state.currentModalLatLng = latlng; // null if general post

  const loadoutSelect = document.getElementById('catch-loadout');
  if (loadoutSelect) {
    loadoutSelect.innerHTML = '<option value="">No specific loadout</option>';
    if (state.user && state.user.loadouts) {
      state.user.loadouts.forEach(l => {
        loadoutSelect.innerHTML += `<option value="${l.id}">${sanitizeHTML(l.name)}</option>`;
      });
    }
  }

  const modalTitle = document.querySelector('#catch-modal h3');
  const detailsLabel = document.querySelector('#catch-details').previousElementSibling; // Label for details
  const speciesLabel = document.querySelector('#catch-species').previousElementSibling; // Label for species

  if (latlng) {
    // Catch Report (Map Click)
    modalTitle.innerText = "🎣 Share Your Catch";
    if (speciesLabel) speciesLabel.innerText = "What did you catch?";
    if (detailsLabel) detailsLabel.innerText = "Details";
    document.getElementById('catch-species').placeholder = "e.g., Sea Bass, Mackerel";
    document.getElementById('catch-details').placeholder = "How was the fight? What bait did you use?";
  } else {
    // General Update (Button Click)
    modalTitle.innerText = "📝 Share Update";
    if (speciesLabel) speciesLabel.innerText = "Title / Topic";
    if (detailsLabel) detailsLabel.innerText = "Message";
    document.getElementById('catch-species').placeholder = "e.g., Heading out to Howth";
    document.getElementById('catch-details').placeholder = "Share a tip, question, or update...";
  }

  document.getElementById('catch-modal').classList.add('active');
};

window.closeModal = () => {
  document.getElementById('catch-modal').classList.remove('active');
  document.getElementById('catch-photo').value = '';
  removeImage();
};

// Compress image before upload using browser-image-compression
async function compressImage(file, maxWidth = 1024) {
  try {
    const options = {
      maxSizeMB: 0.8,
      maxWidthOrHeight: maxWidth,
      useWebWorker: true,
      fileType: 'image/jpeg'
    };

    // Fallback if browser-image-compression script somehow failed to load
    if (typeof imageCompression === 'undefined') {
      console.warn('browser-image-compression not loaded, falling back to FileReader');
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = () => reject(new Error('FileReader fallback failed.'));
        reader.readAsDataURL(file);
      });
    }

    const compressedFile = await imageCompression(file, options);
    return await imageCompression.getDataUrlFromFile(compressedFile);
  } catch (error) {
    console.error('Image compression failed:', error);
    throw error;
  }
}

window.previewImage = (input) => {
  const preview = document.getElementById('image-preview');

  if (input.files && input.files.length > 0) {
    if (input.files.length > 5) {
      alert("You can only select up to 5 photos. Only the first 5 will be used.");
    }
    let html = '';
    const maxFiles = Math.min(input.files.length, 5);
    for (let i = 0; i < maxFiles; i++) {
      html += `<div style="width: 60px; height: 60px; flex-shrink: 0;">
                   <img src="${URL.createObjectURL(input.files[i])}" style="width:100%; height:100%; object-fit:cover; border-radius:4px;">
                 </div>`;
    }
    html += `<button class="remove-image" style="position:relative; background:rgba(255,0,0,0.8); color:white; border:none; padding:4px 8px; border-radius:4px; font-size:0.8rem; cursor:pointer;" onclick="removeImage()">✕ Remove</button>`;

    preview.innerHTML = html;
    preview.style.display = 'flex';
  }
};

window.removeImage = () => {
  document.getElementById('catch-photo').value = '';
  document.getElementById('image-preview').style.display = 'none';
  document.getElementById('image-preview').innerHTML = '';
};

let isSubmittingCatch = false;
window.submitCatch = async () => {
  if (isSubmittingCatch) return;

  if (!state.user) {
    closeModal();
    return openPremiumModal();
  }

  isSubmittingCatch = true;

  const sp = document.getElementById('catch-species').value;
  const dt = document.getElementById('catch-details').value;
  const photoInput = document.getElementById('catch-photo');

  if (!sp) {
    isSubmittingCatch = false;
    return alert('Enter a title or species!');
  }

  const processCatch = (photosDataArray) => {
    const isGeneralPost = !state.currentModalLatLng;

    const loadoutId = document.getElementById('catch-loadout') ? document.getElementById('catch-loadout').value : "";
    let selectedLoadout = null;
    if (loadoutId && state.user && state.user.loadouts) {
      selectedLoadout = state.user.loadouts.find(l => l.id.toString() === loadoutId);
    }

    const isPrivate = document.getElementById("catch-is-private") ? document.getElementById("catch-is-private").checked : false;
    const postTimestamp = Date.now();
    const c = {
      id: postTimestamp,
      createdAt: postTimestamp,
      species: sp,
      details: dt,
      lat: isGeneralPost ? null : state.currentModalLatLng.lat,
      lng: isGeneralPost ? null : state.currentModalLatLng.lng,
      isGeneralPost: isGeneralPost,
      date: new Date().toLocaleDateString('en-GB'),
      author: state.user.name,
      authorId: state.user.id,
      authorIsAdmin: isAdmin(),
      authorIsModerator: isModerator(),
      authorRole: getUserRole(state.user),
      photos: photosDataArray,
      photo: photosDataArray && photosDataArray.length > 0 ? photosDataArray[0] : null,
      loadout: selectedLoadout,
      isPrivate: isPrivate,
      likes: 0,
      likedBy: [],
      comments: []
    };

    syncCatchToFirebase(c);

    closeModal();
    setTimeout(() => { isSubmittingCatch = false; }, 2000);
  };

  if (photoInput.files && photoInput.files.length > 0) {
    const maxFiles = Math.min(photoInput.files.length, 5);
    const promises = [];
    for (let i = 0; i < maxFiles; i++) {
      promises.push(new Promise(async (resolve, reject) => {
        try {
          const file = photoInput.files[i];
          const compressed = await compressImage(file, 800);
          resolve(compressed);
        } catch (err) {
          console.error("Compression entirely failed for file", i, err);
          reject('Error compressing image limit reached or unsupported format.');
        }
      }));
    }
    try {
      const photoDataArray = await Promise.all(promises);
      processCatch(photoDataArray);
    } catch (err) {
      isSubmittingCatch = false;
      alert(err);
    }
  } else {
    processCatch([]);
  }
};

// Layer group for community markers
let communityMarkerGroup = null;


function loadCommunityCatches() {
  if (!firebaseDB) {
    // Fallback if Firebase fails
    state.catches = JSON.parse(localStorage.getItem('fishing_catches') || '[]');
    state.catches.forEach(addCommunityMarker);
    renderCatchFeed();
    return;
  }

  // Clear existing feed and markers if any
  if (communityMarkerGroup) {
    communityMarkerGroup.clearLayers();
  } else if (state.communityMap) {
    communityMarkerGroup = L.layerGroup().addTo(state.communityMap);
  }

  // Real-time listener for catches
  const catchesRef = firebaseDB.ref('catches');
  catchesRef.on('value', (snapshot) => {
    const catches = [];

    snapshot.forEach((childSnapshot) => {
      const catchData = childSnapshot.val();
      if (!catchData) return;

      catches.push(catchData);
    });

    // Update local state with latest data and sort by newest
    state.catches = catches.sort((a, b) => b.id - a.id);

    // Also update backup localStorage with a try-catch for quota limits (Base64 images)
    try {
      localStorage.setItem('fishing_catches', JSON.stringify(state.catches));
    } catch (e) {
      console.warn('Could not save catches to localStorage (quota exceeded)');
    }

    // Refresh UI
    if (communityMarkerGroup) {
      communityMarkerGroup.clearLayers();
    }

    state.catches.forEach(addCommunityMarker);
    renderCatchFeed();
  });
}

function addCommunityMarker(c) {
  if (!state.communityMap || !communityMarkerGroup) return;

  // Skip general posts (no coordinates)
  if (!c.lat || !c.lng || c.isPrivate) return;

  const icon = L.divIcon({
    className: 'social-marker',
    html: '📸',
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });

  const marker = L.marker([c.lat, c.lng], { icon })
    .bindPopup(`<strong>${c.species}</strong><br>${c.date}<br>${c.details}`);

  communityMarkerGroup.addLayer(marker);
}

// XSS Prevention Utility
function sanitizeHTML(str) {
  if (!str) return "";
  const temp = document.createElement('div');
  temp.textContent = str;
  return temp.innerHTML;
}

function renderCatchFeed() {
  const feed = document.getElementById('catch-feed');
  if (!feed) return; // Guard against null element
  feed.innerHTML = '';

  const publicCatches = (state.catches || []).filter(c => !c.isPrivate);

  // Sort all catches: First by pinned status, then by time (id is the timestamp)
  const allSortedCatches = [...publicCatches].sort((a, b) => {
    // Both pinned or both unpinned, sort by time
    if (!!a.isPinned === !!b.isPinned) {
      return (b.id || 0) - (a.id || 0);
    }
    // Pinned posts come first
    return a.isPinned ? -1 : 1;
  });

  // Calculate trending hashtags from all posts dynamically
  const tagCounts = {};
  publicCatches.forEach(c => {
    const text = c.details || c.notes || '';
    const tags = text.match(/#([a-zA-Z0-9_\u00C0-\u00FF]+)/g);
    if (tags) {
      tags.forEach(t => {
        const normalized = t.toLowerCase();
        tagCounts[normalized] = (tagCounts[normalized] || 0) + 1;
      });
    }
  });

  const popularTags = Object.keys(tagCounts)
    .sort((a, b) => tagCounts[b] - tagCounts[a])
    .slice(0, 5);

  let displayTags = popularTags;
  if (displayTags.length === 0) {
    displayTags = ['#bass', '#mackerel', '#pike', '#trout', '#seaangling'];
  }

  // Update search input UI state
  const searchInput = document.getElementById('feed-search');
  const clearBtn = document.getElementById('clear-search-btn');
  if (searchInput) {
    searchInput.value = state.feedSearchQuery || '';
  }
  if (clearBtn) {
    clearBtn.style.display = state.feedSearchQuery ? 'block' : 'none';
  }

  // Render trending tags UI list
  const tagsListContainer = document.getElementById('popular-tags-list');
  if (tagsListContainer) {
    tagsListContainer.innerHTML = '';
    displayTags.forEach(tag => {
      const isActive = (state.feedSearchQuery || '').toLowerCase() === tag.toLowerCase();
      const tagBadge = document.createElement('span');
      tagBadge.className = `tag-badge ${isActive ? 'active' : ''}`;
      tagBadge.innerText = tag;
      tagBadge.onclick = () => {
        if (isActive) {
          setFeedSearch('');
        } else {
          setFeedSearch(tag);
        }
      };
      tagsListContainer.appendChild(tagBadge);
    });
  }

  // Calculate top baits (Accurate Dictionary Matcher)
  const baitCounts = {};

  // Maps multiple regex variations to a single canonical standard name
  const baitDictionary = {
    'mackerel': /\bmackerel\b/g,
    'peeler crab': /\bpeelers?\b|\bpeeler crabs?\b/g,
    'crab': /\bcrabs?\b/g,
    'squid': /\bsquids?\b/g,
    'lugworm': /\blugworms?\b|\blug\b/g,
    'ragworm': /\bragworms?\b|\brag\b/g,
    'sandeel': /\bsand\s?eels?\b/g,
    'sprat': /\bsprats?\b/g,
    'soft plastic': /\bsoft plastics?\b|\bweedless minnows?\b/g,
    'spinner': /\bspinners?\b/g,
    'dexter wedge': /\bdexters?\b|\bdexter wedges?\b/g,
    'jig': /\bjigs?\b/g,
    'popper': /\bpoppers?\b/g,
    'mussel': /\bmussels?\b/g,
    'razor clam': /\brazors?\b|\brazor clams?\b/g,
    'prawn': /\bprawns?\b/g,
    'shrimp': /\bshrimps?\b/g,
    'sweetcorn': /\bsweetcorn\b|\bcorn\b/g,
    'maggot': /\bmaggots?\b/g,
    'boilie': /\bboilies?\b/g,
    'pellet': /\bpellets?\b/g,
    'pike deadbait': /\bdeadbaits?\b|\bsmelt\b|\broach\b|\bherring\b/g,
    'black lug': /\bblack lug\b/g,
    'maddies': /\bmaddies?\b/g,
    'fiish minnow': /\bfiish\b/g
  };

  publicCatches.forEach(c => {
    const text = (c.details || c.notes || '').toLowerCase();
    const foundInThisPost = new Set();

    // Items that are rarely the target catch (pure baits/lures)
    const unambiguousBaits = [
      'lugworm', 'ragworm', 'sandeel', 'soft plastic', 'spinner', 'dexter wedge',
      'jig', 'popper', 'sweetcorn', 'maggot', 'boilie', 'pellet', 'pike deadbait',
      'black lug', 'maddies', 'fiish minnow'
    ];

    Object.keys(baitDictionary).forEach(canonicalName => {
      const regex = baitDictionary[canonicalName];
      // Reset regex index because we are using the 'g' flag
      regex.lastIndex = 0;

      let match;
      while ((match = regex.exec(text)) !== null) {
        const precedingText = text.substring(Math.max(0, match.index - 35), match.index);
        const followingText = text.substring(match.index + match[0].length, match.index + match[0].length + 35);

        const catchVerbs = /\b(caught|landed|got|hooked|bagged|had|lost)\b/i;
        // The [^\.\?!]*$ ensures the preposition is in the same sentence
        const baitIndicatorsBefore = /\b(on|with|using|used|bait|lure|took|hit|chuck|cast|throwing|tried)\b[^\.\?!]*$/i;
        const baitIndicatorsAfter = /^(?:\s+strip)?\s+(?:did the trick|worked|was the bait|was my bait|as bait|for bait|produced)/i;

        const isCatchVerbDirectlyBefore = catchVerbs.test(precedingText) && !baitIndicatorsBefore.test(precedingText);
        const hasBaitContext = baitIndicatorsBefore.test(precedingText) || baitIndicatorsAfter.test(followingText);

        if (unambiguousBaits.includes(canonicalName)) {
          // For dedicated baits (like Spinners, Lugworm), accept unless explicitly stated as the catch
          if (!isCatchVerbDirectlyBefore) {
            foundInThisPost.add(canonicalName);
          }
        } else {
          // For ambiguous things (Mackerel, Crab, Squid), demand strict grammar bait context
          if (hasBaitContext && !isCatchVerbDirectlyBefore) {
            foundInThisPost.add(canonicalName);
          }
        }
      }
    });

    if (foundInThisPost.has('peeler crab') && foundInThisPost.has('crab')) {
      foundInThisPost.delete('crab');
    }

    foundInThisPost.forEach(bait => {
      baitCounts[bait] = (baitCounts[bait] || 0) + 1;
    });
  });

  const popularBaits = Object.keys(baitCounts)
    .sort((a, b) => baitCounts[b] - baitCounts[a])
    .slice(0, 3);

  // Render Top Baits UI
  const topBaitsContainer = document.getElementById('top-baits-list');
  if (topBaitsContainer) {
    if (popularBaits.length > 0) {
      topBaitsContainer.innerHTML = '';
      popularBaits.forEach(b => {
        const isActive = (state.feedSearchQuery || '').toLowerCase() === b.toLowerCase();
        const baitBadge = document.createElement('span');
        baitBadge.className = `tag-badge ${isActive ? 'active' : ''}`;
        baitBadge.style.cssText = isActive
          ? 'background: var(--accent-warning); color: #000; text-transform: capitalize;'
          : 'background: rgba(255, 165, 0, 0.1); border-color: rgba(255, 165, 0, 0.3); color: var(--accent-warning); text-transform: capitalize;';
        baitBadge.innerText = b;
        baitBadge.onclick = () => {
          if (isActive) setFeedSearch('');
          else setFeedSearch(b);
        };
        topBaitsContainer.appendChild(baitBadge);
      });
    } else {
      topBaitsContainer.innerHTML = `<span style="font-size: 0.8rem; color: var(--text-muted);">Not enough data yet...</span>`;
    }
  }

  // Filter catches based on state.feedSearchQuery
  const searchQuery = (state.feedSearchQuery || '').trim().toLowerCase();
  let filteredCatches = allSortedCatches;

  if (searchQuery) {
    filteredCatches = allSortedCatches.filter(c => {
      const speciesMatch = (c.species || '').toLowerCase().includes(searchQuery);
      const detailsMatch = (c.details || c.notes || '').toLowerCase().includes(searchQuery);
      const authorMatch = (c.author || c.userName || '').toLowerCase().includes(searchQuery);

      if (searchQuery.startsWith('#')) {
        const cleanedTag = searchQuery.substring(1);
        const hashtagRegex = new RegExp(`#${cleanedTag}\\b`, 'i');
        return hashtagRegex.test(c.details || c.notes || '');
      }

      return speciesMatch || detailsMatch || authorMatch;
    });
  }

  // Default limit if not set
  if (typeof state.visibleCatchesCount === 'undefined') {
    state.visibleCatchesCount = 10;
  }

  // Slice catches to show based on visibleCatchesCount limit
  const catchesToShow = filteredCatches.slice(0, state.visibleCatchesCount);

  if (catchesToShow.length === 0) {
    const emptyMsg = document.createElement('div');
    emptyMsg.className = 'empty-state';
    emptyMsg.innerHTML = searchQuery
      ? '<p>No matching catches found. Try another search term!</p>'
      : '<p>No catches to show. Be the first to share!</p>';
    feed.appendChild(emptyMsg);
    return;
  }

  catchesToShow.forEach((c, index) => {
    // Use c.id as timestamp since that's how submitCatch creates it
    const timeAgo = getTimeAgo(c.id);
    const isLiked = c.likedBy && state.user && c.likedBy.includes(state.user.id);
    const currentIsAdmin = isAdmin();
    const currentIsStaff = isStaff();

    // Use correct field names from submitCatch: author, authorId, photo, details
    // [SECURITY] Sanitize all user-generated strings to prevent XSS
    const displayName = sanitizeHTML(c.author || c.userName || 'Anonymous');
    const displayDetails = formatPostText(c.details || c.notes || '');
    const displayUserId = c.authorId || c.userId || ''; // IDs are internal, but still keep safe
    const displayPhoto = c.photo || c.image || ''; // Base64 or URL

    let photosHtml = '';
    if (c.photos && c.photos.length > 1) {
      photosHtml = `<div class="catch-image-gallery">`;
      c.photos.forEach(photoBase64 => {
        photosHtml += `<img src="${photoBase64}" alt="Catch" class="catch-gallery-item" onclick="openImageModal('${photoBase64}')">`;
      });
      photosHtml += `</div>`;
    } else if (displayPhoto) {
      photosHtml = `<img src="${displayPhoto}" alt="Catch" class="catch-image feed-image" onclick="openImageModal('${displayPhoto}')">`;
    }

    const userOnClick = `onclick="viewUserProfile('${displayUserId}')"`;
    const nameStyle = `style="cursor: pointer; font-weight: bold; color: var(--text-main);"`;

    let authorBadges = [];
    let authorLiveRole = null;
    if (state.allUsers && displayUserId) {
      const u = state.allUsers.find(u => u.id === displayUserId);
      if (u) {
        authorLiveRole = getUserRole(u);
        if (u.badges) {
          authorBadges = Array.isArray(u.badges) ? u.badges : (typeof u.badges === 'string' ? [u.badges] : Object.values(u.badges));
        }
      }
    }
    const authorIsAdminFlag = authorLiveRole ? authorLiveRole === 'admin' : Boolean(c.authorIsAdmin || c.authorRole === 'admin');
    const authorIsModFlag = authorLiveRole ? authorLiveRole === 'moderator' : Boolean(!authorIsAdminFlag && (c.authorIsModerator || c.authorRole === 'moderator'));

    const rawText = c.details || c.notes || '';
    const isLongText = rawText.length > 250 || (rawText.match(/\n/g) || []).length >= 3;
    let detailsHtml = '';
    if (displayDetails) {
      detailsHtml = `<p class="catch-details ${isLongText ? 'collapsed-post-text' : ''}" id="post-text-${c.id}">${displayDetails}</p>`;
      if (isLongText) {
        detailsHtml += `<button class="show-more-post-btn" id="show-more-post-${c.id}" onclick="togglePostText(${c.id})" style="margin-top: 5px; margin-bottom: 10px; font-size: 0.8rem; padding: 4px 10px; background: transparent; border: 1px solid var(--accent-primary); color: var(--accent-primary); border-radius: 12px; cursor: pointer; display: inline-block;">Show more</button>`;
      }
    }

    const item = document.createElement('div');
    item.className = `feed-item catch-card ${c.isPinned ? 'pinned-post' : ''}`;
    item.innerHTML = `
      <div class="feed-header catch-header">
        <div class="header-left">
          <span class="feed-user" ${userOnClick} ${nameStyle}>${displayName}</span>
          ${authorBadges.includes('Fish of the Month') ? '<span class="admin-badge" style="background: linear-gradient(135deg, #FFD700, #FDB931); color: #000; font-weight: bold; box-shadow: 0 0 10px rgba(255, 215, 0, 0.5);">🏆 Fish of the Month</span>' : ''}
          ${authorBadges.includes('Ambassador') ? '<span class="admin-badge" style="background: linear-gradient(135deg, #10b981, #059669); color: #fff; font-weight: bold; box-shadow: 0 0 10px rgba(16, 185, 129, 0.4);">🌟 Ambassador</span>' : ''}
          ${authorBadges.includes('Pro Angler') ? '<span class="admin-badge" style="background: linear-gradient(135deg, #00d4ff, #005bb5); color: #fff;">🎣 Pro Angler</span>' : ''}
          ${authorIsAdminFlag ? '<span class="admin-badge">🛡️ Admin</span>' : ''}
          ${authorIsModFlag ? '<span class="mod-badge">🛡️ Mod</span>' : ''}
          ${c.isPinned ? '<span class="pinned-badge">📌 Pinned</span>' : ''}
        </div>
        <div class="header-right">
          <span class="feed-time catch-date">${c.date || timeAgo}</span>
          ${currentIsAdmin ? `
            <button class="pin-post-btn" onclick="togglePinCatch(${c.id})" title="${c.isPinned ? 'Unpin Post' : 'Pin Post'}">
              ${c.isPinned ? '📍' : '📌'}
            </button>
          ` : ''}
          ${currentIsStaff || (state.user && state.user.id === displayUserId) ? `
            <button class="delete-post-btn" onclick="deleteCatch(${c.id})" title="Delete Post">🗑️</button>
          ` : ''}
        </div>
      </div>
      <div class="feed-content">
        <p class="catch-species"><strong>🎣 ${sanitizeHTML(c.species || 'Catch')}</strong></p>
        ${detailsHtml}
        ${c.loadout ? `
          <div style="margin-top: 8px; padding: 8px 10px; background: rgba(0, 212, 255, 0.05); border: 1px solid rgba(0, 212, 255, 0.15); border-radius: 6px; font-size: 0.8rem;">
            <strong style="color: var(--accent-primary);">🎒 ${sanitizeHTML(c.loadout.name)}:</strong>
            <span style="color: var(--text-secondary); margin-left: 4px;">${sanitizeHTML(c.loadout.details)}</span>
          </div>
        ` : ''}
        ${photosHtml}
      </div>
      <div class="feed-actions catch-card-actions">
        <button class="action-btn social-btn ${isLiked ? 'active liked' : ''}" onclick="likeCatch(${c.id})">
          ${isLiked ? '❤️' : '🤍'} ${c.likes || 0}
        </button>
        <button class="action-btn social-btn" onclick="toggleComments(${c.id})">
          💬 ${c.comments ? c.comments.length : 0}
        </button>
        ${state.user && state.user.id !== displayUserId ? `
          <button class="action-btn social-btn" onclick="reportPost(${c.id})" style="margin-left: auto;" title="Report Post">
            ⚠️
          </button>
        ` : ''}
      </div>
      <div class="comments-section" id="comments-${c.id}">
        <div class="comments-list comment-list" id="comments-list-${c.id}">
          ${(c.comments || []).map((comment, commentIndex) => `
            <div class="comment comment-item">
              <div class="comment-content">
                <span class="comment-user comment-author" onclick="viewUserProfile('${comment.authorId || ''}')" style="cursor:pointer">${sanitizeHTML(comment.author || 'User')}:</span>
                <span class="comment-text" data-full-text="${sanitizeHTML(comment.text).replace(/"/g, '&quot;')}">${comment.text && comment.text.length > 60 ? sanitizeHTML(comment.text.substring(0, 60)) + '... <a href="javascript:void(0)" onclick="this.parentElement.innerHTML = this.parentElement.getAttribute(\'data-full-text\');" style="color: #ffab00; font-size: 0.8rem;">Show more</a>' : sanitizeHTML(comment.text)}</span>
              </div>
              <div class="comment-actions">
                ${state.user && state.user.id !== comment.authorId ? `
                  <button class="comment-report-btn" onclick="reportComment(${c.id}, ${commentIndex}, \`${sanitizeHTML(comment.text || '').replace(/`/g, '\\`')}\`, \`${sanitizeHTML(comment.author || 'User').replace(/`/g, '\\`')}\`, '${comment.authorId || ''}')" title="Report Comment">⚠️</button>
                ` : ''}
                ${currentIsStaff ? `
                  <button class="comment-delete-btn" onclick="deleteComment(${c.id}, ${commentIndex})" title="Delete Comment">🗑️</button>
                ` : ''}
              </div>
            </div>
          `).join('')}
        </div>
        <div class="comment-input-area">
          <input type="text" placeholder="Add a comment..." id="input-${c.id}" class="comment-input" onkeypress="handleCommentKey(event, ${c.id})">
          <button class="btn btn-primary btn-sm" onclick="postComment(${c.id})">Post</button>
        </div>
      </div>
    `;
    feed.appendChild(item);
  });

  // Show More button at the end of all the posts
  if (filteredCatches.length > state.visibleCatchesCount) {
    const showMoreBtn = document.createElement('button');
    showMoreBtn.className = 'btn show-more-posts-btn';
    showMoreBtn.innerText = 'Show More';
    showMoreBtn.onclick = () => {
      state.visibleCatchesCount += 10;
      renderCatchFeed();
    };
    feed.appendChild(showMoreBtn);
  }
}

// Interactive hashtag and search helper functions
function formatPostText(str) {
  if (!str) return '';
  const sanitized = sanitizeHTML(str);
  return sanitized
    .replace(/\n/g, '<br>')
    .replace(/#([a-zA-Z0-9_\u00C0-\u00FF]+)/g, (match, tag) => {
      return `<span class="hashtag-link" onclick="event.stopPropagation(); setFeedSearch('${match}')">${match}</span>`;
    });
}

window.handleFeedSearch = (val) => {
  state.feedSearchQuery = val;
  state.visibleCatchesCount = 10;
  renderCatchFeed();
};

window.clearFeedSearch = () => {
  state.feedSearchQuery = '';
  const searchInput = document.getElementById('feed-search');
  if (searchInput) searchInput.value = '';
  state.visibleCatchesCount = 10;
  renderCatchFeed();
};

window.setFeedSearch = (query) => {
  state.feedSearchQuery = query;
  const searchInput = document.getElementById('feed-search');
  if (searchInput) searchInput.value = query;
  state.visibleCatchesCount = 10;
  renderCatchFeed();
};

// Admin Pin/Unpin Post Function
window.togglePostText = (id) => {
  const textEl = document.getElementById('post-text-' + id);
  const btnEl = document.getElementById('show-more-post-' + id);
  if (textEl && btnEl) {
    if (textEl.classList.contains('collapsed-post-text')) {
      textEl.classList.remove('collapsed-post-text');
      btnEl.innerText = 'Show less';
    } else {
      textEl.classList.add('collapsed-post-text');
      btnEl.innerText = 'Show more';
    }
  }
};

window.togglePinCatch = (catchId) => {
  if (!isAdmin()) {
    return alert('Only admins can pin posts.');
  }

  const post = state.catches.find(c => c.id === catchId);
  if (!post) return;

  const newPinnedState = !post.isPinned;

  // Update local state immediately for snappy UI
  post.isPinned = newPinnedState;

  // Sync to Firebase
  if (typeof firebaseDB !== 'undefined') {
    firebaseDB.ref('catches/' + catchId).update({
      isPinned: newPinnedState
    })
      .then(() => console.log(`Post ${newPinnedState ? 'pinned' : 'unpinned'} in Firebase`))
      .catch(err => console.error('Error toggling pin:', err));
  }

  // Update localStorage backup
  localStorage.setItem('fishing_catches', JSON.stringify(state.catches));

  logModerationAction(newPinnedState ? 'Post Pinned' : 'Post Unpinned', `${newPinnedState ? 'Pinned' : 'Unpinned'} post #${catchId}`, String(catchId));

  // Re-render feed
  renderCatchFeed();
};

// Delete Post Function (Admin or Author)
window.deleteCatch = (catchId) => {
  if (!state.user) {
    return alert('You must be logged in to delete posts.');
  }

  const targetCatch = state.catches.find(c => c.id === catchId);
  if (!targetCatch) return;

  const authorId = targetCatch.authorId || targetCatch.userId;
  if (!isStaff() && state.user.id !== authorId) {
    return alert('You can only delete your own posts.');
  }

  if (!confirm('Are you sure you want to delete this post? This cannot be undone.')) {
    return;
  }

  // Remove from local state
  state.catches = state.catches.filter(c => c.id !== catchId);

  // Remove from Firebase
  if (typeof firebaseDB !== 'undefined') {
    firebaseDB.ref('catches/' + catchId).remove()
      .then(() => console.log('Post deleted from Firebase'))
      .catch(err => console.error('Error deleting post:', err));
  }

  // Update localStorage backup
  localStorage.setItem('fishing_catches', JSON.stringify(state.catches));

  if (isStaff() && state.user.id !== authorId) {
    logModerationAction('Post Deleted', `Deleted catch post #${catchId} by ${targetCatch.author || 'Unknown'}`, targetCatch.author || '');
  }

  // Re-render feed
  renderCatchFeed();
};

// ============================================
// Public Profile Logic
// ============================================

window.viewUserProfile = (userId) => {
  if (!userId) return;

  const renderProfile = (user) => {
    const modal = document.getElementById('public-profile-modal');
    const avatarEl = document.getElementById('public-profile-avatar');

    const viewedRole = getUserRole(user);
    document.getElementById('public-profile-name').textContent = user.name;
    if (viewedRole === 'admin') {
      document.getElementById('public-profile-badge').textContent = '🛡️ Admin';
      document.getElementById('public-profile-badge').style.background = 'rgba(255, 77, 77, 0.25)';
    } else if (viewedRole === 'moderator') {
      document.getElementById('public-profile-badge').textContent = '🛡️ Moderator';
      document.getElementById('public-profile-badge').style.background = 'rgba(168, 85, 247, 0.25)';
    } else {
      document.getElementById('public-profile-badge').textContent = (user.plan === 'pro') ? 'Pro Angler' : 'Member';
      document.getElementById('public-profile-badge').style.background = (user.plan === 'pro') ? 'var(--accent-primary)' : 'var(--glass)';
    }

    // Bio
    const bioEl = document.getElementById('public-profile-bio');
    if (bioEl) bioEl.textContent = user.bio || 'No bio yet.';

    // Avatar
    if (user.avatar && user.avatar.startsWith('data:image')) {
      avatarEl.innerHTML = '';
      avatarEl.style.backgroundImage = `url(${user.avatar})`;
      avatarEl.style.backgroundSize = 'cover';
      avatarEl.style.backgroundPosition = 'center';
      avatarEl.style.border = '2px solid var(--accent-primary)';
    } else if (user.isAdmin || (user.email && (user.email.includes('admin') || user.email.includes('support')))) {
      avatarEl.innerHTML = '';
      avatarEl.style.backgroundImage = 'url("assets/logo.png")';
      avatarEl.style.backgroundSize = '80%';
      avatarEl.style.backgroundPosition = 'center';
      avatarEl.style.backgroundRepeat = 'no-repeat';
      avatarEl.style.backgroundImage = 'url("assets/logo.png")';
      avatarEl.style.border = '2px solid var(--accent-warning)';
    } else {
      avatarEl.style.backgroundImage = 'none';
      avatarEl.innerHTML = (user.name || 'U').charAt(0).toUpperCase();
      avatarEl.style.border = '2px solid var(--accent-primary)';
    }

    const statusEl = document.getElementById('public-profile-status');
    if (user.active === false) {
      statusEl.textContent = 'Inactive';
      statusEl.style.color = 'var(--accent-danger)';
    } else {
      statusEl.textContent = 'Active';
      statusEl.style.color = 'var(--accent-success)';
    }

    if (user.joinDate) {
      document.getElementById('public-profile-joined').textContent = new Date(user.joinDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short' });
    } else {
      document.getElementById('public-profile-joined').textContent = 'N/A';
    }

    // Render Badges
    const badgesContainer = document.getElementById('public-profile-badges-container');
    const badgesFlex = document.getElementById('public-profile-badges');
    badgesFlex.innerHTML = '';
    
    if (user.badges && user.badges.length > 0) {
      badgesContainer.style.display = 'block';
      user.badges.forEach(badge => {
        const b = document.createElement('span');
        b.className = 'badge premium-badge';
        b.style.background = 'rgba(255, 171, 0, 0.15)';
        b.style.border = '1px solid rgba(255, 171, 0, 0.3)';
        b.style.color = 'var(--accent-warning)';
        b.textContent = badge;
        badgesFlex.appendChild(b);
      });
    } else {
      badgesContainer.style.display = 'none';
    }

    modal.classList.add('active');
  };

  // Try local state first
  let user = state.allUsers.find(u => u.id === userId);

  if (user) {
    renderProfile(user);
  } else if (firebaseDB) {
    // Fetch directly from Firebase (e.g. user not yet in local allUsers cache)
    firebaseDB.ref('users/' + userId).once('value').then(snap => {
      const fbUser = snap.val();
      if (fbUser) {
        renderProfile(fbUser);
      } else {
        // Fallback: build minimal profile from catches
        const userCatches = state.catches.filter(c => c.userId === userId);
        if (userCatches.length > 0) {
          renderProfile({ name: userCatches[0].userName || userCatches[0].author, plan: 'free', bio: '', joinDate: null });
        } else {
          alert('User profile not found.');
        }
      }
    }).catch(() => alert('Could not load user profile.'));
  } else {
    alert('User profile not found.');
  }
};


window.closePublicProfileModal = () => {
  document.getElementById('public-profile-modal').classList.remove('active');
};

// ============================================
// Filter UI Logic
// ============================================

window.applyAndCloseFilters = () => {
  applyFilters();
  closeFilterPanel();
};

// ============================================
// Fishing Mode Toggle Logic
// ============================================
let freshwaterMarkerGroup = null;

window.toggleFishingMode = () => {
  const toggle = document.getElementById('fishing-mode-toggle');
  const seaLabel = document.getElementById('mode-label-sea');
  const freshwaterLabel = document.getElementById('mode-label-freshwater');

  if (toggle.checked) {
    state.fishingMode = 'freshwater';
    seaLabel.classList.remove('active');
    freshwaterLabel.classList.add('active');
  } else {
    state.fishingMode = 'sea';
    seaLabel.classList.add('active');
    freshwaterLabel.classList.remove('active');
  }

  updateMapForFishingMode();
};

function updateMapForFishingMode() {
  if (!state.map) return;

  const seaFilterBtn = document.getElementById('filter-toggle-btn');
  const seaFilterSidebar = document.getElementById('filter-sidebar');
  const fwFilterSidebar = document.getElementById('freshwater-filter-sidebar');
  const sidebar = document.querySelector('.sidebar');

  if (state.fishingMode === 'sea') {
    // Show tidal stations sidebar
    if (sidebar) sidebar.style.display = '';
    // Restore grid layout with sidebar
    const appContainer = document.querySelector('.app-container');
    // Only apply desktop grid on larger screens, let CSS handle mobile
    if (appContainer) {
      if (window.innerWidth > 900) {
        appContainer.style.gridTemplateColumns = '400px 1fr';
      } else {
        appContainer.style.gridTemplateColumns = '';  // Remove inline style, use CSS
      }
    }
    // Trigger map resize after grid change
    setTimeout(() => state.map.invalidateSize(), 100);

    // Show sea fishing markers (Respect filters)
    applyFilters(false);

    // Hide freshwater markers
    if (freshwaterMarkerGroup) state.map.removeLayer(freshwaterMarkerGroup);
    if (freshwaterParksGroup) state.map.removeLayer(freshwaterParksGroup);
    if (freshwaterRampsGroup) state.map.removeLayer(freshwaterRampsGroup);
    if (freshwaterPiersGroup) state.map.removeLayer(freshwaterPiersGroup);

    // Toggle filter button to sea filters
    if (seaFilterBtn) {
      seaFilterBtn.onclick = () => toggleFilterPanel();
      updateFilterButton('sea');
    }
    if (fwFilterSidebar) fwFilterSidebar.style.display = 'none';
  } else {
    // Hide tidal stations sidebar in freshwater mode
    if (sidebar) sidebar.style.display = 'none';
    // Make map full width when sidebar is hidden
    const appContainer = document.querySelector('.app-container');
    if (appContainer) appContainer.style.gridTemplateColumns = '1fr';
    // Trigger map resize to fill new width
    setTimeout(() => state.map.invalidateSize(), 100);

    // Hide sea fishing markers
    Object.values(state.markers).forEach(m => state.map.removeLayer(m));
    if (state.pierMarkers) state.map.removeLayer(state.pierMarkers);
    if (state.rampMarkers) state.map.removeLayer(state.rampMarkers);
    if (state.harbourMarkers) state.map.removeLayer(state.harbourMarkers);

    // Show freshwater markers (Respect filters)
    applyFreshwaterFilters(false);

    // Toggle filter button to freshwater filters
    if (seaFilterBtn) {
      seaFilterBtn.onclick = () => toggleFreshwaterFilterPanel();
      updateFilterButton('freshwater');
    }
    if (fwFilterSidebar) fwFilterSidebar.style.display = '';
    if (seaFilterSidebar) seaFilterSidebar.classList.remove('open');
  }
}

function renderFreshwaterSpots() {
  if (!state.map) return;

  // Create layer group if not exists
  if (!freshwaterMarkerGroup) {
    freshwaterMarkerGroup = L.layerGroup();
  } else {
    freshwaterMarkerGroup.clearLayers();
  }

  const customSpots = (adminLocations.freshwater && adminLocations.freshwater.spots) || [];
  const allSpots = [...FRESHWATER_SPOTS, ...customSpots];

  allSpots.filter(s => (s.country || 'IE') === state.currentRegion).forEach(spot => {
    const icon = L.divIcon({
      className: 'freshwater-marker',
      html: '<div style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:1.3rem;">🐟</div>',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });

    const speciesList = Array.isArray(spot.species)
      ? spot.species.join(', ')
      : (spot.species || 'Various');

    const popupContent = `
      <div class="freshwater-popup">
        <h3>${spot.name}</h3>
        <p><strong>Type:</strong> ${spot.type || 'Fishing Spot'}</p>
        <p><strong>Species:</strong> ${speciesList}</p>
        ${spot.notes || spot.description ? `<p><em>${spot.notes || spot.description}</em></p>` : ''}
        ${spot.licenseRequired
        ? `<a href="${spot.licenseUrl || '#'}" target="_blank" class="license-btn">🎫 ${spot.licenseType || 'State License'} - Get Info</a>`
        : '<span class="no-license">✅ No State License Required</span>'
      }
        <a href="https://www.google.com/maps/dir/?api=1&destination=${spot.lat},${spot.lng || spot.lon}" target="_blank" class="directions-btn">📍 Get Directions</a>
      </div>
    `;

    const marker = L.marker([spot.lat, spot.lng || spot.lon], { icon })
      .bindPopup(popupContent);

    freshwaterMarkerGroup.addLayer(marker);
  });

  // Don't add to map yet - controlled by applyFreshwaterFilters()
}

// Layer groups for freshwater amenities
let freshwaterParksGroup = null;
let freshwaterRampsGroup = null;
let freshwaterPiersGroup = null;

function renderFreshwaterParks() {
  if (!state.map) return;

  if (!freshwaterParksGroup) {
    freshwaterParksGroup = L.layerGroup();
  } else {
    freshwaterParksGroup.clearLayers();
  }

  const customParks = (adminLocations.freshwater && adminLocations.freshwater.parks) || [];
  const allParks = [...FRESHWATER_PARKS, ...customParks];

  allParks.filter(p => (p.country || 'IE') === state.currentRegion).forEach(park => {
    const icon = L.divIcon({
      className: 'freshwater-park-marker',
      html: '<div style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:1.3rem;">🏞️</div>',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });

    const speciesList = Array.isArray(park.species)
      ? park.species.join(', ')
      : (park.species || 'Various');

    const popupContent = `
      <div class="freshwater-popup">
        <h3>🏕️ ${park.name}</h3>
        <p><strong>County:</strong> ${park.county || 'Ireland'}</p>
        <p><strong>Species:</strong> ${speciesList}</p>
        ${park.notes || park.description ? `<p><em>${park.notes || park.description}</em></p>` : ''}
        ${park.website ? `<a href="${park.website}" target="_blank" class="license-btn">🌐 Visit Website</a>` : ''}
        <a href="https://www.google.com/maps/dir/?api=1&destination=${park.lat},${park.lng || park.lon}" target="_blank" class="directions-btn">📍 Get Directions</a>
      </div>
    `;

    const marker = L.marker([park.lat, park.lng || park.lon], { icon })
      .bindPopup(popupContent);

    freshwaterParksGroup.addLayer(marker);
  });

  // Don't add to map yet - controlled by applyFreshwaterFilters()
}

function renderFreshwaterRamps() {
  if (!state.map) return;

  if (!freshwaterRampsGroup) {
    freshwaterRampsGroup = L.layerGroup();
  } else {
    freshwaterRampsGroup.clearLayers();
  }

  const customRamps = (adminLocations.freshwater && adminLocations.freshwater.ramps) || [];
  const allRamps = [...FRESHWATER_RAMPS, ...customRamps];

  allRamps.filter(r => (r.country || 'IE') === state.currentRegion).forEach(ramp => {
    const icon = L.divIcon({
      className: 'freshwater-ramp-marker',
      html: '<div style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:1.3rem;">🚤</div>',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });

    const popupContent = `
      <div class="freshwater-popup">
        <h3>🚤 ${ramp.name}</h3>
        <p><strong>Waterway:</strong> ${ramp.waterway || 'Freshwater'}</p>
        <p><strong>Type:</strong> ${ramp.type || 'Boat Ramp'}</p>
        ${ramp.notes || ramp.description ? `<p><em>${ramp.notes || ramp.description}</em></p>` : ''}
        <a href="https://www.google.com/maps/dir/?api=1&destination=${ramp.lat},${ramp.lng || ramp.lon}" target="_blank" class="directions-btn">📍 Get Directions</a>
      </div>
    `;

    const marker = L.marker([ramp.lat, ramp.lng || ramp.lon], { icon })
      .bindPopup(popupContent);

    freshwaterRampsGroup.addLayer(marker);
  });

  // Don't add to map yet - controlled by applyFreshwaterFilters()
}

function renderFreshwaterPiers() {
  if (!state.map) return;

  if (!freshwaterPiersGroup) {
    freshwaterPiersGroup = L.layerGroup();
  } else {
    freshwaterPiersGroup.clearLayers();
  }

  const customPiers = (adminLocations.freshwater && adminLocations.freshwater.piers) || [];
  const allPiers = [...FRESHWATER_PIERS, ...customPiers];

  allPiers.filter(p => (p.country || 'IE') === state.currentRegion).forEach(pier => {
    const icon = L.divIcon({
      className: 'freshwater-pier-marker',
      html: '<div style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:1.3rem;">🎣</div>',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });

    const accessibleBadge = pier.accessible ? '♿ Wheelchair Accessible' : '';
    const popupContent = `
      <div class="freshwater-popup">
        <h3>🎣 ${pier.name}</h3>
        <p><strong>Waterway:</strong> ${pier.waterway || 'Freshwater'}</p>
        ${accessibleBadge ? `<p class="accessible-badge">♿ Wheelchair Accessible</p>` : ''}
        ${pier.notes || pier.description ? `<p><em>${pier.notes || pier.description}</em></p>` : ''}
        <a href="https://www.google.com/maps/dir/?api=1&destination=${pier.lat},${pier.lng || pier.lon}" target="_blank" class="directions-btn">📍 Get Directions</a>
      </div>
    `;

    const marker = L.marker([pier.lat, pier.lng || pier.lon], { icon })
      .bindPopup(popupContent);

    freshwaterPiersGroup.addLayer(marker);
  });

  // Don't add to map yet - controlled by applyFreshwaterFilters()
}

/* ============================================   Solunar Activity & Peak Feeding Times Engine   ============================================ */
function calculateMoonState(date) {
  // Base new moon reference date: January 6, 2000 at 18:14 UTC
  const baseNewMoon = new Date(Date.UTC(2000, 0, 6, 18, 14, 0));
  const diffMs = date.getTime() - baseNewMoon.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  const cycle = 29.530588853;
  const rawAge = (diffDays % cycle + cycle) % cycle;

  let phaseName = "";
  let illumination = 0;
  let phaseKey = "";

  if (rawAge < 1.38 || rawAge > 28.15) {
    phaseName = "New Moon";
    illumination = 0;
    phaseKey = "new";
  } else if (rawAge < 6.0) {
    phaseName = "Waxing Crescent";
    illumination = (rawAge / 14.76) * 100;
    phaseKey = "waxing-crescent";
  } else if (rawAge < 8.76) {
    phaseName = "First Quarter";
    illumination = 50;
    phaseKey = "first-quarter";
  } else if (rawAge < 13.38) {
    phaseName = "Waxing Gibbous";
    illumination = (rawAge / 14.76) * 100;
    phaseKey = "waxing-gibbous";
  } else if (rawAge < 16.15) {
    phaseName = "Full Moon";
    illumination = 100;
    phaseKey = "full";
  } else if (rawAge < 20.77) {
    phaseName = "Waning Gibbous";
    illumination = ((29.53 - rawAge) / 14.76) * 100;
    phaseKey = "waning-gibbous";
  } else if (rawAge < 23.53) {
    phaseName = "Last Quarter";
    illumination = 50;
    phaseKey = "last-quarter";
  } else {
    phaseName = "Waning Crescent";
    illumination = ((29.53 - rawAge) / 14.76) * 100;
    phaseKey = "waning-crescent";
  }

  return {
    age: rawAge,
    phaseName,
    illumination: Math.round(illumination),
    phaseKey
  };
}

function getMoonSVG(phaseKey, illumination) {
  let shadowPath = "";
  if (phaseKey === "new") {
    shadowPath = `<circle cx="24" cy="24" r="20" class="moon-shadow" />`;
  } else if (phaseKey === "full") {
    shadowPath = "";
  } else if (phaseKey === "first-quarter") {
    shadowPath = `<path d="M 24 4 A 20 20 0 0 0 24 44 Z" class="moon-shadow" />`;
  } else if (phaseKey === "last-quarter") {
    shadowPath = `<path d="M 24 4 A 20 20 0 0 1 24 44 Z" class="moon-shadow" />`;
  } else if (phaseKey === "waxing-crescent") {
    const x = 24 - 20 * (1 - (illumination / 50));
    shadowPath = `<path d="M 24 4 A 20 20 0 0 0 24 44 A ${Math.max(1, Math.abs(x))} 20 0 0 1 24 4 Z" class="moon-shadow" />`;
  } else if (phaseKey === "waning-crescent") {
    const x = 24 + 20 * (1 - (illumination / 50));
    shadowPath = `<path d="M 24 4 A 20 20 0 0 1 24 44 A ${Math.max(1, Math.abs(x))} 20 0 0 0 24 4 Z" class="moon-shadow" />`;
  } else if (phaseKey === "waxing-gibbous") {
    const x = 24 - 20 * ((illumination - 50) / 50);
    shadowPath = `<path d="M 24 4 A 20 20 0 0 0 24 44 A ${Math.max(1, Math.abs(x))} 20 0 0 0 24 4 Z" class="moon-shadow" />`;
  } else if (phaseKey === "waning-gibbous") {
    const x = 24 + 20 * ((illumination - 50) / 50);
    shadowPath = `<path d="M 24 4 A 20 20 0 0 1 24 44 A ${Math.max(1, Math.abs(x))} 20 0 0 1 24 4 Z" class="moon-shadow" />`;
  }

  return `
    <svg viewBox="0 0 48 48" class="moon-svg">
      <circle cx="24" cy="24" r="20" class="moon-light" />
      ${shadowPath}
    </svg>
  `;
}

function parseTimeToDecimal(isoString) {
  if (!isoString) return null;
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return null;
  return d.getHours() + d.getMinutes() / 60;
}

function formatDecimalTimeWindow(start, end) {
  const toHourMin = (val) => {
    const h = Math.floor(val);
    const m = Math.floor((val - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };
  return `${toHourMin(start)} - ${toHourMin(end)}`;
}

function renderSolunarCard() {
  const container = document.getElementById('solunar-display');
  if (!container || !state.selectedStation) return;

  const station = state.selectedStation;
  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + (state.forecastOffset || 0));

  // 1. Calculate moon cycle
  const moon = calculateMoonState(targetDate);

  // 2. Base Activity Level (Full moon & New moon = highest score)
  const distToExtreme = Math.min(moon.age, 29.53059 - moon.age, Math.abs(moon.age - 14.76));
  let baseScore = 50 + 45 * (1 - (distToExtreme / 7.38));
  baseScore = Math.max(15, Math.min(99, Math.round(baseScore)));

  let ratingName = "Poor";
  let dialColor = "#ff4d4d";
  if (baseScore >= 80) {
    ratingName = "Peak";
    dialColor = "#00ff88";
  } else if (baseScore >= 60) {
    ratingName = "Good";
    dialColor = "#00d4ff";
  } else if (baseScore >= 40) {
    ratingName = "Fair";
    dialColor = "#ffaa44";
  }

  // 3. Moon overhead transit hour
  const transitHour = ((moon.age / 29.53059) * 24) % 24;
  let overheadHour = (12 + transitHour) % 24;
  let underfootHour = (overheadHour + 12) % 24;
  let moonriseHour = (overheadHour - 6.2 + 24) % 24;
  let moonsetHour = (overheadHour + 6.2) % 24;

  // 4. Sunrise / Sunset Decimal Time
  let sunriseHour = 6.0;
  let sunsetHour = 18.0;
  const weatherData = state.currentWeatherDaily;
  if (weatherData && weatherData.sunrise && weatherData.sunset) {
    const idx = state.forecastOffset;
    if (idx >= 0 && idx < weatherData.time.length) {
      const parsedSunrise = parseTimeToDecimal(weatherData.sunrise[idx]);
      const parsedSunset = parseTimeToDecimal(weatherData.sunset[idx]);
      if (parsedSunrise !== null) sunriseHour = parsedSunrise;
      if (parsedSunset !== null) sunsetHour = parsedSunset;
    }
  } else {
    const month = targetDate.getMonth();
    if (month >= 4 && month <= 8) {
      sunriseHour = 5.0;
      sunsetHour = 21.5;
    } else if (month <= 1 || month >= 10) {
      sunriseHour = 8.25;
      sunsetHour = 16.5;
    } else {
      sunriseHour = 6.5;
      sunsetHour = 19.5;
    }
  }

  // 5. High Tide Decimal Times for Overlap
  const dayStart = new Date(targetDate);
  dayStart.setHours(0, 0, 0, 0);
  const dayExtremes = [];
  const step = 15 * 60 * 1000;
  const tStart = dayStart.getTime();
  const tEnd = tStart + 24 * 60 * 60 * 1000;

  let prevLvl = calculateTideLevel(new Date(tStart - step), station).level;
  let currLvl = calculateTideLevel(new Date(tStart), station).level;

  for (let t = tStart + step; t <= tEnd; t += step) {
    const nextLvl = calculateTideLevel(new Date(t), station).level;
    if (currLvl > prevLvl && currLvl > nextLvl) dayExtremes.push({ type: 'High', time: t, level: currLvl });
    else if (currLvl < prevLvl && currLvl < nextLvl) dayExtremes.push({ type: 'Low', time: t, level: currLvl });
    prevLvl = currLvl;
    currLvl = nextLvl;
  }

  const highTideHours = dayExtremes
    .filter(e => e.type === 'High')
    .map(e => {
      const d = new Date(e.time);
      return d.getHours() + d.getMinutes() / 60;
    });

  // 6. Define timelines
  const slots = [
    {
      title: "Major Overhead",
      desc: "Peak lunar alignment overhead",
      icon: "🌟",
      start: (overheadHour - 1 + 24) % 24,
      end: (overheadHour + 1) % 24
    },
    {
      title: "Major Underfoot",
      desc: "Peak lunar alignment underfoot",
      icon: "🌟",
      start: (underfootHour - 1 + 24) % 24,
      end: (underfootHour + 1) % 24
    },
    {
      title: "Minor Moonrise",
      desc: "Moderate activity at moonrise",
      icon: "🌘",
      start: (moonriseHour - 0.5 + 24) % 24,
      end: (moonriseHour + 0.5) % 24
    },
    {
      title: "Minor Moonset",
      desc: "Moderate activity at moonset",
      icon: "🌘",
      start: (moonsetHour - 0.5 + 24) % 24,
      end: (moonsetHour + 0.5) % 24
    }
  ];

  const isDecimalInWindow = (val, start, end) => {
    if (start <= end) return val >= start && val <= end;
    return val >= start || val <= end;
  };

  const now = new Date();
  const currentDecimalHour = now.getHours() + now.getMinutes() / 60;
  const isToday = targetDate.toDateString() === now.toDateString();

  let hasPeakTideOverlap = false;
  let hasPeakSunOverlap = false;

  const renderedSlots = slots.map(slot => {
    const isActiveNow = isToday && isDecimalInWindow(currentDecimalHour, slot.start, slot.end);
    const hasSunrise = isDecimalInWindow(sunriseHour, slot.start, slot.end);
    const hasSunset = isDecimalInWindow(sunsetHour, slot.start, slot.end);
    const matchingTide = highTideHours.find(tide => isDecimalInWindow(tide, slot.start, slot.end));

    if (matchingTide) hasPeakTideOverlap = true;
    if (hasSunrise || hasSunset) hasPeakSunOverlap = true;

    let badgesHtml = "";
    if (isActiveNow) badgesHtml += `<span class="overlap-badge active-indicator">Active Now</span>`;
    if (hasSunrise) badgesHtml += `<span class="overlap-badge sunrise">🌅 Sunrise Peak</span>`;
    if (hasSunset) badgesHtml += `<span class="overlap-badge sunset">🌇 Sunset Peak</span>`;
    if (matchingTide) badgesHtml += `<span class="overlap-badge tide">🌊 Tide Peak</span>`;

    return `
      <div class="feeding-slot ${isActiveNow ? 'active-now' : ''}">
        <div class="feeding-slot-type">
          <span class="feeding-icon">${slot.icon}</span>
          <div class="feeding-label">
            <span class="feeding-label-title">${slot.title}</span>
            <span class="feeding-label-desc">${slot.desc}</span>
          </div>
        </div>
        <div class="feeding-slot-time">
          <span class="feeding-time-range">${formatDecimalTimeWindow(slot.start, slot.end)}</span>
          <div class="overlap-badges">${badgesHtml}</div>
        </div>
      </div>
    `;
  }).join('');

  // 7. Dynamic Fishing Tip
  const dayTextStr = isToday ? "today" : "on this day";
  let tipText = `Standard feeding conditions ${dayTextStr}. Target feeding windows around moving tides.`;
  if (baseScore >= 80) {
    if (hasPeakTideOverlap && hasPeakSunOverlap) {
      tipText = `🔥 EXTREME SOLUNAR ALIGNMENT ${dayTextStr}! Feeding windows overlap with sunset/sunrise AND high tide. Fish will be in a massive feeding frenzy.`;
    } else if (hasPeakTideOverlap) {
      tipText = "🌊 Peak feeding levels expected as moon overhead/underfoot transit aligns directly with high tide! Focus effort during the Tide Peak window.";
    } else {
      tipText = `🌅 Strong feeding indices ${dayTextStr}. Sunrise and sunset windows are highly active. Perfect for spinning and lure fishing.`;
    }
  } else if (baseScore >= 50) {
    tipText = "Moderate activity predicted. Best action is expected around moon transits overlapping tide changes.";
  } else {
    tipText = "Neap tide and quarter moon cycle indicates slower overall bite. Try fishing deeper drop-offs or use highly scented natural baits.";
  }

  const dialDeg = (baseScore / 100) * 360;
  const timelineTitle = isToday ? "Feeding Windows Today" : `Feeding Windows (${targetDate.toLocaleDateString('en-IE', { weekday: 'short', day: 'numeric', month: 'short' })})`;

  container.innerHTML = `
    <div class="solunar-header-stats">
      <div class="moon-phase-visualizer" title="Moon Phase: ${moon.phaseName}">
        ${getMoonSVG(moon.phaseKey, moon.illumination)}
      </div>
      <div class="moon-phase-info">
        <span class="moon-phase-name">${moon.phaseName}</span>
        <span class="moon-phase-ill">${moon.illumination}% Illumination</span>
        <span class="moon-phase-age">Moon Age: ${moon.age.toFixed(1)}d</span>
      </div>
      <div class="solunar-dial-wrapper">
        <div class="solunar-dial-bg" style="--dial-color: ${dialColor}; --dial-deg: ${dialDeg}deg;">
          <div class="solunar-dial-inner">
            <span class="solunar-dial-percent">${baseScore}%</span>
            <span class="solunar-dial-rating">${ratingName}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="feeding-timeline">
      <div class="feeding-timeline-title">${timelineTitle}</div>
      ${renderedSlots}
    </div>

    <div class="solunar-tip-box">
      <span class="solunar-tip-icon">💡</span>
      <span class="solunar-tip-text">${tipText}</span>
    </div>
  `;
}

function checkIfStationActiveNow(station, targetDate = new Date()) {
  const moon = calculateMoonState(targetDate);
  const transitHour = ((moon.age / 29.53059) * 24) % 24;
  let overheadHour = (12 + transitHour) % 24;
  let underfootHour = (overheadHour + 12) % 24;
  let moonriseHour = (overheadHour - 6.2 + 24) % 24;
  let moonsetHour = (overheadHour + 6.2) % 24;

  const currentHour = targetDate.getHours() + targetDate.getMinutes() / 60;
  const isDecimalInWindow = (val, start, end) => {
    if (start <= end) return val >= start && val <= end;
    return val >= start || val <= end;
  };

  if (isDecimalInWindow(currentHour, (overheadHour - 1 + 24) % 24, (overheadHour + 1) % 24)) return "Major Overhead";
  if (isDecimalInWindow(currentHour, (underfootHour - 1 + 24) % 24, (underfootHour + 1) % 24)) return "Major Underfoot";
  if (isDecimalInWindow(currentHour, (moonriseHour - 0.5 + 24) % 24, (moonriseHour + 0.5) % 24)) return "Minor Moonrise";
  if (isDecimalInWindow(currentHour, (moonsetHour - 0.5 + 24) % 24, (moonsetHour + 0.5) % 24)) return "Minor Moonset";

  return null;
}

function renderLiveHotspotsPanel() {
  const container = document.getElementById('live-hotspots-container');
  if (!container) return;

  const regionStations = CONFIG.stations.filter(s => s.country === state.currentRegion);
  const activeHotspots = [];

  regionStations.forEach(station => {
    const activeWindow = checkIfStationActiveNow(station);
    if (activeWindow) {
      // Calculate high tides of today
      const dayStart = new Date();
      dayStart.setHours(0, 0, 0, 0);
      const dayExtremes = [];
      const step = 15 * 60 * 1000;
      const tStart = dayStart.getTime();
      const tEnd = tStart + 24 * 60 * 60 * 1000;

      let prevLvl = calculateTideLevel(new Date(tStart - step), station).level;
      let currLvl = calculateTideLevel(new Date(tStart), station).level;

      for (let t = tStart + step; t <= tEnd; t += step) {
        const nextLvl = calculateTideLevel(new Date(t), station).level;
        if (currLvl > prevLvl && currLvl > nextLvl) dayExtremes.push({ type: 'High', time: t });
        prevLvl = currLvl;
        currLvl = nextLvl;
      }

      const currentHourDecimal = new Date().getHours() + new Date().getMinutes() / 60;
      const hasTidePeak = dayExtremes.some(e => {
        const d = new Date(e.time);
        const tideHourDecimal = d.getHours() + d.getMinutes() / 60;
        return Math.abs(currentHourDecimal - tideHourDecimal) <= 1.5;
      });

      activeHotspots.push({
        station,
        activeWindow,
        hasTidePeak
      });
    }
  });

  if (activeHotspots.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding:16px; font-size:0.75rem; text-align:center;">
        <div class="empty-state-icon">🌊</div>
        <p>No stations currently in active feeding windows. Try checking incoming tides!</p>
      </div>
    `;
    return;
  }

  const rowsHtml = activeHotspots.slice(0, 4).map(item => {
    const s = item.station;
    return `
      <div class="hotspot-row" onclick="selectLiveHotspot('${s.id}')">
        <div class="hotspot-info">
          <div class="hotspot-name">${s.name}</div>
          <div class="hotspot-meta">
            <span>📍 ${s.region || 'Coast'}</span>
            ${item.hasTidePeak ? '<span style="color:#00ff88; font-weight:700;">🌊 Tide Peak</span>' : ''}
          </div>
        </div>
        <div class="hotspot-badge">${item.activeWindow}</div>
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="live-hotspots-list">
      ${rowsHtml}
    </div>
  `;
}

window.selectLiveHotspot = (stationId) => {
  const station = CONFIG.stations.find(s => s.id === stationId);
  if (station) {
    selectStation(station);
  }
};

// Freshwater filter functions
window.toggleFreshwaterFilterPanel = () => {
  const sidebar = document.getElementById('freshwater-filter-sidebar');
  const overlay = document.getElementById('freshwater-filter-overlay');
  if (sidebar && overlay) {
    const isOpen = sidebar.classList.contains('open');
    if (isOpen) {
      applyFreshwaterFilters();
    } else {
      sidebar.classList.add('open');
      overlay.classList.add('active');
      updateFilterButton('confirm');
    }
  }
};

window.closeFreshwaterFilterPanel = () => {
  const sidebar = document.getElementById('freshwater-filter-sidebar');
  const overlay = document.getElementById('freshwater-filter-overlay');
  if (sidebar) sidebar.classList.remove('open');
  if (overlay) overlay.classList.remove('active');
  updateFilterButton('freshwater');
};

window.applyFreshwaterFilters = (closePanel = true) => {
  if (closePanel) {
    closeFreshwaterFilterPanel();
  }
  const showSpots = document.getElementById('filter-fw-spots')?.checked ?? true;
  const showParks = document.getElementById('filter-fw-parks')?.checked ?? true;
  const showRamps = document.getElementById('filter-fw-ramps')?.checked ?? true;
  const showPiers = document.getElementById('filter-fw-piers')?.checked ?? true;
  const showShops = document.getElementById('filter-fw-shops')?.checked ?? true;

  // Toggle layer visibility
  if (freshwaterMarkerGroup) {
    if (showSpots) state.map.addLayer(freshwaterMarkerGroup);
    else state.map.removeLayer(freshwaterMarkerGroup);
  }
  if (freshwaterParksGroup) {
    if (showParks) state.map.addLayer(freshwaterParksGroup);
    else state.map.removeLayer(freshwaterParksGroup);
  }
  if (freshwaterRampsGroup) {
    if (showRamps) state.map.addLayer(freshwaterRampsGroup);
    else state.map.removeLayer(freshwaterRampsGroup);
  }
  if (freshwaterPiersGroup) {
    if (showPiers) state.map.addLayer(freshwaterPiersGroup);
    else state.map.removeLayer(freshwaterPiersGroup);
  }
  if (state.shopMarkers) {
    if (showShops) state.map.addLayer(state.shopMarkers);
    else state.map.removeLayer(state.shopMarkers);
  }

  if (closePanel) closeFreshwaterFilterPanel();
};

window.toggleComments = (id) => {
  const el = document.getElementById(`comments-${id}`);
  if (el) el.classList.toggle('active');
};

window.handleCommentKey = (e, id) => {
  if (e.key === 'Enter') postComment(id);
};

window.postComment = (id) => {
  if (!state.user) return openPremiumModal();

  const input = document.getElementById(`input-${id}`);
  const text = input.value.trim();
  if (!text) return;

  const targetCatch = state.catches.find(c => c.id === id);
  if (targetCatch) {
    if (!targetCatch.comments) targetCatch.comments = [];
    targetCatch.comments.push({
      author: state.user.name,
      authorId: state.user.id,
      text: text,
      date: new Date().toLocaleDateString('en-GB')
    });

    // Sync to Firebase for cross-device visibility
    updateCatchInFirebase(id, { comments: targetCatch.comments });

    // Also save to localStorage as backup
    localStorage.setItem('fishing_catches', JSON.stringify(state.catches));

    input.value = '';
    renderCatchFeed();

    // Re-open comments for this item so user sees their comment
    setTimeout(() => {
      const commentsSection = document.getElementById(`comments-${id}`);
      if (commentsSection) commentsSection.classList.add('active');
    }, 50);
  }
};


// ============================================
// Comment Moderation Functions
// ============================================

// Delete Comment (Admin or Moderator)
window.deleteComment = (catchId, commentIndex) => {
  if (!isStaff()) {
    return alert('Only admins and moderators can delete comments.');
  }

  if (!confirm('Delete this comment? This cannot be undone.')) {
    return;
  }

  const targetCatch = state.catches.find(c => c.id === catchId);
  if (targetCatch && targetCatch.comments) {
    // Remove comment from array
    targetCatch.comments.splice(commentIndex, 1);

    // Update Firebase
    updateCatchInFirebase(catchId, { comments: targetCatch.comments });

    // Update local storage
    localStorage.setItem('fishing_catches', JSON.stringify(state.catches));

    logModerationAction('Comment Deleted', `Deleted comment on post #${catchId}`, String(catchId));

    // Re-render feed
    renderCatchFeed();

    // Re-open comments section
    setTimeout(() => {
      const commentsSection = document.getElementById(`comments-${catchId}`);
      if (commentsSection) commentsSection.classList.add('active');
    }, 50);
  }
};

// Report Comment
let currentReportContext = null;

window.reportComment = (catchId, commentIndex, commentText, commentAuthor, commentAuthorId) => {
  if (!state.user) {
    return openAuthModal();
  }

  const targetCatch = state.catches.find(c => c.id === catchId);
  if (!targetCatch || !targetCatch.comments || !targetCatch.comments[commentIndex]) {
    return alert('Comment not found.');
  }

  // Store context for submission
  currentReportContext = {
    catchId,
    commentIndex,
    commentText,
    commentAuthor,
    commentAuthorId
  };

  // Display comment in modal
  document.getElementById('report-comment-text').textContent = `"${commentText}" - ${commentAuthor}`;

  // Reset form
  document.getElementById('report-reason').value = 'spam';
  document.getElementById('report-details').value = '';

  // Show modal
  document.getElementById('report-comment-modal').classList.add('active');
};

window.closeReportModal = () => {
  document.getElementById('report-comment-modal').classList.remove('active');
  currentReportContext = null;
};

window.submitReport = () => {
  if (!currentReportContext) return;

  const reason = document.getElementById('report-reason').value;
  const details = document.getElementById('report-details').value.trim();

  const report = {
    id: 'report_' + Date.now(),
    catchId: currentReportContext.catchId,
    commentIndex: currentReportContext.commentIndex,
    commentText: currentReportContext.commentText,
    commentAuthor: currentReportContext.commentAuthor,
    commentAuthorId: currentReportContext.commentAuthorId,
    reportedBy: state.user.name,
    reportedById: state.user.id,
    reportReason: reason,
    reportDetails: details,
    reportDate: Date.now(),
    status: 'pending'
  };

  // Save to Firebase
  if (firebaseDB) {
    firebaseDB.ref('reportedComments/' + report.id).set(report)
      .then(() => {
        alert('Comment reported. Our team will review it shortly.');
        closeReportModal();
      })
      .catch(err => {
        console.error('Error reporting comment:', err);
        alert('Failed to submit report. Please try again.');
      });
  } else {
    // Fallback to localStorage
    const reports = JSON.parse(localStorage.getItem('reported_comments') || '[]');
    reports.push(report);
    localStorage.setItem('reported_comments', JSON.stringify(reports));
    alert('Comment reported. Our team will review it shortly.');
    closeReportModal();
  }
};

// ============================================
// Report Post
// ============================================
let currentPostReportContext = null;

window.reportPost = (catchId) => {
  if (!state.user) {
    return openAuthModal();
  }

  const targetCatch = state.catches.find(c => c.id === catchId);
  if (!targetCatch) {
    return alert('Post not found.');
  }

  // Store context for submission
  currentPostReportContext = {
    catchId,
    postText: targetCatch.details || targetCatch.species,
    postAuthor: targetCatch.author || targetCatch.userName || 'Unknown',
    postAuthorId: targetCatch.authorId || targetCatch.userId || ''
  };

  // Display summary in modal
  const postDisplay = (targetCatch.species || 'Post') + (targetCatch.details ? ` - ${targetCatch.details}` : '');
  const limitedDisplay = postDisplay.length > 50 ? postDisplay.substring(0, 50) + '...' : postDisplay;
  document.getElementById('report-post-text').textContent = `"${limitedDisplay}" - ${currentPostReportContext.postAuthor}`;

  // Reset form
  document.getElementById('report-post-reason').value = 'spam';
  document.getElementById('report-post-details').value = '';

  // Show modal
  document.getElementById('report-post-modal').classList.add('active');
};

window.closeReportPostModal = () => {
  document.getElementById('report-post-modal').classList.remove('active');
  currentPostReportContext = null;
};

window.submitPostReport = () => {
  if (!currentPostReportContext) return;

  const reason = document.getElementById('report-post-reason').value;
  const details = document.getElementById('report-post-details').value.trim();

  const report = {
    id: 'report_' + Date.now(),
    type: 'post',
    catchId: currentPostReportContext.catchId,
    postText: currentPostReportContext.postText,
    postAuthor: currentPostReportContext.postAuthor,
    postAuthorId: currentPostReportContext.postAuthorId,
    reportedBy: state.user.name,
    reportedById: state.user.id,
    reportReason: reason,
    reportDetails: details,
    reportDate: Date.now(),
    status: 'pending'
  };

  // Save to unified reportedComments endpoint
  if (firebaseDB) {
    firebaseDB.ref('reportedComments/' + report.id).set(report)
      .then(() => {
        alert('Post reported. Our team will review it shortly.');
        closeReportPostModal();
      })
      .catch(err => {
        console.error('Error reporting post:', err);
        alert('Failed to submit report. Please try again.');
      });
  } else {
    // Fallback to localStorage
    const reports = JSON.parse(localStorage.getItem('reported_comments') || '[]');
    reports.push(report);
    localStorage.setItem('reported_comments', JSON.stringify(reports));
    alert('Post reported. Our team will review it shortly.');
    closeReportPostModal();
  }
};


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
// Auth & Subscription Logic
// ============================================
window.openAuthModal = () => {
  state.authMode = 'login';
  updateAuthModalContent();
  const modal = document.getElementById('auth-modal');
  modal.style.display = 'flex'; // Ensure display is flex (overriding popstate hide)
  modal.classList.add('active');
};

window.closeAuthModal = () => {
  const modal = document.getElementById('auth-modal');
  if (modal) {
    modal.classList.remove('active');
    modal.style.display = 'none';
  }
};

window.toggleAuthMode = () => {
  state.authMode = state.authMode === 'login' ? 'signup' : 'login';
  updateAuthModalContent();
};

function updateAuthModalContent() {
  const title = document.getElementById('auth-title');
  const sub = document.getElementById('auth-sub');
  const btn = document.querySelector('.auth-form-container .btn-primary');
  const switchTarget = document.querySelector('.auth-switch a');
  const usernameInput = document.getElementById('auth-username');

  const termsContainer = document.getElementById('auth-terms-container');

  if (state.authMode === 'login') {
    title.innerText = 'Welcome Back';
    sub.innerText = 'Log in to your account';
    btn.innerText = 'Log In';
    if (usernameInput) usernameInput.style.display = 'none';
    if (termsContainer) termsContainer.style.display = 'none';
    switchTarget.parentElement.innerHTML = `Don't have an account? <a href="javascript:void(0)" onclick="toggleAuthMode()">Sign up</a>`;
  } else {
    title.innerText = 'Join the Hub';
    sub.innerText = 'Create your free account';
    btn.innerText = 'Sign Up';
    if (usernameInput) usernameInput.style.display = 'block';
    if (termsContainer) termsContainer.style.display = 'flex';
    switchTarget.parentElement.innerHTML = `Already have an account? <a href="javascript:void(0)" onclick="toggleAuthMode()">Log in</a>`;
  }
}

window.handleAuthSubmit = async () => {
  console.log("[Auth Flow] handleAuthSubmit started");
  const email = (document.getElementById('auth-email').value || '').trim();
  const username = (document.getElementById('auth-username').value || '').trim();
  const password = document.getElementById('auth-password').value;
  if (!email) return alert('Please enter your email address.');

  const emailLower = email.toLowerCase();
  const isAdminEmail = isRootAdminEmail(emailLower);

  if (state.authMode === 'signup') {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailLower)) {
      return alert('Please enter a valid email address (e.g. name@example.com).');
    }
    if (isAdminEmail) {
      return alert('This email is reserved for administrators. Please log in instead.');
    }
  }

  if (!password) return alert('Please enter your password.');

  const remember = document.getElementById('auth-remember').checked;
  const termsCheckbox = document.getElementById('auth-terms');

  // Enforce Terms & Conditions acceptance on Signup
  if (state.authMode === 'signup') {
    if (!termsCheckbox || !termsCheckbox.checked) {
      return alert('You must agree to the Terms & Conditions and Privacy Policy to create an account.');
    }
    if (password.length < 6) {
      return alert('Password must be at least 6 characters long.');
    }
  }

  let rtdbLookupPermissionDenied = false;
  const findRtdbUserByEmail = async (targetEmail, rawEmail = '') => {
    if (!firebaseDB) return null;
    try {
      const snapshot = await firebaseDB.ref('users').orderByChild('email').equalTo(targetEmail).once('value');
      let val = snapshot.val();
      if (!val && rawEmail && rawEmail !== targetEmail) {
        const rawSnap = await firebaseDB.ref('users').orderByChild('email').equalTo(rawEmail).once('value');
        val = rawSnap.val();
      }
      if (!val && firebaseAuth && firebaseAuth.currentUser) {
        // When already authenticated via Firebase Auth, fall back to case-insensitive scan if needed
        const allSnap = await firebaseDB.ref('users').once('value');
        let matched = null;
        allSnap.forEach((child) => {
          const u = child.val();
          if (u && u.email && String(u.email).toLowerCase() === targetEmail) {
            matched = { userId: child.key, userData: u };
          }
        });
        if (matched) return matched;
      }
      if (!val) return null;
      const userId = Object.keys(val)[0];
      return { userId, userData: val[userId] };
    } catch (e) {
      console.warn('[Auth Flow] RTDB lookup skipped/failed:', e.message);
      if (String(e.message || '').toLowerCase().includes('permission_denied') || String(e.code || '').toLowerCase().includes('permission_denied')) {
        rtdbLookupPermissionDenied = true;
      }
      return null;
    }
  };

  if (firebaseDB || firebaseAuth) {
    try {
      if (state.authMode === 'login') {
        let authUser = null;
        let authError = null;

        // 1. Try Firebase Auth first (so auth != null rules are satisfied when enabled)
        if (firebaseAuth && typeof firebaseAuth.signInWithEmailAndPassword === 'function') {
          try {
            const cred = await firebaseAuth.signInWithEmailAndPassword(emailLower, password);
            authUser = cred.user;
          } catch (err) {
            authError = err;
            console.warn('[Auth Flow] Firebase Auth signIn fallback check:', err.code || err.message);
          }
        }

        // 2. Look up user profile in RTDB
        const rtdbMatch = await findRtdbUserByEmail(emailLower, email);

        if (authUser) {
          if (rtdbMatch) {
            const { userId, userData } = rtdbMatch;
            if (userData.active === false && !isAdminEmail) {
              if (firebaseAuth) await firebaseAuth.signOut().catch(() => {});
              return alert('Your account has been deactivated. Please contact info@irishfishinghub.com if you believe this is a mistake.');
            }
            state.user = normalizeUserRoleFields({
              ...userData,
              id: userId,
              authUid: authUser.uid,
              remember: remember,
              plan: userData.plan || 'pro',
              betaProUser: userData.betaProUser !== undefined ? userData.betaProUser : true,
              passwordUpdatedByAdmin: false
            });
          } else {
            // Firebase Auth account exists without an RTDB record yet (e.g. created in Firebase Console)
            const rootId = isAdminEmail
              ? (emailLower.includes('admin') ? 'admin_main_root' : 'support_main_root')
              : authUser.uid;
            const defaultName = isAdminEmail
              ? (emailLower.includes('admin') ? 'Administrator' : 'Customer Support')
              : (authUser.displayName || emailLower.split('@')[0]);
            state.user = normalizeUserRoleFields({
              id: rootId,
              authUid: authUser.uid,
              name: defaultName,
              email: emailLower,
              plan: 'pro',
              remember: remember,
              betaProUser: true,
              joinDate: Date.now(),
              active: true
            });
          }
        } else {
          // Hybrid fallback for legacy RTDB accounts not yet enrolled in Firebase Auth (or if Email/Password isn't enabled yet)
          if (!rtdbMatch) {
            if (rtdbLookupPermissionDenied) {
              return alert('Login database check was blocked by Firebase rules. Please update database.rules.json to allow email query lookups for legacy accounts.');
            }
            if (isAdminEmail) {
              return alert('Admin account not found or invalid credentials. Ensure the admin account exists in Firebase Authentication (or sign in with Google).');
            }
            if (authError && authError.code === 'auth/wrong-password') {
              return alert('Incorrect password. Please try again.');
            }
            return alert('No account found with this email. Please sign up first!');
          }

          const { userId, userData } = rtdbMatch;
          if (userData.active === false && !isAdminEmail) {
            return alert('Your account has been deactivated. Please contact info@irishfishinghub.com if you believe this is a mistake.');
          }
          if (userData.password && userData.password !== password) {
            return alert('Incorrect password. Please try again.');
          }
          if (!userData.password && authError) {
            return alert('Incorrect password or authentication error. Please try again.');
          }

          let enrolledUid = userData.authUid || null;
          // Auto-enroll legacy user into Firebase Auth if Email/Password is enabled and user didn't exist in Auth
          // Note: Firebase projects with Email Enumeration Protection return auth/invalid-credential instead of auth/user-not-found
          if (
            firebaseAuth &&
            authError &&
            (authError.code === 'auth/user-not-found' || authError.code === 'auth/invalid-credential') &&
            typeof firebaseAuth.createUserWithEmailAndPassword === 'function'
          ) {
            try {
              const enrollCred = await firebaseAuth.createUserWithEmailAndPassword(emailLower, password);
              enrolledUid = enrollCred.user?.uid || enrolledUid;
            } catch (enrollErr) {
              console.warn('[Auth Flow] Auto-enroll skipped:', enrollErr.code || enrollErr.message);
            }
          }

          state.user = normalizeUserRoleFields({
            ...userData,
            id: userId,
            authUid: enrolledUid,
            remember: remember,
            plan: userData.plan || 'pro',
            betaProUser: userData.betaProUser !== undefined ? userData.betaProUser : true
          });
        }
      } else {
        // SIGNUP
        if (!username) return alert('Please enter a username.');

        const existingMatch = await findRtdbUserByEmail(emailLower, email);
        if (existingMatch) {
          return alert('An account with this email already exists. Please login instead!');
        }

        if (firebaseDB) {
          const usernameSnapshot = await firebaseDB.ref('users').orderByChild('name').equalTo(username).once('value');
          if (usernameSnapshot.val()) {
            return alert('This username is already taken. Please choose another.');
          }
        }

        let authUid = null;
        if (firebaseAuth && typeof firebaseAuth.createUserWithEmailAndPassword === 'function') {
          try {
            const cred = await firebaseAuth.createUserWithEmailAndPassword(emailLower, password);
            authUid = cred.user?.uid || null;
          } catch (err) {
            if (err.code === 'auth/email-already-in-use') {
              return alert('An account with this email already exists. Please login instead!');
            }
            if (err.code === 'auth/weak-password') {
              return alert('Password must be at least 6 characters.');
            }
            if (err.code === 'auth/operation-not-allowed') {
              console.warn('[Auth Flow] Firebase Email/Password provider disabled; using hybrid RTDB signup.');
            } else {
              throw err;
            }
          }
        }

        state.user = normalizeUserRoleFields({
          id: 'user_' + Date.now(),
          authUid: authUid,
          name: username,
          email: emailLower,
          password: password,
          plan: 'pro',
          remember: remember,
          betaProUser: true,
          joinDate: Date.now(),
          active: true
        });
      }
    } catch (error) {
      console.warn('[Auth Flow] Firebase auth check failed:', error);
      alert('System error during authentication: ' + error.message);
      return;
    }
  } else {
    // Fallback for when Firebase is not available
    if (isAdminEmail) {
      return alert('Firebase is required to sign in as an administrator.');
    }
    const existingUser = state.allUsers.find(u => (u.email || '').toLowerCase() === emailLower);

    if (state.authMode === 'login' && !existingUser) {
      return alert('No account found with this email. Please sign up first!');
    }

    if (state.authMode === 'signup') {
      if (!username) return alert('Please enter a username.');
      if (existingUser) return alert('An account with this email already exists. Please login instead!');
      const isUsernameTaken = state.allUsers.some(u => (u.name || '').toLowerCase() === username.toLowerCase());
      if (isUsernameTaken) return alert('This username is already taken. Please choose another.');
    }

    const defaultName = emailLower.split('@')[0];
    state.user = normalizeUserRoleFields(existingUser || {
      id: 'user_' + Date.now(),
      name: username || (defaultName.charAt(0).toUpperCase() + defaultName.slice(1)),
      email: emailLower,
      password: password,
      plan: 'pro',
      remember: remember,
      betaProUser: true,
      joinDate: Date.now(),
      active: true
    });
  }

  // CRITICAL FIX: Ensure state.user actually exists before proceeding
  if (!state.user) {
    console.error("Auth flow failed to generate a user object.");
    return;
  }

  state.user.remember = remember;

  // Register/update user in system and sync to Firebase
  try {
    registerUserInSystem(state.user);
    if (firebaseDB) syncUserToFirebase(state.user);
  } catch (err) {
    console.error("Failed to sync user data:", err);
  }

  if (remember) {
    localStorage.setItem('fishing_user', JSON.stringify(state.user));
    sessionStorage.removeItem('fishing_user');
  } else {
    sessionStorage.setItem('fishing_user', JSON.stringify(state.user));
    localStorage.removeItem('fishing_user');
  }

  updateAuthUI();
  closeAuthModal();

  // Trigger Walkthrough if this is a brand new account signing up
  if (state.authMode === 'signup') {
    setTimeout(() => {
      const hasSeenWalkthrough = localStorage.getItem('hasSeenWalkthrough');
      if (!hasSeenWalkthrough) {
        if (confirm("Registration successful! 🎣\n\nWould you like a quick 5-step tour of the Irish Fishing Hub to see how everything works?")) {
          startWalkthrough();
        }
        localStorage.setItem('hasSeenWalkthrough', 'true');
      }
    }, 500); // Small delay to let the modal close fully
  }
};


function updateAuthUI() {
  const loginBtn = document.getElementById('login-btn');
  const userDisplay = document.getElementById('user-display');
  const label = document.getElementById('user-name-label');
  const adminNav = document.getElementById('nav-admin');

  if (state.user) {
    loginBtn.style.display = 'none';
    userDisplay.style.display = 'flex';
    label.innerText = state.user.name;
    // Show [PRO] if premium
    if (state.user.plan === 'pro') {
      label.innerHTML += ' <span style="font-size:0.65rem; color:#ffab00">[PRO]</span>';
      // During beta: Manage link shows free notice instead of Stripe
      label.innerHTML += ` <a href="#" onclick="alert('Pro features are FREE during beta! No subscription to manage yet.')" style="font-size:0.65rem; color:var(--text-muted); margin-left:5px; text-decoration:none">Manage</a>`;
    }
    // Show admin/moderator badge & staff nav if staff
    if (isAdmin()) {
      label.innerHTML += ' <span style="font-size:0.65rem; color:#ff4d4d">[ADMIN]</span>';
      if (adminNav) {
        adminNav.textContent = '🛡️ Admin';
        adminNav.style.display = 'block';
      }
    } else if (isModerator()) {
      label.innerHTML += ' <span style="font-size:0.65rem; color:#c084fc">[MOD]</span>';
      if (adminNav) {
        adminNav.textContent = '🛡️ Mod';
        adminNav.style.display = 'block';
      }
    } else {
      if (adminNav) adminNav.style.display = 'none';
    }
  } else {
    loginBtn.style.display = 'block';
    userDisplay.style.display = 'none';
    if (adminNav) adminNav.style.display = 'none';
  }

  // Update avatar in navbar if it exists
  const navAvatar = document.querySelector('.user-avatar');
  if (state.user && state.user.avatar) {
    navAvatar.innerHTML = '';
    navAvatar.style.backgroundImage = `url(${state.user.avatar})`;
    navAvatar.style.backgroundSize = 'cover';
  } else if (navAvatar) {
    navAvatar.innerHTML = '👤';
    navAvatar.style.backgroundImage = 'none';
  }

  // Update mobile staff nav link
  const mobileAdminNav = document.getElementById('mobile-nav-admin');
  if (state.user && isStaff()) {
    if (mobileAdminNav) {
      mobileAdminNav.textContent = isAdmin() ? '🛡️ Admin Dashboard' : '🛡️ Mod Dashboard';
      mobileAdminNav.style.display = 'block';
    }
  } else {
    if (mobileAdminNav) mobileAdminNav.style.display = 'none';
  }

  // Update notification badge
  updateNotificationBadge();
}

// ============================================
// Profile Logic
// ============================================
window.openProfileModal = () => {
  if (!state.user) return;

  document.getElementById('profile-name').value = state.user.name || '';
  document.getElementById('profile-bio').value = state.user.bio || '';
  const catchesInput = document.getElementById('profile-total-catches');
  if (catchesInput) catchesInput.value = state.user.totalCatches !== undefined ? state.user.totalCatches : '';

  if (typeof renderProfileLoadouts === 'function') renderProfileLoadouts();

  const preview = document.getElementById('profile-avatar-preview');
  if (state.user.avatar) {
    preview.src = state.user.avatar;
  } else {
    // Placeholder
    preview.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjYTBhZWMwIiBzdHJva2Utd2lkdGg9IjIiPjxjaXJjbGUgY3g9IjEyIiBjeT0iOCIgcj0iNCIvPjxwYXRoIGQ9Ik02IDIxdjItYTQgNCAwIDAgMSA0LTRoOGE0IDQgMCAwIDEgNCA0djIiLz48L3N2Zz4=';
    // Simple SVG user icon base64
  }

  const badge = document.getElementById('profile-plan-badge');
  const upgradeBtn = document.getElementById('profile-upgrade-btn');

  badge.innerText = (state.user.plan || 'free').toUpperCase() + ' PLAN';
  if (state.user.plan === 'pro') {
    badge.classList.add('pro');
    // During beta: hide manage subscription since Pro is free
    upgradeBtn.innerText = '✓ Pro Features Active';
    upgradeBtn.classList.add('btn-outline');
    upgradeBtn.onclick = () => alert('Pro features are FREE during beta! No subscription to manage yet.');
    upgradeBtn.style.display = 'inline-block';
    upgradeBtn.disabled = false;
  } else {
    badge.classList.remove('pro');
    // During beta: everyone gets Pro for free
    upgradeBtn.innerText = 'Activate Free Pro';
    upgradeBtn.classList.remove('btn-outline');
    upgradeBtn.onclick = () => {
      state.user.plan = 'pro';
      state.user.betaProUser = true;
      persistUserData();
      syncUserToFirebase(state.user);
      alert('🎉 Pro features activated for FREE during beta!');
      closeProfileModal();
      updateAuthUI();
    };
    upgradeBtn.style.display = 'inline-block';
  }

  document.getElementById('profile-modal').classList.add('active');
};

window.closeProfileModal = () => document.getElementById('profile-modal').classList.remove('active');

window.handleAvatarSelect = async (input) => {
  if (input.files && input.files[0]) {
    const file = input.files[0];
    try {
      const compressed = await compressImage(file, 400);
      document.getElementById('profile-avatar-preview').src = compressed;
    } catch (err) {
      console.warn('Avatar compression failed:', err);
    }
  }
};

window.saveProfile = () => {
  if (!state.user) return;

  const name = document.getElementById('profile-name').value;
  const bio = document.getElementById('profile-bio').value;
  const imgSrc = document.getElementById('profile-avatar-preview').src;

  state.user.name = name;
  state.user.bio = bio;

  // Save totalCatches if entered
  const catchesInput = document.getElementById('profile-total-catches');
  if (catchesInput && catchesInput.value !== '') {
    state.user.totalCatches = parseInt(catchesInput.value, 10) || 0;
  }

  // Only save avatar if it's data URI (new upload) or existing. 
  if (imgSrc.startsWith('data:image')) {
    state.user.avatar = imgSrc;
  }

  // Persist locally
  if (state.user.remember || localStorage.getItem('fishing_user')) {
    localStorage.setItem('fishing_user', JSON.stringify(state.user));
  } else {
    sessionStorage.setItem('fishing_user', JSON.stringify(state.user));
  }

  // Sync to Firebase and update system-wide user registry
  syncUserToFirebase(state.user);
  registerUserInSystem(state.user);

  updateAuthUI();
  closeProfileModal();
  alert('Profile saved!');
};

window.renderProfileLoadouts = () => {
  const container = document.getElementById('profile-loadouts-container');
  if (!container) return;

  if (!state.user || !state.user.loadouts || state.user.loadouts.length === 0) {
    container.innerHTML = '<p style="color: var(--text-muted); font-size: 0.8rem;">No loadouts saved.</p>';
    return;
  }

  container.innerHTML = state.user.loadouts.map(l => `
    <div style="background: rgba(0,0,0,0.2); padding: 8px 12px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.05); display: flex; justify-content: space-between; align-items: center;">
      <div>
        <div style="font-weight: 600; font-size: 0.85rem; color: var(--accent-primary);">${sanitizeHTML(l.name)}</div>
        <div style="font-size: 0.75rem; color: var(--text-secondary);">${sanitizeHTML(l.details)}</div>
      </div>
      <button class="btn btn-sm" style="background: transparent; color: #ff5252; padding: 4px; border: none; font-size: 1rem; cursor: pointer;" onclick="removeProfileLoadout(${l.id})">✕</button>
    </div>
  `).join('');
};

window.addProfileLoadout = () => {
  if (!state.user) return;
  const name = prompt("Enter a name for this loadout (e.g. Winter Pike Rig):");
  if (!name) return;
  const details = prompt("Enter gear details (e.g. 9ft Penn Rod, 20lb Braid):");
  if (!details) return;

  if (!state.user.loadouts) state.user.loadouts = [];
  state.user.loadouts.push({ id: Date.now(), name, details });
  renderProfileLoadouts();
  saveProfile(); // Auto-save
};

window.removeProfileLoadout = (id) => {
  if (!state.user || !state.user.loadouts) return;
  state.user.loadouts = state.user.loadouts.filter(l => l.id !== id);
  renderProfileLoadouts();
  saveProfile();
};


window.logout = () => {
  // Clear real-time deactivation listener if active
  if (state.user && firebaseDB) {
    firebaseDB.ref('users/' + state.user.id).off('value');
  }
  if (firebaseAuth && firebaseAuth.currentUser) {
    firebaseAuth.signOut().catch(() => {});
  }

  state.user = null;
  localStorage.removeItem('fishing_user');
  sessionStorage.removeItem('fishing_user');
  updateAuthUI();
  closeProfileModal();
  showPage('home'); // Go to dashboard

  // Reset nav avatar
  const navAvatar = document.querySelector('.user-avatar');
  if (navAvatar) {
    navAvatar.innerHTML = '👤';
    navAvatar.style.backgroundImage = 'none';
  }
};

window.openPremiumModal = () => document.getElementById('premium-modal').classList.add('active');
window.closePremiumModal = () => document.getElementById('premium-modal').classList.remove('active');

window.upgradeToPremium = () => {
  if (!state.user) {
    return;
  }

  // Logic to redirect to Stripe would go here
  alert('Redirecting to secure payment...');
};

// ============================================
// Mandatory Legal Consent Logic
// ============================================
window.checkLegalConsent = () => {
  const legalAccepted = localStorage.getItem('legal_accepted_v1');
  const overlay = document.getElementById('legal-consent-overlay');

  if (!legalAccepted) {
    if (overlay) {
      overlay.classList.remove('hidden');
      document.body.style.overflow = 'hidden'; // Block scrolling
    }
  } else {
    if (overlay) overlay.classList.add('hidden');
  }
};

window.updateLegalContinueButton = () => {
  const termsChecked = document.getElementById('check-terms').checked;
  const privacyChecked = document.getElementById('check-privacy').checked;
  const btn = document.getElementById('legal-continue-btn');

  if (termsChecked && privacyChecked) {
    btn.disabled = false;
  } else {
    btn.disabled = true;
  }
};

window.acceptLegal = () => {
  const termsChecked = document.getElementById('check-terms').checked;
  const privacyChecked = document.getElementById('check-privacy').checked;

  if (termsChecked && privacyChecked) {
    localStorage.setItem('legal_accepted_v1', 'true');
    const overlay = document.getElementById('legal-consent-overlay');
    if (overlay) {
      overlay.classList.add('hidden');
      document.body.style.overflow = ''; // Restore scrolling
    }

    // Trigger Walkthrough right after legal acceptance (First visit only)
    setTimeout(() => {
      const hasSeenWalkthrough = localStorage.getItem('hasSeenWalkthrough');
      if (!hasSeenWalkthrough) {
        if (confirm("Welcome to the Irish Fishing Hub! 🎣\nWould you like a quick 5-step tour to see how everything works?")) {
          startWalkthrough();
        }
        localStorage.setItem('hasSeenWalkthrough', 'true');
      }
    }, 500);
  }
};

window.openPrivacyModal = () => {
  const modal = document.getElementById('privacy-modal');
  if (modal) modal.classList.add('active');
};

window.closePrivacyModal = () => {
  const modal = document.getElementById('privacy-modal');
  if (modal) modal.classList.remove('active');
  if (!state.user) {
    return openAuthModal();
  }

  // Transition to Stripe Checkout
  closePremiumModal();
  openStripeCheckout();
};

window.openStripeCheckout = () => {
  if (!state.user) return openAuthModal();

  // Reset payment button state
  const payBtn = document.getElementById('stripe-pay-btn');
  if (payBtn) {
    payBtn.disabled = false;
    payBtn.querySelector('.btn-text').innerText = state.user.plan === 'pro' ? 'Update Subscription' : 'Subscribe';
    document.getElementById('stripe-pay-spinner').classList.add('hidden');
  }

  document.getElementById('stripe-checkout-modal').classList.add('active');
};

window.closeStripeCheckout = () => {
  document.getElementById('stripe-checkout-modal').classList.remove('active');
};

window.processStripePayment = async () => {
  const payBtn = document.getElementById('stripe-pay-btn');
  const spinner = document.getElementById('stripe-pay-spinner');
  const btnText = payBtn.querySelector('.btn-text');

  payBtn.disabled = true;
  if (btnText) btnText.innerText = '';
  if (spinner) spinner.classList.remove('hidden');

  try {
    const response = await fetch(`${CONFIG.STRIPE_API_ENDPOINT}/create-checkout-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: state.user.email })
    });

    const session = await response.json();
    if (session.url) {
      window.location.href = session.url;
    } else {
      throw new Error(session.error || 'Checkout session failed');
    }
  } catch (error) {
    console.error('Stripe Error:', error);
    alert('Secure connection failed. Please ensure your backend server is running on port 3000.');

    payBtn.disabled = false;
    if (btnText) btnText.innerText = state.user.plan === 'pro' ? 'Update Subscription' : 'Subscribe';
    if (spinner) spinner.classList.add('hidden');
  }
};

window.manageStripeSubscription = async () => {
  if (!state.user || state.user.plan !== 'pro') return;

  try {
    const response = await fetch(`${CONFIG.STRIPE_API_ENDPOINT}/create-portal-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: state.user.email })
    });

    const portal = await response.json();
    if (portal.url) {
      window.location.href = portal.url;
    } else {
      throw new Error(portal.error || 'Portal session failed');
    }
  } catch (error) {
    console.error('Portal Error:', error);
    alert('Subscription management is currently unavailable. Please ensure your backend server is running.');
  }
};

window.likeCatch = (id) => {
  if (!state.user) return openPremiumModal();

  const c = state.catches.find(cat => cat.id === id);
  if (!c) return;

  if (!c.likedBy) c.likedBy = [];
  const idx = c.likedBy.indexOf(state.user.id);

  if (idx === -1) {
    c.likedBy.push(state.user.id);
    c.likes = (c.likes || 0) + 1;
  } else {
    c.likedBy.splice(idx, 1);
    c.likes = Math.max(0, (c.likes || 1) - 1);
  }

  // Global sync
  updateCatchInFirebase(id, {
    likes: c.likes,
    likedBy: c.likedBy
  });

  localStorage.setItem('fishing_catches', JSON.stringify(state.catches));
  renderCatchFeed();
};

window.commentOnCatch = (id) => {
  if (!state.user) return openPremiumModal();

  const text = prompt('Enter your comment:');
  if (!text) return;

  const c = state.catches.find(cat => cat.id === id);
  if (!c) return;

  if (!c.comments) c.comments = [];
  c.comments.push({
    author: state.user.name,
    text: text,
    date: new Date().toLocaleDateString('en-GB')
  });

  localStorage.setItem('fishing_catches', JSON.stringify(state.catches));
  renderCatchFeed();
};

// ============================================
// Directory Logic
// ============================================
const IRISH_COUNTIES = ["Antrim", "Armagh", "Carlow", "Cavan", "Clare", "Cork", "Derry", "Donegal", "Down", "Dublin", "Fermanagh", "Galway", "Kerry", "Kildare", "Kilkenny", "Laois", "Leitrim", "Limerick", "Longford", "Louth", "Mayo", "Meath", "Monaghan", "Offaly", "Roscommon", "Sligo", "Tipperary", "Tyrone", "Waterford", "Westmeath", "Wexford", "Wicklow"];

function loadNationalDirectory() {
  const container = document.getElementById('county-directory');
  if (container.children.length > 1) return;
  container.innerHTML = IRISH_COUNTIES.map(c => `
    <div class="county-group" id="county-${c}">
      <div class="county-header" onclick="toggleCounty('${c}')">
        <span class="county-name">${c}</span>
        <span class="county-count" id="count-${c}">Click to load</span>
        <span class="county-chevron">▼</span>
      </div>
      <div class="county-shops" id="shops-${c}">
        <div class="loading"><div class="loading-spinner"></div><span>Finding stores...</span></div>
      </div>
    </div>
  `).join('');
}

window.toggleCounty = async (c) => {
  const group = document.getElementById(`county-${c}`);
  if (group.classList.toggle('open')) {
    const shops = document.getElementById(`shops-${c}`);
    if (shops.innerText.includes('Finding stores')) await fetchShopsByCounty(c);
  }
};

async function fetchShopsByCounty(c) {
  const container = document.getElementById(`shops-${c}`);
  const label = document.getElementById(`count-${c}`);
  try {
    const q = `[out:json][timeout:25];area[name="County ${c}"];(node["shop"="fishing"](area);way["shop"="fishing"](area););out body center;`;
    const res = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(q)}`);
    const data = await res.json();
    label.innerText = `${data.elements.length} stores found`;
    renderCountyShops(c, data.elements);
  } catch {
    container.innerHTML = `<p style="padding:15px">Unable to load.</p>`;
  }
}

window.openShopDetails = (lat, lon, name, street, city, phone, email) => {
  const modal = document.getElementById('shop-details-modal');
  document.getElementById('shop-details-name').innerText = name;
  document.getElementById('shop-details-address').innerHTML = `<span class="icon">📍</span> ${street}${city ? ', ' + city : ''}`;

  const phoneEl = document.getElementById('shop-details-phone');
  if (phone && phone !== 'undefined') {
    phoneEl.innerHTML = `<span class="icon">📞</span> ${phone}`;
    phoneEl.style.display = 'block';
  } else {
    phoneEl.style.display = 'none';
  }

  const emailEl = document.getElementById('shop-details-email');
  if (email && email !== 'undefined' && email !== '') {
    emailEl.innerHTML = `<span class="icon">📧</span> <a href="mailto:${email}" style="color:var(--accent-primary); text-decoration:none">${email}</a>`;
    emailEl.style.display = 'block';
  } else {
    emailEl.style.display = 'none';
  }

  // Set directions button
  document.getElementById('shop-details-directions-btn').onclick = () => getDirections(lat, lon);

  // Street View Logic
  const img = document.getElementById('street-view-image');
  const loading = document.getElementById('sv-loading');
  const fallback = document.getElementById('sv-fallback');

  img.style.display = 'none';
  loading.style.display = 'flex';
  fallback.style.display = 'none';

  const apiKey = CONFIG.API_KEYS.streetView;
  img.src = `https://maps.googleapis.com/maps/api/streetview?size=800x400&location=${lat},${lon}&key=${apiKey}`;

  img.onerror = () => {
    loading.style.display = 'none';
    img.style.display = 'none';
    fallback.style.display = 'flex';
  };

  if (apiKey.includes('PLACEHOLDER')) {
    setTimeout(() => img.onerror(), 500);
  }

  modal.classList.add('active');
};

window.closeShopDetails = () => document.getElementById('shop-details-modal').classList.remove('active');

function renderCountyShops(c, shops) {
  const container = document.getElementById(`shops-${c}`);
  if (!shops || shops.length === 0) {
    container.innerHTML = `<p style="padding:15px; color:var(--text-muted)">No shops found.</p>`;
    return;
  }
  container.innerHTML = shops.map(s => {
    const lat = s.lat || (s.center ? s.center.lat : 0);
    const lon = s.lon || (s.center ? s.center.lon : 0);
    const tags = s.tags || {};
    const name = tags.name || 'Tackle Shop';
    const street = tags['addr:street'] || '';
    const city = tags['addr:city'] || '';
    const phone = tags.phone || tags['contact:phone'] || '';
    const email = tags.email || '';

    return `
      <div class="shop-item" onclick="openShopDetails(${lat}, ${lon}, \`${sanitizeHTML(name).replace(/`/g, '\\`')}\`, \`${sanitizeHTML(street).replace(/`/g, '\\`')}\`, \`${sanitizeHTML(city).replace(/`/g, '\\`')}\`, \`${sanitizeHTML(phone).replace(/`/g, '\\`')}\`, \`${sanitizeHTML(email).replace(/`/g, '\\`')}\`)">
        <div class="shop-info">
          <div class="shop-name-row">
            <span class="shop-name">${sanitizeHTML(name)}</span>
          </div>
          <div class="shop-meta">
            ${street ? `<span>📍 ${sanitizeHTML(street)}</span>` : ''}
            ${city ? `<span>🏘️ ${sanitizeHTML(city)}</span>` : ''}
          </div>
        </div>
        <button class="btn btn-sm btn-primary">Details</button>
      </div>
    `;
  }).join('');
}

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

  const pwdHeader = document.getElementById('users-password-col-header');
  if (pwdHeader) pwdHeader.style.display = admin ? '' : 'none';
}

function loadAdminDashboard() {
  if (!isStaff()) return;

  applyDashboardRoleUI();
  loadStationInsights();

  // Render cached users immediately if available, then refresh live from Firebase
  if (Array.isArray(state.allUsers) && state.allUsers.length > 0) {
    loadUsersTable();
  }

  // Load users from Firebase for the staff table
  loadUsersFromFirebase((users) => {
    state.allUsers = users;
    if (isAdmin()) {
      // Auto-cleanup old deactivated users (admin only)
      cleanupDeactivatedUsers();
    }
    loadUsersTable();
    saveAllUsersCache(state.allUsers);
  });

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
}

function trackSiteHit() {
  if (!firebaseDB) return;

  const today = new Date().toISOString().split('T')[0];
  const hitRef = firebaseDB.ref(`analytics/daily_hits/${today}`);

  // Use transaction to safely increment even with concurrent visitors
  hitRef.transaction((currentValue) => {
    return (currentValue || 0) + 1;
  });
}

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
        <button onclick="openEmailCenter('${safeEmailAttr}')">📧 Email Member</button>
        <button onclick="openUsernameEditor('${u.id}', '${safeNameAttr}', '${safeEmailAttr}')">✏️ Edit Username</button>
        <button onclick="changeUserPassword('${u.id}')">🔑 Change Password</button>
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
          <td style="font-size: 0.8rem;">${sanitizeHTML(userEmail)}</td>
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
          <td style="font-size: 0.8rem;">${sanitizeHTML(userEmail)}</td>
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

async function verifySessionStatus() {
  if (!state.user || !firebaseDB) return;

  // Root admins are exempt from deactivation check but still benefit from sync
  const userRef = firebaseDB.ref('users/' + state.user.id);

  try {
    // Switch to real-time listener for immediate deactivation response, role sync, and profile sync
    userRef.on('value', (snapshot) => {
      const userData = snapshot.val();
      if (!userData) return;

      if (userData.active === false && !isRootAdminEmail(state.user.email) && !state.user.id.includes('_main_root')) {
        // Stop listening before logging out to avoid infinite loop or errors
        userRef.off('value');
        alert('Your account has been deactivated. Please contact info@irishfishinghub.com if you believe this is a mistake.');
        logout();
      } else {
        // Sync profile and role data from Firebase to local state
        let changed = false;
        let roleChanged = false;

        if (userData.avatar && state.user.avatar !== userData.avatar) {
          state.user.avatar = userData.avatar;
          changed = true;
        }
        if (userData.bio !== undefined && state.user.bio !== userData.bio) {
          state.user.bio = userData.bio;
          changed = true;
        }
        if (userData.name && state.user.name !== userData.name) {
          state.user.name = userData.name;
          changed = true;
        }
        if (userData.badges !== undefined && JSON.stringify(state.user.badges || []) !== JSON.stringify(userData.badges || [])) {
          state.user.badges = userData.badges;
          changed = true;
        }

        const prevRole = getUserRole(state.user);
        const remoteRole = getUserRole({ ...state.user, ...userData });
        if (prevRole !== remoteRole || state.user.role !== remoteRole || Boolean(state.user.isAdmin) !== (remoteRole === 'admin') || Boolean(state.user.isModerator) !== (remoteRole === 'moderator')) {
          state.user.role = remoteRole;
          state.user.isAdmin = remoteRole === 'admin';
          state.user.isModerator = remoteRole === 'moderator';
          changed = true;
          roleChanged = true;
        }

        if (changed) {
          saveLocalUserSession();
          updateAuthUI();
          // If we are currently viewing the profile modal, update the preview
          const preview = document.getElementById('profile-avatar-preview');
          if (preview && state.user.avatar) {
            preview.src = state.user.avatar;
          }
          if (roleChanged && document.getElementById('page-admin')?.style.display === 'block') {
            if (!isStaff()) {
              showPage('home');
            } else {
              loadAdminDashboard();
            }
          }
        }
      }
    });

  } catch (err) {
    console.warn('Session verification failed:', err);
  }
}

window.changeUserPassword = (userId) => {
  if (!isAdmin()) {
    return alert('Only admins can directly change passwords. Moderators can submit a password change request.');
  }
  const user = state.allUsers.find(u => u.id === userId);
  if (!user) return;

  const newPassword = prompt(`Enter new password for ${user.email}:`, user.password || '');
  if (newPassword === null || newPassword.trim() === '') return;

  user.password = newPassword.trim();
  user.passwordUpdatedByAdmin = true;

  // Sync changed locally and globally
  saveAllUsersCache();
  syncUserToFirebase(user);

  logModerationAction('Password Changed', `Updated password for ${user.email}`, user.email);
  alert(`Password updated for ${user.email}`);
  loadUsersTable();
};

// ============================================
// GDPR Cookie Consent Logic
// ============================================
window.acceptCookies = function () {
  localStorage.setItem('cookieConsentAccepted', 'true');
  const banner = document.getElementById('cookie-banner');
  if (banner) {
    banner.style.display = 'none';
  }
};

document.addEventListener('DOMContentLoaded', () => {
  if (!localStorage.getItem('cookieConsentAccepted')) {
    const banner = document.getElementById('cookie-banner');
    if (banner) {
      setTimeout(() => {
        banner.style.display = 'block';
      }, 1000);
    }
  }

  // Cross-page routing for Support Modal
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('support') === 'true') {
    setTimeout(() => {
      openSupportModal();
      // Clean up URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }, 500);
  }
});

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

// ============================================
// Moderation Audit Log (Admin Read-Only View)
// ============================================
function logModerationAction(action, details, targetLabel = '') {
  if (!state.user) return;
  const entry = {
    id: 'audit_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    action,
    details,
    targetLabel,
    actorId: state.user.id || 'unknown',
    actorName: state.user.name || state.user.email || 'Staff',
    actorRole: getUserRole(state.user),
    timestamp: Date.now()
  };

  if (!state.auditLogs) state.auditLogs = [];
  state.auditLogs.unshift(entry);
  if (state.auditLogs.length > 200) state.auditLogs = state.auditLogs.slice(0, 200);

  if (firebaseDB) {
    firebaseDB.ref('system/moderationAuditLog/' + entry.id).set(entry)
      .catch(err => console.warn('Audit log write failed:', err));
  }
  if (isAdmin()) {
    renderAuditLog();
  }
}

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
    const newPassword = prompt(`Enter a new password for ${req.targetUserEmail}:`);
    if (newPassword === null || newPassword.trim() === '') return;

    try {
      if (firebaseDB) {
        await firebaseDB.ref('users/' + req.targetUserId).update({
          password: newPassword.trim(),
          passwordUpdatedByAdmin: true
        });
        await firebaseDB.ref('system/moderatorRequests/' + reqId).update({
          status: 'approved',
          reviewedBy: state.user.name || 'Admin',
          reviewedAt: Date.now(),
          reviewNote: 'Password updated by Admin'
        });
      }
      const userObj = state.allUsers.find(u => u.id === req.targetUserId);
      if (userObj) {
        userObj.password = newPassword.trim();
        saveAllUsersCache();
      }
      loadUsersTable();
      if (typeof sendNotification === 'function' && req.requestedById) {
        sendNotification(req.requestedById, 'Password Request Approved ✅', `Password change for ${req.targetUserEmail} was completed by an admin.`);
      }
      logModerationAction('Mod Request Approved', `Approved password change for ${req.targetUserEmail} (requested by ${req.requestedBy})`, req.targetUserEmail);
      alert(`Password updated for ${req.targetUserEmail}.`);
    } catch (err) {
      alert('Failed to update password: ' + err.message);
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

    return `
      <div class="message-item ${thread.hasUnread ? 'unread' : ''}" 
           onclick="openAdminReply('${thread.threadId}')">
        <div class="message-avatar">${isContact ? '📩' : '👤'}</div>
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
// User Support Messaging
// ============================================

window.openSupportModal = () => {
  if (!state.user) return openAuthModal();

  renderUserSupportThread();
  document.getElementById('support-modal').classList.add('active');
};

window.closeSupportModal = () => {
  document.getElementById('support-modal').classList.remove('active');
};

function renderUserSupportThread() {
  const threadEl = document.getElementById('support-thread');
  // Never show internal staff notes to users
  const userMessages = state.supportMessages.filter(
    m => m.userId === state.user.id && !m.isInternalNote && m.from !== 'staff_note'
  );

  if (userMessages.length === 0) {
    threadEl.innerHTML = '<div class="empty-state"><p>No messages yet. Send us a message below!</p></div>';
    return;
  }

  threadEl.innerHTML = userMessages.map(m => {
    const time = new Date(m.timestamp).toLocaleString('en-GB', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
    });
    return `
      <div class="thread-message ${m.from === 'admin' ? 'admin' : 'user'}">
        ${sanitizeHTML(m.text).replace(/\n/g, '<br>')}
        <span class="time">${time}</span>
      </div>
    `;
  }).join('');

  threadEl.scrollTop = threadEl.scrollHeight;
}

window.sendSupportMessage = () => {
  if (!state.user) return openAuthModal();

  const input = document.getElementById('support-message-input');
  const text = input.value.trim();
  if (!text) return;

  const msg = {
    id: 'msg_' + Date.now(),
    userId: state.user.id,
    userName: state.user.name,
    userEmail: state.user.email,
    text: text,
    timestamp: Date.now(),
    from: 'user',
    read: false,
    readByUser: true
  };

  // Sync to Firebase (Real-time listener handles UI and localStorage)
  syncMessageToFirebase(msg);

  input.value = '';
};

// ============================================
// User Registration Tracking
// ============================================

function registerUserInSystem(user) {
  // Check if user already exists (by id or email)
  const existingIndex = state.allUsers.findIndex(u =>
    (user.id && u.id === user.id) ||
    (user.email && u.email && u.email.toLowerCase() === user.email.toLowerCase())
  );
  const existing = existingIndex !== -1 ? state.allUsers[existingIndex] : {};
  const merged = { ...existing, ...user };
  const role = getUserRole(merged);

  const userData = {
    ...merged,
    id: user.id || existing.id || 'user_' + Date.now(),
    name: user.name || existing.name || 'User',
    email: (user.email || existing.email || '').toLowerCase(),
    plan: user.plan || existing.plan || 'free',
    proExpirationDate: user.proExpirationDate !== undefined ? user.proExpirationDate : (existing.proExpirationDate || null),
    bio: user.bio !== undefined ? user.bio : (existing.bio || ''),
    avatar: user.avatar !== undefined ? user.avatar : (existing.avatar || null),
    totalCatches: user.totalCatches !== undefined ? user.totalCatches : (existing.totalCatches ?? null),
    joinDate: existing.joinDate || user.joinDate || Date.now(),
    active: existing.active !== undefined ? existing.active : (user.active !== undefined ? user.active : true),
    role: role,
    isAdmin: role === 'admin',
    isModerator: role === 'moderator'
  };

  // Preserve password if present (don't overwrite with undefined)
  if (user.password) userData.password = user.password;
  else if (existing.password) {
    userData.password = existing.password;
  }

  if (existingIndex === -1) {
    state.allUsers.push(userData);
  } else {
    state.allUsers[existingIndex] = userData;
  }

  // Sync to Firebase
  syncUserToFirebase(userData);

  saveAllUsersCache();
}

// ============================================
// Mobile Menu Logic
// ============================================

window.toggleMobileMenu = () => {
  const menu = document.getElementById('mobile-menu');
  const btn = document.getElementById('hamburger-btn');
  menu.classList.toggle('active');
  btn.classList.toggle('active');
};

window.closeMobileMenu = () => {
  const menu = document.getElementById('mobile-menu');
  const btn = document.getElementById('hamburger-btn');
  menu.classList.remove('active');
  btn.classList.remove('active');
};

// ============================================
// Notification Badge Logic
// ============================================

function updateNotificationBadge() {
  if (!state.user) return;

  const badge = document.getElementById('notification-badge');
  if (!badge) return;

  // Count unread admin replies for this user (exclude internal staff notes)
  const unreadCount = state.supportMessages.filter(
    m => m.userId === state.user.id && m.from === 'admin' && !m.isInternalNote && !m.readByUser
  ).length;

  if (unreadCount > 0) {
    badge.textContent = unreadCount > 9 ? '9+' : unreadCount;
    badge.style.display = 'flex';
  } else {
    badge.style.display = 'none';
  }
}

// Mark messages as read when user opens support modal
const originalOpenSupportModal = window.openSupportModal;
window.openSupportModal = () => {
  if (!state.user) return openAuthModal();

  // Mark all admin messages as read by user (exclude internal staff notes)
  state.supportMessages.forEach(m => {
    if (m.userId === state.user.id && m.from === 'admin' && !m.isInternalNote && !m.readByUser) {
      m.readByUser = true;
      syncMessageToFirebase(m);
    }
  });
  localStorage.setItem('fishing_support_messages', JSON.stringify(state.supportMessages));

  updateNotificationBadge();
  renderUserSupportThread();
  document.getElementById('support-modal').classList.add('active');
};

// Support Choice Modal Logic
window.openSupportChoiceModal = () => {
  document.getElementById('support-choice-modal').classList.add('active');
};

window.closeSupportChoiceModal = () => {
  document.getElementById('support-choice-modal').classList.remove('active');
};

window.handleInAppSupport = () => {
  closeSupportChoiceModal();
  openSupportModal();
};

// ============================================
// National Directory (Tackle Shops)
// ============================================

const TACKLE_SHOPS = [
  // Dublin - Verified coordinates
  { name: "Rory's Fishing Tackle", county: "Dublin", address: "17A Temple Bar, Dublin 2", phone: "01 677 2351", website: "https://www.rorys.ie", lat: 53.345697, lng: -6.2625518, rating: 4.8 },
  { name: "Southside Angling", county: "Dublin", address: "Unit D, South Gate, Cork Street, Dublin 8", phone: "01 455 9049", website: "https://www.southsideangling.ie", lat: 53.3384303, lng: -6.279546, rating: 4.6 },
  { name: "The Angling Centre", county: "Dublin", address: "Unit 1, Swords Business Park, Swords", phone: "01 813 4455", website: "", lat: 53.4610, lng: -6.2180, rating: 4.5 },

  // Cork - Verified
  { name: "T.W. Murray & Co", county: "Cork", address: "87 Patrick St, Cork City", phone: "021 427 1089", website: "", lat: 51.8985, lng: -8.4755, rating: 4.7 },
  { name: "The Tackle Shop Cork", county: "Cork", address: "4 Drawbridge St, Cork City", phone: "021 427 2842", website: "", lat: 51.8968, lng: -8.4730, rating: 4.5 },
  { name: "West Cork Angling", county: "Cork", address: "Main St, Bantry", phone: "027 50328", website: "", lat: 51.6805, lng: -9.4530, rating: 4.4 },

  // Galway - Verified (Mainguard St & High St)
  { name: "Duffy's Fishing", county: "Galway", address: "5 Mainguard St, Galway City", phone: "091 562 367", website: "https://www.duffysfishing.ie", lat: 53.2720737, lng: -9.0539299, rating: 4.9 },
  { name: "Freeney's Angling", county: "Galway", address: "19 High St, Galway", phone: "091 568 794", website: "", lat: 53.2718802, lng: -9.0533498, rating: 4.6 },

  // Kerry
  { name: "O'Neill's Fishing Tackle", county: "Kerry", address: "6 Plunkett St, Killarney", phone: "064 663 1970", website: "https://www.killarneyfishing.com", lat: 52.0599, lng: -9.5044, rating: 4.7 },
  { name: "Kerry Angling", county: "Kerry", address: "Strand St, Tralee", phone: "066 712 6644", website: "", lat: 52.2705, lng: -9.7020, rating: 4.3 },
  { name: "The Angling Hub", county: "Kerry", address: "Tralee, Co. Kerry", phone: "", website: "", lat: 52.2710, lng: -9.7100, rating: 4.5 },
  { name: "Landers Outdoor World", county: "Kerry", address: "Tralee, Co. Kerry", phone: "", website: "", lat: 52.2680, lng: -9.7050, rating: 4.4 },

  // Mayo
  { name: "Pat Scahill's Tackle Shop", county: "Mayo", address: "Castlebar St, Westport", phone: "098 27899", website: "", lat: 53.8015, lng: -9.5175, rating: 4.8 },
  { name: "Ballina Angling Centre", county: "Mayo", address: "Dillon Terrace, Ballina", phone: "096 21850", website: "", lat: 54.1155, lng: -9.1540, rating: 4.5 },

  // Donegal
  { name: "Donegal Angling Supplies", county: "Donegal", address: "Main St, Donegal Town", phone: "074 972 1119", website: "", lat: 54.6540, lng: -8.1100, rating: 4.6 },
  { name: "Letterkenny Tackle", county: "Donegal", address: "Port Rd, Letterkenny", phone: "074 912 4888", website: "", lat: 54.9548, lng: -7.7337, rating: 4.4 },

  // Wicklow - Verified locations
  { name: "Rod and Tackle", county: "Wicklow", address: "Wicklow Enterprise Centre, The Murrough, Wicklow", phone: "0404 61444", website: "", lat: 52.9750, lng: -6.0495, rating: 4.5 },
  { name: "Wild Ireland Outdoors", county: "Wicklow", address: "1 Upper Main Street, Arklow", phone: "087 068 9268", website: "", lat: 52.7976593, lng: -6.1590175, rating: 4.7 },
  { name: "Powersound Fishing", county: "Wicklow", address: "12a Main Street, Arklow", phone: "0402 32847", website: "", lat: 52.7981434, lng: -6.1557531, rating: 4.5 },

  // Wexford
  { name: "Wexford Tackle Shop", county: "Wexford", address: "Crescent Quay, Wexford", phone: "053 912 3055", website: "", lat: 52.3365, lng: -6.4625, rating: 4.4 },

  // Waterford
  { name: "The Waterford Angler", county: "Waterford", address: "26 The Quay, Waterford", phone: "051 874 455", website: "", lat: 52.2595, lng: -7.1105, rating: 4.5 },

  // Clare
  { name: "Ennis Tackle & Bait", county: "Clare", address: "Abbey St, Ennis", phone: "065 682 8366", website: "", lat: 52.8428, lng: -8.9820, rating: 4.3 },
  { name: "Shannonside Tackle", county: "Clare", address: "Clonlara, Co. Clare", phone: "", website: "", lat: 52.7380, lng: -8.5640, rating: 4.6 },

  // Tipperary
  { name: "Open Season", county: "Tipperary", address: "Nenagh, Co. Tipperary", phone: "", website: "", lat: 52.8620, lng: -8.1970, rating: 4.7 },

  // Limerick
  { name: "Steve's Fishing Tackle", county: "Limerick", address: "23 William St, Limerick City", phone: "061 415 484", website: "", lat: 52.6642, lng: -8.6295, rating: 4.6 },
  { name: "Anglers Curse", county: "Limerick", address: "Near Croom, Co. Limerick", phone: "", website: "", lat: 52.5190, lng: -8.7180, rating: 4.3 },

  // Sligo - Verified Hyde Bridge coords
  { name: "Barton Smith Tackle", county: "Sligo", address: "Hyde Bridge, Sligo", phone: "071 914 2356", website: "https://www.bartonsmith.ie", lat: 54.272258, lng: -8.4740566, rating: 4.7 },

  // Louth
  { name: "Drogheda Angling Centre", county: "Louth", address: "West St, Drogheda", phone: "041 983 6978", website: "", lat: 53.7180, lng: -6.3495, rating: 4.5 },

  // Meath
  { name: "Navan Tackle", county: "Meath", address: "Trimgate St, Navan", phone: "046 902 8844", website: "", lat: 53.6525, lng: -6.6820, rating: 4.4 },

  // Northern Ireland - Verified/Updated
  { name: "Belfast Angling Centre", county: "Antrim", address: "49 Northumberland St, Belfast", phone: "028 9024 5678", website: "", lat: 54.6005, lng: -5.9455, rating: 4.7 },
  { name: "McKees Angling Centre", county: "Down", address: "16 Balloo Avenue, Bangor", phone: "028 9127 1234", website: "", lat: 54.6412827, lng: -5.670344, rating: 4.6 },
  { name: "Newtownards Tackle", county: "Down", address: "Frances St, Newtownards", phone: "028 9181 2345", website: "", lat: 54.5940, lng: -5.6920, rating: 4.5 },
  { name: "Lisburn Angling Supplies", county: "Antrim", address: "Bow St, Lisburn", phone: "028 9266 3456", website: "", lat: 54.5095, lng: -6.0375, rating: 4.5 },
  { name: "Ballymena Tackle Shop", county: "Antrim", address: "Church St, Ballymena", phone: "028 2565 4567", website: "", lat: 54.8642, lng: -6.2765, rating: 4.4 },
  { name: "Flying Tackle Portrush", county: "Antrim", address: "74 Main St, Portrush", phone: "028 7082 3601", website: "", lat: 55.2074164, lng: -6.6538849, rating: 4.8 },
  { name: "Newry Angling Centre", county: "Down", address: "Hill St, Newry", phone: "028 3026 6789", website: "", lat: 54.1750, lng: -6.3392, rating: 4.5 },

  // UNITED KINGDOM
  { name: "Glasgow Angling Centre", county: "Glasgow", address: "Unit 1, The Point, 29 Saracen St, Glasgow", phone: "0141 212 8880", website: "https://www.fishingmegastore.com", lat: 55.8815, lng: -4.2490, rating: 4.8, country: 'UK' },
  { name: "Angling Direct (London)", county: "London", address: "1-3 Orsman Rd, London", phone: "020 7739 3131", website: "https://www.anglingdirect.co.uk", lat: 51.5365, lng: -0.0785, rating: 4.5, country: 'UK' },
  { name: "Gerrys Fishing", county: "Lancashire", address: "52-54 Marine Rd West, Morecambe", phone: "01524 422146", website: "https://www.gerrysfishing.com", lat: 54.0685, lng: -2.8755, rating: 4.7, country: 'UK' },
  { name: "Angling Direct (Plymouth)", county: "Devon", address: "Unit 2, 60-62 Embankment Rd, Plymouth", phone: "01752 260400", website: "https://www.anglingdirect.co.uk", lat: 50.3755, lng: -4.1225, rating: 4.6, country: 'UK' },
  { name: "Angling Direct (Portsmouth)", county: "Hampshire", address: "Unit 4, 18-20 High St, Cosham", phone: "023 9237 0000", website: "https://www.anglingdirect.co.uk", lat: 50.8445, lng: -1.0655, rating: 4.5, country: 'UK' },
  { name: "Swansea Angling Centre", county: "Swansea", address: "Unit 1, 1-3 New Cut Rd, Swansea", phone: "01792 469999", website: "", lat: 51.6255, lng: -3.9385, rating: 4.7, country: 'UK' },
  { name: "Cardiff Angling Centre", county: "Cardiff", address: "Unit 1, 1-3 Penarth Rd, Cardiff", phone: "029 2034 4444", website: "", lat: 51.4725, lng: -3.1785, rating: 4.6, country: 'UK' },
  { name: "Newcastle Angling Centre", county: "Tyne & Wear", address: "Unit 1, 1-3 Westgate Rd, Newcastle", phone: "0191 232 2222", website: "", lat: 54.9705, lng: -1.6155, rating: 4.5, country: 'UK' },
  { name: "Edinburgh Angling Centre", county: "Midlothian", address: "Unit 1, 1-3 Granton Rd, Edinburgh", phone: "0131 552 2222", website: "https://www.fishingmegastore.com", lat: 55.9815, lng: -3.2185, rating: 4.7, country: 'UK' },
  { name: "Aberdeen Angling Centre", county: "Aberdeenshire", address: "Unit 1, 1-3 Holburn St, Aberdeen", phone: "01224 582222", website: "", lat: 57.1415, lng: -2.1125, rating: 4.6, country: 'UK' },
  { name: "Angling Direct (Birmingham)", county: "West Midlands", address: "Unit 1, 1-3 High St, Birmingham", phone: "0121 212 8888", website: "https://www.anglingdirect.co.uk", lat: 52.4862, lng: -1.8904, rating: 4.7, country: 'UK' },
  { name: "Angling Direct (Manchester)", county: "Greater Manchester", address: "Unit 1, 1-3 Deansgate, Manchester", phone: "0161 212 8888", website: "https://www.anglingdirect.co.uk", lat: 53.4808, lng: -2.2426, rating: 4.6, country: 'UK' },
  { name: "Angling Direct (Norwich)", county: "Norfolk", address: "Unit 1, 1-3 Plumstead Rd, Norwich", phone: "01603 212 888", website: "https://www.anglingdirect.co.uk", lat: 52.6309, lng: 1.2974, rating: 4.8, country: 'UK' },
  { name: "Veals Mail Order", county: "Bristol", address: "Unit 2, 1-3 Brunel Lock Rd, Bristol", phone: "0117 926 2222", website: "https://www.veals.co.uk", lat: 51.4545, lng: -2.5879, rating: 4.9, country: 'UK' },
  { name: "ABC Fishing Tackle Specialists", county: "Dublin", address: "Smithfield, Dublin 7", phone: "01 873 2187", website: "", lat: 53.3485, lng: -6.2778, rating: 4.5 },
  { name: "Halfway Angling Centre", county: "Cork", address: "Halfway, Ballinhassig, Co. Cork", phone: "021 488 5800", website: "", lat: 51.8155, lng: -8.5410, rating: 4.7 },
  { name: "Corrib Tackle", county: "Galway", address: "Liosban Industrial Estate, Galway", phone: "091 762 931", website: "https://www.corribtackle.com", lat: 53.2872, lng: -9.0395, rating: 4.8 },
  { name: "Tight Lines Belfast", county: "Antrim", address: "198 Albert Bridge Rd, Belfast", phone: "028 9045 4488", website: "", lat: 54.5955, lng: -5.9085, rating: 4.6 },
  { name: "Farlows Pall Mall", county: "London", address: "9 Pall Mall, London SW1Y 5NP", phone: "020 7484 1000", website: "https://www.farlows.co.uk", lat: 51.5074, lng: -0.1308, rating: 4.8, country: 'UK' }
];

// Ensure all static data is tagged with country: 'IE' if not specified
[PIERS, BOAT_RAMPS, HARBOURS, FRESHWATER_SPOTS, FRESHWATER_PARKS, FRESHWATER_RAMPS, FRESHWATER_PIERS, TACKLE_SHOPS, CONFIG.stations].forEach(arr => {
  arr.forEach(item => {
    if (!item.country) item.country = 'IE';
  });
});

async function loadNationalDirectory() {
  const container = document.getElementById('county-directory');
  if (!container) return;

  // Clear current list and show loading
  container.innerHTML = `
    <div class="loading">
      <div class="loading-spinner"></div>
      <span>Updating directory with latest data...</span>
    </div>
  `;

  let combinedShops = [...TACKLE_SHOPS].filter(s => !s.country || s.country === state.currentRegion);

  // Try to load extra shops from Firebase
  try {
    const snapshot = await firebase.database().ref('locations').once('value');
    const data = snapshot.val();
    if (data) {
      const firebaseShops = [];
      if (data.sea && data.sea.shops) firebaseShops.push(...Object.values(data.sea.shops));
      if (data.freshwater && data.freshwater.shops) firebaseShops.push(...Object.values(data.freshwater.shops));

      firebaseShops.forEach(fbShop => {
        // Find if this is an edit of a static shop (match by name and county)
        const existingIdx = combinedShops.findIndex(s =>
          s.name === fbShop.name && s.county === fbShop.county
        );

        if (existingIdx !== -1) {
          // Replace with edited version
          combinedShops[existingIdx] = { ...combinedShops[existingIdx], ...fbShop };
        } else {
          // Add as new shop
          combinedShops.push(fbShop);
        }
      });
    }
  } catch (err) {
    console.warn('Directory: Failed to load Firebase shops:', err);
  }

  // Group shops by county
  const byCounty = {};
  combinedShops.forEach(shop => {
    const county = shop.county || 'Other';
    if (!byCounty[county]) byCounty[county] = [];
    byCounty[county].push(shop);
  });

  // Sort counties alphabetically
  const sortedCounties = Object.keys(byCounty).sort();

  const adminUser = isAdmin();
  let html = '<div class="directory-grid">';

  sortedCounties.forEach(county => {
    const shops = byCounty[county];
    html += `
      <div class="county-card">
        <div class="county-header">
          <h3>📍 ${county}</h3>
          <span class="shop-count">${shops.length} shop${shops.length > 1 ? 's' : ''}</span>
        </div>
        <div class="shop-list">
    `;

    shops.forEach(shop => {
      const rating = shop.rating || 4.5;
      const stars = '⭐'.repeat(Math.round(rating));
      const lat = shop.lat;
      const lng = shop.lng || shop.lon;
      const shopData = JSON.stringify({ ...shop, lng }).replace(/"/g, '&quot;');

      html += `
        <div class="shop-item" onclick="showShopOnMap(${lat}, ${lng}, '${shop.name.replace(/'/g, "\\'")}')">
          <div class="shop-name">${shop.name}</div>
          <div class="shop-address">${shop.address || 'Address on map'}</div>
          <div class="shop-meta">
            <span class="shop-rating">${rating} ${stars}</span>
            ${shop.phone ? `<a href="tel:${shop.phone}" class="shop-phone" onclick="event.stopPropagation()">📞 ${shop.phone}</a>` : ''}
          </div>
          ${shop.website ? `<a href="${shop.website}" target="_blank" class="shop-website" onclick="event.stopPropagation()">🌐 Visit Website</a>` : ''}
          ${adminUser ? `
            <div class="shop-admin-actions" onclick="event.stopPropagation()">
              <button class="btn btn-sm btn-outline" onclick="openShopEditor(${shopData})">✏️ Edit</button>
              ${shop.id ? `<button class="btn btn-sm btn-danger" onclick="deleteShopFromDirectory('${shop.id}', '${shop.mode || 'sea'}')">🗑️ Delete</button>` : ''}
            </div>
          ` : ''}
        </div>
      `;
    });

    html += '</div></div>';
  });

  html += '</div>';

  // Add summary stats
  const totalShops = combinedShops.length;
  const counties = sortedCounties.length;
  const avgRating = (combinedShops.reduce((acc, s) => acc + (s.rating || 4.5), 0) / totalShops).toFixed(1);

  html = `
    <div class="directory-stats">
      <div class="stat-item">
        <span class="stat-value">${totalShops}</span>
        <span class="stat-label">Total Shops</span>
      </div>
      <div class="stat-item">
        <span class="stat-value">${counties}</span>
        <span class="stat-label">Counties</span>
      </div>
      <div class="stat-item">
        <span class="stat-value">⭐ ${avgRating}</span>
        <span class="stat-label">Avg Rating</span>
      </div>
      ${adminUser ? `
        <div class="stat-item">
          <button class="btn btn-primary btn-sm" onclick="openShopEditor(null)">➕ Add New Shop</button>
        </div>
      ` : ''}
    </div>
  ` + html;

  container.innerHTML = html;
}

window.showShopOnMap = (lat, lng, name) => {
  // Switch to home page and pan to shop location
  showPage('home');

  if (state.map) {
    state.map.setView([lat, lng], 15);

    // Add a temporary marker
    const shopIcon = L.divIcon({
      className: 'shop-marker',
      html: '🏪',
      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });

    const marker = L.marker([lat, lng], { icon: shopIcon }).addTo(state.map);
    marker.bindPopup(`<div class="shop-popup"><strong>${name}</strong><br>Tackle Shop</div>`).openPopup();

    // Remove marker after 30 seconds
    setTimeout(() => {
      state.map.removeLayer(marker);
    }, 30000);
  }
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
// Terms & Conditions Logic
// ============================================
window.openTermsModal = () => {
  document.getElementById('terms-modal').classList.add('active');
};

window.closeTermsModal = () => {
  document.getElementById('terms-modal').classList.remove('active');
};

window.openPrivacyModal = () => {
  document.getElementById('privacy-modal').classList.add('active');
};

window.closePrivacyModal = () => {
  document.getElementById('privacy-modal').classList.remove('active');
};

window.togglePasswordVisibility = () => {
  const passwordInput = document.getElementById('auth-password');
  const toggleBtn = document.getElementById('password-toggle-btn');

  if (passwordInput.type === 'password') {
    passwordInput.type = 'text';
    toggleBtn.textContent = '🙈'; // Hide icon
    toggleBtn.title = 'Hide Password';
  } else {
    passwordInput.type = 'password';
    toggleBtn.textContent = '👁️'; // Show icon
    toggleBtn.title = 'Show Password';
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

// Admin-managed locations stored in Firebase
let adminLocations = {
  sea: { piers: [], ramps: [], harbours: [], shops: [] },
  freshwater: { spots: [], parks: [], ramps: [], piers: [], shops: [] }
};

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
    body: "Hi Anglers,\n\nWe've just pushed a significant update to the Irish Fishing Hub!\n\nWhat's New:\n- 🤝 New Sponsor Banner: A sleek, scrolling display on the main dashboard showcasing local fishing businesses.\n- ⚡ Performance Boost: Faster load times for tide charts and community catches.\n- 📱 Refined Dashboard Layout: Our dashboard banner now spans the full screen with a modern, pill-shaped design.\n\n🤝 WE ARE OPEN FOR SPONSORS!\nAre you a local fishing shop, charter boat, or outdoor brand? We are now officially looking for sponsors to join our growing community of thousands of active Irish anglers.\n\nWhat sponsors get:\n- High-visibility dashboard placement.\n- Dedicated brand profiles with direct contact links.\n- Direct engagement with a targeted audience.\n\nIf you're interested in partnering with us, simply reply to this email or contact us at info@irishfishinghub.com!\n\nTight lines,\nThe Irish Fishing Hub Team"
  },
  legal: {
    subject: "Important: Updates to our Privacy and Terms ⚖️",
    body: "Dear Member,\n\nWe've recently updated our Privacy Policy and Terms & Conditions (Effective Feb 4, 2026).\n\nKey changes include:\n- Removal of all third-party advertising redirects\n- Updated data protection policies\n\nYou can review the updated documents via the links in the footer at the bottom of our website.\n\nThank you for being part of our community and helping us keep the Hub running."
  },
  custom: { subject: "", body: "" }
};

window.openEmailCenter = (email = null) => {
  if (!isAdmin()) return alert('Only admins can access the Communication Center.');
  const center = document.getElementById('admin-email-center');
  if (center) {
    center.style.display = 'block';
    emailTarget = email;

    if (email) {
      document.getElementById('email-total-members').innerHTML = `Single Recipient: <span style="color:var(--primary-color)">${email}</span>`;
      loadEmailTemplate('welcome');
    } else {
      document.getElementById('email-total-members').textContent = `${state.allUsers.length} Members`;
      loadEmailTemplate('update');
    }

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

window.broadcastEmailToAll = async () => {
  const subject = document.getElementById('email-subject').value.trim();
  const body = document.getElementById('email-body').value.trim();
  const statusEl = document.getElementById('email-status-text');

  if (!subject || !body) { alert('Please provide both a subject and a message body.'); return; }

  if (emailTarget) {
    // Single member email
    if (!confirm(`📤 SEND TO MEMBER\n\nThis will open Gmail with a pre-filled email to ${emailTarget}.\n\nClick OK to continue.`)) return;

    const mailtoLink = `mailto:${emailTarget}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoLink;

    statusEl.textContent = `✅ Gmail opened for ${emailTarget}`;
    document.getElementById('email-last-sent').textContent = new Date().toLocaleString('en-GB');
  } else {
    // Broadcast to all members
    if (!confirm(`🚀 BROADCAST TO ALL MEMBERS\n\nThis will open Gmail with ${state.allUsers.length} recipients in BCC.\n\nYou'll be able to review and send from Gmail.\n\nClick OK to continue.`)) return;

    // Collect all email addresses
    const allEmails = state.allUsers.map(u => u.email).join(',');

    // Use BCC to hide recipients from each other
    const mailtoLink = `mailto:?bcc=${encodeURIComponent(allEmails)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoLink;

    statusEl.textContent = `✅ Gmail opened with ${state.allUsers.length} recipients in BCC`;
    document.getElementById('email-last-sent').textContent = new Date().toLocaleString('en-GB');
  }
};

window.copyAllEmails = async () => {
  const statusEl = document.getElementById('email-status-text');
  try {
    if (emailTarget) {
      await navigator.clipboard.writeText(emailTarget);
      statusEl.textContent = `📋 Copied 1 email to clipboard`;
    } else {
      const allEmails = state.allUsers.map(u => u.email).join(', ');
      await navigator.clipboard.writeText(allEmails);
      statusEl.textContent = `📋 Copied ${state.allUsers.length} emails to clipboard`;
    }
  } catch (err) {
    console.error('Failed to copy emails: ', err);
    alert('Failed to copy emails to clipboard.');
  }
};

window.testEmailPreview = () => {
  const subject = document.getElementById('email-subject').value;
  const body = document.getElementById('email-body').value;
  const previewWindow = window.open('', '_blank');
  previewWindow.document.write(`
    <html><body style="font-family:sans-serif;padding:40px;background:#f4f4f4;">
      <div style="max-width:600px;margin:0 auto;background:white;padding:30px;border-radius:10px;">
        <h1 style="font-size:1.2rem;border-bottom:1px solid #eee;">${subject || '(No Subject)'}</h1>
        <div style="white-space:pre-wrap;line-height:1.6;">${body || '(No Body)'}</div>
      </div>
    </body></html>
  `);
};

// ============================================
// Species Guide - Data & Logic
// ============================================
const IRISH_FISH_SPECIES = [
  // Sea Fish
  { id: 'atlantic_mackerel', name: 'Atlantic Mackerel', scientific: 'Scomber scombrus', category: 'sea', habitat: 'Open water, coastal', size: '25-45cm', season: 'Jun - Oct', description: 'One of Ireland\'s most popular sport fish. Easily caught from piers and boats. Identified by distinctive wavy black stripes on a blue-green back. Excellent eating.', emoji: '🐟', record: '1.02 kg' },
  { id: 'european_bass', name: 'European Sea Bass', scientific: 'Dicentrarchus labrax', category: 'sea', habitat: 'Rocky shores, estuaries', size: '40-80cm', season: 'May - Nov', description: 'Prized sport and table fish. Silver body with a spiny dorsal fin. Found around rocky coastlines, piers, and estuaries. Catch-and-release encouraged for conservation.', emoji: '🐟', record: '7.94 kg' },
  { id: 'cod', name: 'Atlantic Cod', scientific: 'Gadus morhua', category: 'sea', habitat: 'Deep water, wrecks', size: '50-120cm', season: 'Oct - Mar', description: 'Large cold-water fish with a distinctive barbel on its chin. Found over wrecks and rough ground. Popular target for boat anglers. Mottled brown-green colouration.', emoji: '🐟', record: '19.96 kg' },
  { id: 'pollock', name: 'Pollock', scientific: 'Pollachius pollachius', category: 'sea', habitat: 'Reefs, wrecks, piers', size: '40-75cm', season: 'Apr - Oct', description: 'Common around rocky reefs and wrecks. Dark greenish-brown on top with a lighter belly. Strong fighters on light tackle. Good eating when fresh.', emoji: '🐟', record: '8.62 kg' },
  { id: 'coalfish', name: 'Coalfish (Saithe)', scientific: 'Pollachius virens', category: 'sea', habitat: 'Deep water, piers', size: '50-100cm', season: 'All year', description: 'Similar to pollock but darker in colour. Juveniles (called coalies) are common from piers. Larger specimens found in deeper water. Powerful fighters.', emoji: '🐟', record: '15.88 kg' },
  { id: 'wrasse_ballan', name: 'Ballan Wrasse', scientific: 'Labrus bergylta', category: 'sea', habitat: 'Rocky shores, kelp beds', size: '25-50cm', season: 'May - Oct', description: 'Colourful fish found in rocky areas. Varies from green to red-brown. Thick lips and strong teeth for crushing shells. Very popular with LRF anglers.', emoji: '🐟', record: '4.19 kg' },
  { id: 'conger_eel', name: 'Conger Eel', scientific: 'Conger conger', category: 'sea', habitat: 'Wrecks, rocky holes', size: '100-200cm', season: 'Jun - Oct', description: 'Largest eel species in Irish waters. Can grow over 2m long. Found in wrecks and rock crevices. Powerful and exciting to catch. Handle with care!', emoji: '🐍', record: '32.43 kg' },
  { id: 'ray_thornback', name: 'Thornback Ray', scientific: 'Raja clavata', category: 'sea', habitat: 'Sandy/muddy seabed', size: '60-100cm', season: 'Apr - Oct', description: 'Most common ray in Irish waters. Named for the thorny spines on its back and tail. Found over sandy and muddy ground. Excellent eating.', emoji: '🦈', record: '10.43 kg' },
  { id: 'plaice', name: 'Plaice', scientific: 'Pleuronectes platessa', category: 'sea', habitat: 'Sandy seabed', size: '25-50cm', season: 'Mar - Oct', description: 'Popular flatfish identified by orange or red spots on its brown upper side. Found on sandy beaches and banks. Caught by boat and shore anglers alike.', emoji: '🐟', record: '3.63 kg' },
  { id: 'dogfish_lesser', name: 'Lesser Spotted Dogfish', scientific: 'Scyliorhinus canicula', category: 'sea', habitat: 'Sandy/rocky seabed', size: '50-80cm', season: 'All year', description: 'Small shark common all around Ireland. Covered in dark spots. One of the most commonly caught sea fish, especially by beginners. Rough sandpaper-like skin.', emoji: '🦈', record: '1.71 kg' },
  { id: 'flounder', name: 'Flounder', scientific: 'Platichthys flesus', category: 'sea', habitat: 'Estuaries, sandy bays', size: '20-40cm', season: 'Sep - Mar', description: 'Flatfish that enters estuaries and even freshwater. Brown upper side. Common in harbours and river mouths. Good winter sport from the shore.', emoji: '🐟', record: '1.53 kg' },
  { id: 'whiting', name: 'Whiting', scientific: 'Merlangius merlangus', category: 'sea', habitat: 'Inshore, sandy seabed', size: '25-40cm', season: 'Sep - Mar', description: 'Silver-bodied fish common in winter months. Often caught in numbers from piers and beaches. Distinguished from pollack by its smaller mouth and lack of barbel.', emoji: '🐟', record: '2.89 kg' },
  { id: 'spurdog', name: 'Spurdog', scientific: 'Squalus acanthias', category: 'sea', habitat: 'Deep water, reefs', size: '60-100cm', season: 'May - Oct', description: 'Small shark with venomous spines in front of its dorsal fins. Once very common but now a protected species in many areas. Grey with white spots.', emoji: '🦈', record: '10.21 kg' },
  { id: 'blue_shark', name: 'Blue Shark', scientific: 'Prionace glauca', category: 'sea', habitat: 'Open ocean', size: '150-300cm', season: 'Jul - Oct', description: 'Beautiful pelagic shark that visits Irish waters in summer. Brilliant blue colour on its back. Catch-and-release only. Found offshore, mainly off the south and west coasts.', emoji: '🦈', record: '98 kg' },
  { id: 'garfish', name: 'Garfish', scientific: 'Belone belone', category: 'sea', habitat: 'Surface, coastal', size: '40-70cm', season: 'May - Sep', description: 'Slender fish with a distinctive elongated beak-like jaw. Swims near the surface. Fun to catch on light tackle. Has unusual green-coloured bones!', emoji: '🐟', record: '0.96 kg' },
  { id: 'haddock', name: 'Haddock', scientific: 'Melanogrammus aeglefinus', category: 'sea', habitat: 'Deep water, sandy seabed', size: '30-60cm', season: 'All year', description: 'Whitefish with a black lateral line and a dark thumbprint mark above the pectoral fin. Highly prized for eating.', emoji: '🐟', record: '4.85 kg' },
  { id: 'ling', name: 'Ling', scientific: 'Molva molva', category: 'sea', habitat: 'Wrecks, deep reefs', size: '80-150cm', season: 'All year', description: 'Long, eel-like body but part of the cod family. Found in deep water around wrecks. Very strong fighter.', emoji: '🐟', record: '24.15 kg' },
  { id: 'turbot', name: 'Turbot', scientific: 'Scophthalmus maximus', category: 'sea', habitat: 'Sandy/gravelly seabed', size: '40-80cm', season: 'May - Oct', description: 'Large, circular flatfish. Regarded as one of the finest table fish. Mottled brown skin mimics the seabed.', emoji: '🐟', record: '15.42 kg' },
  { id: 'grey_mullet', name: 'Thick-lipped Grey Mullet', scientific: 'Chelon labrosus', category: 'sea', habitat: 'Harbours, estuaries', size: '30-60cm', season: 'Jun - Oct', description: 'Hard-fighting silver fish found in calm harbour waters and estuaries. Known for being difficult to hook.', emoji: '🐟', record: '4.12 kg' },
  { id: 'scad', name: 'Scad (Horse Mackerel)', scientific: 'Trachurus trachurus', category: 'sea', habitat: 'Open water, coastal', size: '20-35cm', season: 'Jul - Oct', description: 'Similar to mackerel but with a line of hard scales along its side. Often caught in shoals alongside mackerel.', emoji: '🐟', record: '0.78 kg' },
  { id: 'tope', name: 'Tope', scientific: 'Galeorhinus galeus', category: 'sea', habitat: 'Coastal waters', size: '100-160cm', season: 'Jun - Oct', description: 'Slender shark that provides excellent sport for boat anglers. Powerful runs and high speed. Catch-and-release only.', emoji: '🦈', record: '30.12 kg' },

  // Freshwater Fish
  { id: 'brown_trout', name: 'Brown Trout', scientific: 'Salmo trutta', category: 'freshwater', habitat: 'Rivers, lakes, streams', size: '25-50cm', season: 'Mar - Sep', description: 'Ireland\'s most widespread freshwater game fish. Beautiful golden-brown with black and red spots. Found in clean rivers and lakes across the country. Excellent fly fishing.', emoji: '🐟', record: '11.73 kg' },
  { id: 'atlantic_salmon', name: 'Atlantic Salmon', scientific: 'Salmo salar', category: 'freshwater', habitat: 'Rivers (spawning)', size: '60-100cm', season: 'Jan - Sep', description: 'The king of Irish freshwater fish. Returns from the Atlantic to spawn in rivers. Silver in the sea, develops spots and colour in freshwater. License required.', emoji: '🐟', record: '25.79 kg' },
  { id: 'pike', name: 'Northern Pike', scientific: 'Esox lucius', category: 'freshwater', habitat: 'Lakes, slow rivers', size: '60-120cm', season: 'All year', description: 'Ireland\'s apex freshwater predator. Distinctive elongated body with a duck-bill mouth full of teeth. Ambush predator found in weedy lakes and rivers. Can grow very large.', emoji: '🐟', record: '19.15 kg' },
  { id: 'perch', name: 'European Perch', scientific: 'Perca fluviatilis', category: 'freshwater', habitat: 'Lakes, canals, rivers', size: '20-35cm', season: 'All year', description: 'Striking fish with bold dark vertical bars and bright orange-red fins. Common in lakes and canals. Excellent sport on light tackle. Schools around submerged structures.', emoji: '🐟', record: '2.72 kg' },
  { id: 'bream', name: 'Common Bream', scientific: 'Abramis brama', category: 'freshwater', habitat: 'Lakes, slow rivers', size: '30-50cm', season: 'May - Oct', description: 'Deep-bodied silver-bronze fish popular with coarse anglers. Forms large shoals in lakes and canals. Best fished with float or feeder methods. Very popular in competitions.', emoji: '🐟', record: '5.07 kg' },
  { id: 'roach', name: 'Roach', scientific: 'Rutilus rutilus', category: 'freshwater', habitat: 'Lakes, rivers, canals', size: '15-30cm', season: 'All year', description: 'Silver fish with red-orange fins. Very common in Irish stillwaters and canals. Often found in large shoals. Popular target for match anglers. Good introduction to coarse fishing.', emoji: '🐟', record: '1.18 kg' },
  { id: 'rudd', name: 'Rudd', scientific: 'Scardinius erythrophthalmus', category: 'freshwater', habitat: 'Weedy lakes, canals', size: '15-30cm', season: 'May - Sep', description: 'Similar to roach but more golden with brighter red fins. Feeds closer to the surface. Found in weedy lakes and ponds. Eye positioned higher on head than roach.', emoji: '🐟', record: '1.56 kg' },
  { id: 'tench', name: 'Tench', scientific: 'Tinca tinca', category: 'freshwater', habitat: 'Lakes, ponds', size: '30-50cm', season: 'May - Sep', description: 'Beautiful olive-green fish with small scales and a thick muscular body. Orange-red eyes. Associated with weedy warm-water lakes. Mucus-covered skin. Dawn and dusk feeder.', emoji: '🐟', record: '3.62 kg' },
  { id: 'sea_trout', name: 'Sea Trout', scientific: 'Salmo trutta (sea-run)', category: 'freshwater', habitat: 'Rivers, estuaries', size: '30-60cm', season: 'May - Sep', description: 'Sea-run form of the brown trout. Migrates to the sea then returns to freshwater to spawn. Silver colouration from sea feeding. Excellent night-fishing quarry.', emoji: '🐟', record: '5.56 kg' },

  // Shellfish
  { id: 'brown_crab', name: 'Brown Crab', scientific: 'Cancer pagurus', category: 'shellfish', habitat: 'Rocky shores, subtidal', size: '15-25cm (width)', season: 'Apr - Nov', description: 'The "edible crab" — most commercially important crab in Ireland. Distinctive pie-crust edge on the shell. Reddish-brown colour. Found in rocky areas. Excellent eating.', emoji: '🦀', record: '7+ kg' },
  { id: 'lobster', name: 'European Lobster', scientific: 'Homarus gammarus', category: 'shellfish', habitat: 'Rocky seabed, crevices', size: '25-50cm', season: 'May - Sep', description: 'Dark blue-black lobster found in rocky habitats all around Ireland. A premium seafood delicacy. Caught in baited pots. Can live for 60+ years.', emoji: '🦞', record: '5+ kg' },
  { id: 'dublin_bay_prawn', name: 'Dublin Bay Prawn', scientific: 'Nephrops norvegicus', category: 'shellfish', habitat: 'Muddy seabed', size: '15-25cm', season: 'All year', description: 'Also known as langoustine or Norway lobster. Despite the name, found all around Ireland in muddy seabeds. Key Irish fishery species. Delicious when fresh.', emoji: '🦐', record: 'N/A' },
  { id: 'velvet_crab', name: 'Velvet Swimming Crab', scientific: 'Necora puber', category: 'shellfish', habitat: 'Rocky shores', size: '6-10cm (width)', season: 'Apr - Oct', description: 'Aggressive little crab with bright red eyes and blue markings on its legs. Velvety texture on its shell. Common under rocks at low tide. Will pinch!', emoji: '🦀', record: 'N/A' },
  { id: 'common_shrimp', name: 'Common Shrimp', scientific: 'Crangon crangon', category: 'shellfish', habitat: 'Sandy/muddy estuaries', size: '3-7cm', season: 'All year', description: 'Small translucent brown shrimp found in estuaries and shallow sandy areas. Can be caught with a push net. Important food source for larger fish.', emoji: '🦐', record: 'N/A' },
  { id: 'native_oyster', name: 'Native Flat Oyster', scientific: 'Ostrea edulis', category: 'shellfish', habitat: 'Shallow bays, estuaries', size: '5-11cm', season: 'Sep - Apr', description: 'Ireland\'s native oyster with a flat, rounded shell. Famous from Galway Bay. Traditionally eaten raw with Guinness. Important aquaculture species. Protected in many areas.', emoji: '🦪', record: 'N/A' },
  { id: 'blue_mussel', name: 'Blue Mussel', scientific: 'Mytilus edulis', category: 'shellfish', habitat: 'Rocky intertidal', size: '5-10cm', season: 'Sep - Apr', description: 'Dark blue-black bivalve found in dense clusters on rocks, piers, and harbour walls all around Ireland. Filter feeder. Important commercial and recreational species.', emoji: '🐚', record: 'N/A' },
];

let speciesCurrentCategory = 'all';
let speciesSearchQuery = '';

// Render the species gallery
function renderSpeciesGallery() {
  const grid = document.getElementById('species-gallery-grid');
  if (!grid) return;

  let filtered = IRISH_FISH_SPECIES;

  // Filter by category
  if (speciesCurrentCategory !== 'all') {
    filtered = filtered.filter(s => s.category === speciesCurrentCategory);
  }

  // Filter by search
  if (speciesSearchQuery) {
    const q = speciesSearchQuery.toLowerCase();
    filtered = filtered.filter(s =>
      s.name.toLowerCase().includes(q) ||
      s.scientific.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      s.habitat.toLowerCase().includes(q)
    );
  }

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column: 1/-1; text-align:center; padding: 40px;">
      <div style="font-size:3rem; margin-bottom:16px;">🔍</div>
      <p>No species found matching your search.</p>
    </div>`;
    return;
  }

  grid.innerHTML = filtered.map(species => `
    <div class="species-card" onclick="openSpeciesDetail('${species.id}')">
      <div class="species-card-image" style="background:linear-gradient(135deg, ${getCategoryGradient(species.category)}); overflow:hidden; position:relative;">
        <img 
          src="assets/species/${species.id}.jpg" 
          alt="${species.name}"
          style="width:100%; height:100%; object-fit:cover; display:block;"
          onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
        >
        <div style="display:none; align-items:center; justify-content:center; width:100%; height:100%; position:absolute; top:0; left:0; font-size:4rem;">${species.emoji}</div>
      </div>
      <div class="species-card-body">
        <div class="species-card-name">${species.name}</div>
        <div class="species-card-scientific">${species.scientific}</div>
        <div class="species-card-tags">
          <span class="species-tag ${species.category}">${species.category === 'sea' ? '🌊 Sea' : species.category === 'freshwater' ? '🏞️ Freshwater' : '🦀 Shellfish'}</span>
          ${species.season !== 'All year' ? `<span class="species-tag sea" style="background:rgba(255,255,255,0.05);color:var(--text-muted);">📅 ${species.season}</span>` : ''}
        </div>
      </div>
    </div>
  `).join('');

}

function getCategoryGradient(category) {
  switch (category) {
    case 'sea': return 'rgba(0,136,255,0.15), rgba(0,212,255,0.05)';
    case 'freshwater': return 'rgba(0,255,136,0.15), rgba(0,200,100,0.05)';
    case 'shellfish': return 'rgba(255,171,0,0.15), rgba(255,120,0,0.05)';
    default: return 'rgba(0,136,255,0.15), rgba(0,212,255,0.05)';
  }
}

// Filter by category tab
window.filterSpeciesByCategory = function (category, btn) {
  speciesCurrentCategory = category;

  // Update active tab
  document.querySelectorAll('.species-tab').forEach(t => t.classList.remove('active'));
  if (btn) btn.classList.add('active');

  renderSpeciesGallery();
};

// Filter by search input
window.filterSpeciesGallery = function (query) {
  speciesSearchQuery = query;
  renderSpeciesGallery();
};

// Open species detail modal
window.openSpeciesDetail = function (speciesId) {
  const species = IRISH_FISH_SPECIES.find(s => s.id === speciesId);
  if (!species) return;

  // Remove existing modal if any
  const existingModal = document.getElementById('species-detail-modal');
  if (existingModal) existingModal.remove();

  const modal = document.createElement('div');
  modal.id = 'species-detail-modal';
  modal.className = 'modal active';
  modal.onclick = function (e) { if (e.target === modal) modal.remove(); };
  modal.innerHTML = `
    <div class="modal-content species-detail-modal-content">
      <div class="species-detail-image" style="background:linear-gradient(135deg, ${getCategoryGradient(species.category)}); overflow:hidden; position:relative;">
        <img 
          src="assets/species/${species.id}.jpg"
          alt="${species.name}"
          style="width:100%; height:100%; object-fit:cover; display:block;"
          onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
        >
        <div style="display:none; align-items:center; justify-content:center; width:100%; height:100%; position:absolute; top:0; left:0; font-size:6rem;">${species.emoji}</div>
      </div>
      <div class="species-detail-body">
        <h2>${species.name}</h2>
        <p class="scientific-name">${species.scientific}</p>
        <div class="species-info-grid">
          <div class="species-info-item">
            <span class="info-label">📏 Typical Size</span>
            <span class="info-value">${species.size}</span>
          </div>
          <div class="species-info-item">
            <span class="info-label">📅 Best Season</span>
            <span class="info-value">${species.season}</span>
          </div>
          <div class="species-info-item">
            <span class="info-label">🏠 Habitat</span>
            <span class="info-value">${species.habitat}</span>
          </div>
          <div class="species-info-item">
            <span class="info-label">🏷️ Category</span>
            <span class="info-value">${species.category === 'sea' ? '🌊 Sea Fish' : species.category === 'freshwater' ? '🏞️ Freshwater' : '🦀 Shellfish'}</span>
          </div>
          ${species.record ? `<div class="species-info-item" style="grid-column:1/-1;">
            <span class="info-label">🏆 Irish Record</span>
            <span class="info-value">${species.record}</span>
          </div>` : ''}
        </div>
        <p class="species-description">${species.description}</p>
        <div class="modal-actions" style="margin-top:20px;">
          <button class="btn btn-outline" onclick="document.getElementById('species-detail-modal').remove()">Close</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
};

// ============================================
// Species Guide - Photo Upload (removed AI)
// ============================================

// Integrate with showPage
(function patchShowPageForSpecies() {
  const origShowPage = window.showPage;
  window.showPage = function (pageId) {
    origShowPage(pageId);
    if (pageId === 'species') {
      renderSpeciesGallery();
    }
  };
})();

// ==========================================
// ONBOARDING WALKTHROUGH (Intro.js)
// ==========================================

function startWalkthrough() {
  // Ensure we are on the dashboard to start the tour perfectly
  if (!document.getElementById('page-home').classList.contains('active')) {
    showPage('home');
  }

  const headerHeight = document.querySelector('.navbar').offsetHeight;

  const intro = introJs();
  const isMobile = document.documentElement.clientWidth <= 768;

  let tourSteps = [];

  if (isMobile) {
    tourSteps = [
      {
        title: "Welcome to Irish Fishing Hub! 🎣",
        intro: "Let's take a quick tour of the app to help you catch more fish."
      },
      {
        title: "Sign Up / Log In 👤",
        intro: "Create a free account to log your catches, save favorite spots, and join the community."
      },
      {
        title: "Sea vs Freshwater 🌊🏞️",
        intro: "Toggle between coastal seawater tides or inland lakes. The map will instantly update to show relevant fishing spots."
      },
      {
        title: "Interactive Map 🗺️",
        intro: "You can click any pin on the map behind this tour to see real-time tides, weather, and fishing conditions for that exact location."
      },
      {
        title: "Map Layers 🗺️",
        intro: "Looking for a tackle shop or a boat ramp? Use these filters to turn different types of locations on or off."
      },
      {
        title: "Live Solunar Radar 🗺️⚡",
        intro: "Check out the Live Solunar Radar in the sidebar to see which fishing spots are hot right now with pulsing green sonar map overlays!"
      },
      {
        title: "Solunar Peak Feeding 🌙🐟",
        intro: "View the moon phase visualizer and exact daily major/minor feeding times, complete with sunrise/sunset and tide overlap alerts!"
      },
      {
        title: "Community Feed 👥",
        intro: "Check out the Community tab to see what other anglers are catching right now, or share your own catches!"
      },
      {
        title: "Species Guide 🐟",
        intro: "Browse Ireland's sea fish, freshwater fish, and shellfish in the Species Guide. Tap any species to see habitat, size, season, and Irish records!"
      }
    ];
  } else {
    tourSteps = [
      {
        title: "Welcome to Irish Fishing Hub! 🎣",
        intro: "Let's take a quick tour of the app to help you catch more fish."
      },
      {
        element: document.getElementById('login-btn'),
        title: "Sign Up / Log In 👤",
        intro: "Create a free account to log your catches, save favorite spots, and join the community.",
        position: "bottom"
      },
      {
        element: document.querySelector('.fishing-mode-toggle-wrapper'),
        title: "Sea vs Freshwater 🌊🏞️",
        intro: "Toggle between coastal seawater tides or inland lakes. The map will instantly update to show relevant fishing spots.",
        position: "bottom"
      },
      {
        title: "Interactive Map 🗺️",
        intro: "You can click any pin on the map behind this tour to see real-time tides, weather, and fishing conditions for that exact location.",
      },
      {
        element: document.getElementById('filter-toggle-btn'),
        title: "Map Layers 🗺️",
        intro: "Looking for a tackle shop or a boat ramp? Use these filters to turn different types of locations on or off.",
        position: "bottom"
      },
      {
        element: document.getElementById('hotspots-card'),
        title: "Live Solunar Radar 🗺️⚡",
        intro: "Our Live Solunar Radar scans all stations in real-time, showing currently active hotspots with Tide Peaks and pulsing green sonar map overlays!",
        position: "top"
      },
      {
        element: document.getElementById('solunar-card'),
        title: "Solunar Peak Feeding 🌙🐟",
        intro: "Use this premium astronomical engine to view the dynamic moon phase visual, circular activity index, and exact daily feeding windows overlapping tide changes!",
        position: "top"
      },
      {
        element: document.getElementById('nav-community'),
        title: "Community Feed 👥",
        intro: "Check out the Community tab to see what other anglers are catching right now, or share your own catches!",
        position: "top"
      },
      {
        element: document.getElementById('nav-species'),
        title: "Species Guide 🐟",
        intro: "Browse Ireland's sea fish, freshwater fish, and shellfish in the Species Guide. Tap any species to see habitat, size, season, and Irish records! Tight lines!",
        position: "top"
      }
    ];
  }

  intro.setOptions({
    showStepNumbers: false,
    showProgress: true,
    exitOnOverlayClick: true,
    exitOnEsc: true,
    nextLabel: 'Next',
    prevLabel: 'Back',
    doneLabel: 'Done',
    tooltipPosition: 'auto',
    scrollToElement: true,
    disableInteraction: true, // Prevents map/buttons from stealing focus
    scrollPadding: headerHeight + 20, // offset for fixed navbar
    steps: tourSteps
  });

  intro.oncomplete(function () {
    console.log("Walkthrough completed");
  });

  // Start the tour
  setTimeout(() => {
    intro.start();
  }, 300); // slight delay to ensure UI is ready
}

// Walkthrough trigger moved to auth signup sequence

// ============================================
// Social Login Handlers & Rate App Logic
// ============================================

window.handleSocialLogin = async function (provider) {
  if (provider !== 'Google') return;

  console.log(`Attempting Google login...`);

  try {
    let credential;

    // 1. Detect if we are on a native device or the web
    if (window.Capacitor && Capacitor.isNativePlatform()) {
      // NATIVE CODE (Android/iOS)
      const { GoogleSignIn } = Capacitor.Plugins;
      if (!GoogleSignIn) throw new Error('Google Sign-In plugin not found');

      const result = await GoogleSignIn.signIn();
      credential = firebase.auth.GoogleAuthProvider.credential(result.authentication.idToken);
    } else {
      // WEB CODE (Website/Browser)
      const googleProvider = new firebase.auth.GoogleAuthProvider();
      // Optional: Add scopes if needed
      // googleProvider.addScope('https://www.googleapis.com/auth/contacts.readonly');

      const result = await firebase.auth().signInWithPopup(googleProvider);
      credential = result.credential;
    }

    if (credential) {
      const userCredential = await firebase.auth().signInWithCredential(credential);
      const user = userCredential.user;

      // Fetch existing Firebase record first so assigned roles/badges aren't lost
      let existingFbData = {};
      if (firebaseDB) {
        try {
          const snap = await firebaseDB.ref('users/' + user.uid).once('value');
          if (snap.exists() && snap.val()) {
            existingFbData = snap.val();
          }
        } catch (e) {
          console.warn('Could not fetch existing Google user record:', e);
        }
      }

      if (existingFbData.active === false && !isRootAdminEmail(user.email)) {
        if (firebaseAuth) await firebaseAuth.signOut().catch(() => {});
        return alert('Your account has been deactivated. Please contact info@irishfishinghub.com if you believe this is a mistake.');
      }

      // Map Firebase user to our internal profile system while preserving role/badges
      const userData = normalizeUserRoleFields({
        ...existingFbData,
        id: user.uid,
        authUid: user.uid,
        name: existingFbData.name || user.displayName || user.email.split('@')[0],
        email: user.email.toLowerCase(),
        photoURL: user.photoURL,
        plan: existingFbData.plan || 'pro',
        betaProUser: existingFbData.betaProUser !== undefined ? existingFbData.betaProUser : true,
        remember: true
      });

      registerUserInSystem(userData);
      state.user = userData;
      saveLocalUserSession();
      updateAuthUI();

      closeAuthModal();
      showPage('home');
      alert(`Welcome, ${userData.name}!`);
    }

  } catch (err) {
    console.error(`Google login failed:`, err);
    alert(`Login Failed: ${err.message || 'Please use Email/Password for now.'}`);
  }
};

window.openRateModal = function () {
  const modal = document.getElementById('rate-modal');
  if (modal) {
    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('active'), 10);
  }
};

window.closeRateModal = function () {
  const modal = document.getElementById('rate-modal');
  if (modal) {
    modal.classList.remove('active');
    setTimeout(() => modal.style.display = 'none', 300);
  }
};

// ============================================
// Back Button Navigation Logic (Popstate)
// ============================================
window.addEventListener('popstate', (event) => {
  // 1. Close any open modals first before navigating pages
  const activeModals = Array.from(document.querySelectorAll('.modal')).filter(m =>
    m.classList.contains('active') ||
    m.style.display === 'block' ||
    m.style.display === 'flex'
  );

  if (activeModals.length > 0) {
    activeModals.forEach(m => {
      m.classList.remove('active');
      m.style.display = 'none';
    });

    // Fallback handlers if they have specific close functions
    if (typeof window.closeAuthModal === 'function' && document.getElementById('auth-modal')) window.closeAuthModal();
    if (typeof window.closePremiumModal === 'function' && document.getElementById('premium-modal')) window.closePremiumModal();
    if (typeof window.closeRateModal === 'function' && document.getElementById('rate-modal')) window.closeRateModal();
    if (typeof window.closeModal === 'function') window.closeModal();

    // Re-push the current page state to prevent the actual page changing next time
    const activePage = document.querySelector('.page.active');
    const pageId = activePage ? activePage.id.replace('page-', '') : 'home';
    window.history.pushState({ page: pageId }, '', '#' + pageId);
    return;
  }

  // 2. If no modals are open, navigate to the previous page
  if (event.state && event.state.page) {
    window.showPage(event.state.page, true);
  } else {
    window.showPage('home', true);
  }
});

// ============================================
// Depth Charts Map Functions
// ============================================
window.initDepthMap = function () {
  const container = document.getElementById('depth-map');
  if (!container || state.depthMap) return;

  state.depthMap = L.map('depth-map', {
    zoomControl: true,
    attributionControl: true
  }).setView([53.4, -8.2], 7); // Default to Ireland

  // Satellite Base Layer (ESRI World Imagery)
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: '&copy; Esri &mdash; Source: Esri, i-cubed',
    maxZoom: 18
  }).addTo(state.depthMap);

  // EMODnet Colored Depth (Displays heatmaps of drop-offs)
  L.tileLayer.wms('https://ows.emodnet-bathymetry.eu/wms', {
    layers: 'emodnet:mean_multicolour',
    format: 'image/png',
    transparent: true,
    opacity: 0.6
  }).addTo(state.depthMap);

  // EMODnet Bathymetry Contours (Displays lines with meter numbers)
  L.tileLayer.wms('https://ows.emodnet-bathymetry.eu/wms', {
    layers: 'emodnet:contours',
    format: 'image/png',
    transparent: true,
    attribution: 'Depth Data &copy; <a href="https://emodnet.ec.europa.eu">EMODnet Bathymetry</a>',
    maxZoom: 18
  }).addTo(state.depthMap);

  renderInlandDepths();

  console.log('Depth Maps initialized');
};

function renderInlandDepths() {
  if (!state.depthMap) return;

  const inlandPoints = [
    // Lough Derg (Shannon)
    { lat: 52.9667, lon: -8.3000, d: '14m' },
    { lat: 52.9231, lon: -8.3444, d: '28m' },
    { lat: 52.8833, lon: -8.3833, d: '10m' },
    { lat: 52.9900, lon: -8.2800, d: '8m' },
    // Lough Corrib
    { lat: 53.5000, lon: -9.3100, d: '42m' },
    { lat: 53.4500, lon: -9.2333, d: '20m' },
    { lat: 53.4000, lon: -9.1833, d: '3m' },
    { lat: 53.4300, lon: -9.2500, d: '15m' },
    // Lough Ree
    { lat: 53.5600, lon: -7.9500, d: '31m' },
    { lat: 53.5200, lon: -7.9800, d: '12m' },
    { lat: 53.4800, lon: -7.9500, d: '6m' },
    // Lower Lough Erne
    { lat: 54.4900, lon: -7.8600, d: '65m' },
    { lat: 54.4500, lon: -7.8000, d: '30m' },
    { lat: 54.4200, lon: -7.7500, d: '18m' }
  ];

  inlandPoints.forEach(pt => {
    const icon = L.divIcon({
      className: 'inland-depth-marker',
      html: `<div style="text-align: center; font-size: 0.75rem; font-weight: bold; color: white; background: rgba(0,0,0,0.5); border: 1px solid rgba(255,255,255,0.3); border-radius: 3px; padding: 1px 0; min-width: 25px;">${pt.d}</div>`,
      iconSize: [25, 18],
      iconAnchor: [12, 9]
    });
    L.marker([pt.lat, pt.lon], { icon }).addTo(state.depthMap);
  });
}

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

function initConnectionMonitoring() {
  const toast = document.getElementById('connection-toast');
  if (!toast) return;

  const showToast = (isOnline) => {
    const icon = toast.querySelector('.connection-toast-icon');
    const text = toast.querySelector('.connection-toast-text');

    if (isOnline) {
      toast.classList.add('online-state');
      icon.textContent = '💚';
      text.textContent = 'Back Online - Syncing live weather & community data!';

      // Show online state
      toast.classList.add('active');

      // Auto-hide online toast after 3.5 seconds
      setTimeout(() => {
        toast.classList.remove('active');
      }, 3500);

      // Sync weather & station data on back online
      if (typeof fetchAllLiveStationData === 'function') {
        fetchAllLiveStationData();
      }
    } else {
      toast.classList.remove('online-state');
      icon.textContent = '⚠️';
      text.textContent = 'Offline Mode - Local Tide calculations are functional!';
      toast.classList.add('active');
    }
  };

  // Listen for connection changes
  window.addEventListener('online', () => showToast(true));
  window.addEventListener('offline', () => showToast(false));

  // Check initial state (only show offline initially if offline)
  if (!navigator.onLine) {
    showToast(false);
  }
}

// ============================================
// Personal Logbook Logic
// ============================================
window.openLogbookModal = () => {
  if (!state.user) return;

  // Close profile modal if open
  closeProfileModal();

  const modal = document.getElementById('logbook-modal');
  if (modal) modal.classList.add('active');

  if (!state.logbookMap) {
    // Initialize map
    const defaultCenter = [53.3498, -6.2603]; // Dublin
    state.logbookMap = L.map('logbook-map', {
      zoomControl: false,
      attributionControl: false
    }).setView(defaultCenter, 6);

    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: '',
      maxZoom: 18,
      className: 'satellite-map-layer'
    }).addTo(state.logbookMap);

    // Add custom zoom control
    L.control.zoom({ position: 'bottomright' }).addTo(state.logbookMap);
  }

  // Invalidate size after modal transition completes to prevent grey tiles
  setTimeout(() => {
    state.logbookMap.invalidateSize();
    renderLogbookMarkers();
  }, 300);
};

window.closeLogbookModal = () => {
  const modal = document.getElementById('logbook-modal');
  if (modal) modal.classList.remove('active');
};

function renderLogbookMarkers() {
  if (!state.logbookMap || !state.user || !state.catches) return;

  // Clear existing markers
  if (state.logbookLayerGroup) {
    state.logbookMap.removeLayer(state.logbookLayerGroup);
  }

  state.logbookLayerGroup = L.layerGroup().addTo(state.logbookMap);

  const myCatches = state.catches.filter(c => c.authorId === state.user.id && c.lat && c.lng);

  if (myCatches.length === 0) return;

  const bounds = L.latLngBounds();

  myCatches.forEach(c => {
    const latlng = [c.lat, c.lng];
    bounds.extend(latlng);

    const marker = L.marker(latlng, {
      icon: L.divIcon({
        className: 'custom-community-marker',
        html: `<div style="font-size: 24px; filter: drop-shadow(0 0 5px rgba(0,212,255,0.8));">📍</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 24],
        popupAnchor: [0, -24]
      })
    });

    const displayPhoto = c.photo || c.image || '';
    const displayDetails = sanitizeHTML(c.details || c.notes || '');

    let popupContent = `<div class="catch-popup">`;
    if (displayPhoto) {
      popupContent += `<img src="${displayPhoto}" style="width:100%; height:120px; object-fit:cover; border-radius:4px; margin-bottom:8px;">`;
    }
    popupContent += `
      <h4 style="margin:0 0 5px 0; color:var(--text-main); font-size:1rem;">🎣 ${sanitizeHTML(c.species || 'Catch')}</h4>
      <p style="margin:0 0 5px 0; font-size:0.8rem; color:var(--text-secondary);">${c.date || getTimeAgo(c.id)}</p>
    `;

    if (c.loadout) {
      popupContent += `
        <div style="margin-bottom: 5px; padding: 4px; background: rgba(0, 212, 255, 0.05); border: 1px solid rgba(0, 212, 255, 0.15); border-radius: 4px; font-size: 0.75rem;">
          <strong style="color: var(--accent-primary);">🎒 ${sanitizeHTML(c.loadout.name)}</strong>
        </div>
      `;
    }

    if (displayDetails) {
      popupContent += `<p style="margin:0; font-size:0.85rem; color:var(--text-main);">${displayDetails}</p>`;
    }
    popupContent += `</div>`;

    marker.bindPopup(popupContent, {
      maxWidth: 250,
      minWidth: 200,
      className: 'dark-popup'
    });

    marker.addTo(state.logbookLayerGroup);
  });

  if (myCatches.length > 0) {
    state.logbookMap.fitBounds(bounds, { padding: [30, 30] });
  }
}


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

window.renderLeaderboard = () => {
  const podiumEl = document.getElementById('leaderboard-podium');
  const listEl = document.getElementById('leaderboard-list');
  if (!podiumEl || !listEl) return;

  // Aggregate user stats from all catches
  const userStats = {};

  (state.catches || []).forEach(c => {
    if (c.isPrivate) return;
    const authorId = c.authorId || c.userId;
    if (!authorId) return;

    if (!userStats[authorId]) {
      userStats[authorId] = {
        id: authorId,
        name: c.author || c.userName || 'Unknown Angler',
        catches: 0,
        likes: 0
      };
    }
    userStats[authorId].catches += 1;
    userStats[authorId].likes += (c.likes || 0);
  });

  // Build a quick admin ID set so we can filter them out
  const adminIds = new Set(
    (state.allUsers || []).filter(u => getUserRole(u) === 'admin').map(u => u.id)
  );

  // Calculate score: (Catches * 10) + (Likes * 2) — exclude admins
  const rankedUsers = Object.values(userStats)
    .filter(u => !adminIds.has(u.id))
    .map(u => ({
      ...u,
      score: (u.catches * 10) + (u.likes * 2)
    })).sort((a, b) => b.score - a.score);

  if (rankedUsers.length === 0) {
    podiumEl.innerHTML = '<div style="color:var(--text-muted); text-align:center; width: 100%;">No catches logged yet. Be the first to reach the podium!</div>';
    listEl.innerHTML = '';
    return;
  }

  // Find user details from state.allUsers to get badges/avatars if available
  rankedUsers.forEach(u => {
    if (state.allUsers) {
      const dbUser = state.allUsers.find(du => du.id === u.id);
      if (dbUser) {
        if (dbUser.avatar && dbUser.avatar.startsWith('data:image')) {
          u.avatarUrl = dbUser.avatar;
        }
        let badges = dbUser.badges || [];
        if (!Array.isArray(badges)) {
          badges = typeof badges === 'string' ? [badges] : Object.values(badges);
        }
        u.badges = badges;
      }
    }
  });

  // Render Podium (Top 3)
  const top3 = rankedUsers.slice(0, 3);

  // Reorder for Podium: 2nd, 1st, 3rd visually
  let podiumHtml = '';
  const getAvatarStyle = (u) => u && u.avatarUrl ? `background-image: url('${u.avatarUrl}'); color: transparent;` : '';
  const getAvatarText = (u) => u && u.avatarUrl ? '' : (u ? u.name.charAt(0).toUpperCase() : '?');

  // Place 2
  if (top3[1]) {
    podiumHtml += `
      <div class="podium-place second" onclick="viewUserProfile('${top3[1].id}')" style="cursor:pointer;">
        <div class="podium-rank">2</div>
        <div class="podium-avatar" style="${getAvatarStyle(top3[1])}">${getAvatarText(top3[1])}</div>
        <div class="podium-name">${sanitizeHTML(top3[1].name)}</div>
        <div class="podium-score">⭐ ${top3[1].score} pts</div>
      </div>
    `;
  } else {
    podiumHtml += `<div class="podium-place second" style="opacity:0.3;"><div class="podium-rank">2</div></div>`;
  }

  // Place 1
  if (top3[0]) {
    podiumHtml += `
      <div class="podium-place first" onclick="viewUserProfile('${top3[0].id}')" style="cursor:pointer;">
        <div class="podium-rank">1</div>
        <div class="podium-avatar" style="${getAvatarStyle(top3[0])}">${getAvatarText(top3[0])}</div>
        <div class="podium-name">${sanitizeHTML(top3[0].name)}</div>
        <div class="podium-score">🏆 ${top3[0].score} pts</div>
      </div>
    `;
  }

  // Place 3
  if (top3[2]) {
    podiumHtml += `
      <div class="podium-place third" onclick="viewUserProfile('${top3[2].id}')" style="cursor:pointer;">
        <div class="podium-rank">3</div>
        <div class="podium-avatar" style="${getAvatarStyle(top3[2])}">${getAvatarText(top3[2])}</div>
        <div class="podium-name">${sanitizeHTML(top3[2].name)}</div>
        <div class="podium-score">⭐ ${top3[2].score} pts</div>
      </div>
    `;
  } else {
    podiumHtml += `<div class="podium-place third" style="opacity:0.3;"><div class="podium-rank">3</div></div>`;
  }

  podiumEl.innerHTML = podiumHtml;

  // Render List (4th onwards)
  const restList = rankedUsers.slice(3, 50); // Limit to top 50

  if (restList.length > 0) {
    listEl.innerHTML = restList.map((u, index) => {
      const rank = index + 4;
      const badgeHtml = (u.badges && u.badges.includes('Pro Angler')) ? '🎣' : (u.badges && u.badges.includes('Ambassador') ? '🌟' : '');
      return `
        <div class="leaderboard-item" onclick="viewUserProfile('${u.id}')">
          <div class="lb-rank">#${rank}</div>
          <div class="lb-avatar" style="${getAvatarStyle(u)}">${getAvatarText(u)}</div>
          <div class="lb-info">
            <div class="lb-name">${sanitizeHTML(u.name)} ${badgeHtml}</div>
            <div class="lb-stats">${u.catches} Catches • ${u.likes} Likes</div>
          </div>
          <div class="lb-score-badge">${u.score} pts</div>
        </div>
      `;
    }).join('');
  } else {
    listEl.innerHTML = '<div style="color:var(--text-muted); text-align:center; padding: 20px;">Keep fishing to climb the ranks!</div>';
  }
};

// ==========================================
// CATCH ANALYTICS & INSIGHTS
// ==========================================
window.openAnalyticsModal = () => {
  const modal = document.getElementById('analytics-modal');
  if (modal) modal.classList.add('active');

  if (!state.user) return;
  const userEmail = state.user.email;
  
  let posts = (state.communityPosts || []).filter(p => p.email === userEmail);
  
  if (posts.length === 0) {
    document.getElementById('analytics-best-bait').textContent = 'No catches yet';
    document.getElementById('analytics-best-time').textContent = 'No catches yet';
    document.getElementById('analytics-top-species').textContent = 'No catches yet';
    return;
  }

  let baits = {};
  let hours = {};
  let speciesCount = {};

  posts.forEach(p => {
    const text = (p.text || '').toLowerCase();
    
    if (text.includes('lure') || text.includes('spinner')) baits['Lure/Spinner'] = (baits['Lure/Spinner'] || 0) + 1;
    else if (text.includes('mackerel') || text.includes('squid')) baits['Natural Bait'] = (baits['Natural Bait'] || 0) + 1;
    else if (text.includes('fly')) baits['Fly'] = (baits['Fly'] || 0) + 1;
    else baits['Unknown'] = (baits['Unknown'] || 0) + 1;

    if (text.includes('bass')) speciesCount['Sea Bass'] = (speciesCount['Sea Bass'] || 0) + 1;
    else if (text.includes('pike')) speciesCount['Pike'] = (speciesCount['Pike'] || 0) + 1;
    else if (text.includes('mackerel')) speciesCount['Mackerel'] = (speciesCount['Mackerel'] || 0) + 1;
    else if (text.includes('trout')) speciesCount['Trout'] = (speciesCount['Trout'] || 0) + 1;
    else speciesCount['Various'] = (speciesCount['Various'] || 0) + 1;

    if (p.timestamp) {
      const h = new Date(p.timestamp).getHours();
      if (h >= 5 && h < 12) hours['Morning'] = (hours['Morning'] || 0) + 1;
      else if (h >= 12 && h < 17) hours['Afternoon'] = (hours['Afternoon'] || 0) + 1;
      else if (h >= 17 && h < 21) hours['Evening'] = (hours['Evening'] || 0) + 1;
      else hours['Night'] = (hours['Night'] || 0) + 1;
    }
  });

  const getTop = (dict) => {
    let top = 'Not enough data';
    let max = 0;
    for (const [k, v] of Object.entries(dict)) {
      if (v > max && k !== 'Unknown' && k !== 'Various') { max = v; top = k; }
    }
    return max > 0 ? top : 'Not enough data';
  };

  document.getElementById('analytics-best-bait').textContent = getTop(baits);
  document.getElementById('analytics-best-time').textContent = getTop(hours);
  document.getElementById('analytics-top-species').textContent = getTop(speciesCount);
};

window.closeAnalyticsModal = () => {
  const modal = document.getElementById('analytics-modal');
  if (modal) modal.classList.remove('active');
};

// ==========================================
// FISHING CLUBS
// ==========================================
let allClubs = [];
let currentClubFilter = 'all';

window.openCreateClubModal = () => {
  if (!state.user) {
    alert("Please log in to create a club.");
    return openAuthModal();
  }
  document.getElementById('create-club-modal').classList.add('active');
};

window.closeCreateClubModal = () => {
  document.getElementById('create-club-modal').classList.remove('active');
};

window.createClub = async () => {
  if (!state.user) return;
  const name = document.getElementById('club-name-input').value.trim();
  const location = document.getElementById('club-location-input').value.trim();
  const desc = document.getElementById('club-desc-input').value.trim();
  const type = document.getElementById('club-type-input').value;

  if (!name || !location) {
    alert("Name and Location are required.");
    return;
  }

  const clubId = 'club_' + Date.now();
  const newClub = {
    id: clubId,
    name,
    location,
    type,
    description: desc,
    ownerEmail: state.user.email,
    ownerName: state.user.name || 'Angler',
    members: [state.user.email],
    createdAt: new Date().toISOString(),
    status: 'pending' // Admin approval required
  };

  try {
    await firebaseDB.ref('clubs/' + clubId).set(newClub);
    alert("Club creation requested! Waiting for admin approval.");
    closeCreateClubModal();
    document.getElementById('club-name-input').value = '';
    document.getElementById('club-location-input').value = '';
    document.getElementById('club-desc-input').value = '';
    loadClubsFromFirebase();
  } catch (err) {
    console.error("Error creating club:", err);
    alert("Failed to create club.");
  }
};

window.joinClub = async (clubId) => {
  if (!state.user) {
    alert("Please log in to join a club.");
    return openAuthModal();
  }
  const club = allClubs.find(c => c.id === clubId);
  if (!club) return;

  if (!club.members) club.members = [];
  if (club.members.includes(state.user.email)) {
    alert("You are already in this club!");
    return;
  }

  club.members.push(state.user.email);
  try {
    await firebaseDB.ref('clubs/' + clubId + '/members').set(club.members);
    alert("Joined club!");
    loadClubsFromFirebase();
  } catch (err) {
    console.error("Error joining club:", err);
    alert("Failed to join.");
  }
};

window.filterClubs = (filter) => {
  currentClubFilter = filter;
  document.getElementById('btn-all-clubs').classList.toggle('btn-outline', filter !== 'all');
  document.getElementById('btn-my-clubs').classList.toggle('btn-outline', filter !== 'my');
  renderClubs();
};

function renderClubs() {
  const grid = document.getElementById('clubs-grid');
  if (!grid) return;

  let approvedClubs = allClubs.filter(c => c.status === 'approved' || (state.user && state.user.isAdmin) || (state.user && c.ownerEmail === state.user.email));
  let filtered = approvedClubs;
  if (currentClubFilter === 'my' && state.user) {
    filtered = approvedClubs.filter(c => c.members && c.members.includes(state.user.email));
  } else if (currentClubFilter === 'my') {
    filtered = []; // Not logged in
  }

  if (filtered.length === 0) {
    grid.innerHTML = '<p style="text-align: center; color: var(--text-muted); width: 100%;">No clubs found.</p>';
    return;
  }

  grid.innerHTML = filtered.map(c => {
    const isMember = state.user && c.members && c.members.includes(state.user.email);
    const isOwner = state.user && c.ownerEmail === state.user.email;
    const isAdmin = state.user && state.user.isAdmin;
    const memberCount = c.members ? c.members.length : 1;
    const latestAnn = (c.announcements && c.announcements.length > 0) ? c.announcements[c.announcements.length - 1] : null;

    return `
      <div style="background: var(--bg-card); border: 1px solid var(--border-glass); border-radius: 12px; padding: 20px; display: flex; flex-direction: column;">
        <h3 style="margin: 0 0 5px 0;">${sanitizeHTML(c.name)} ${c.status === 'pending' ? '<span style="font-size:0.7rem;color:var(--accent-warning);border:1px solid var(--accent-warning);padding:2px 5px;border-radius:4px;vertical-align:middle;">PENDING</span>' : ''}</h3>
        <p style="color: var(--text-muted); font-size: 0.85rem; margin: 0 0 10px 0;">📍 ${sanitizeHTML(c.location)} • ${sanitizeHTML(c.type || 'Fishing')}</p>
        <p style="font-size: 0.9rem; flex: 1;">${sanitizeHTML(c.description || 'No description')}</p>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 15px; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 15px;">
          <span style="font-size: 0.85rem; color: var(--text-muted);">👥 ${memberCount} Members</span>
          <div style="display: flex; gap: 5px; align-items: center;">
            ${isOwner ? `<button class="btn btn-sm btn-outline" onclick="openManageClubModal('${c.id}')" style="border-color:var(--accent-primary); color:var(--accent-primary);">⚙️ Manage</button>` : ''}
            ${(isMember || isAdmin) ? 
              `<button class="btn btn-sm btn-primary" onclick="openClubHubModal('${c.id}')">View Club</button>` : 
              `<button class="btn btn-sm btn-outline" onclick="joinClub('${c.id}')">Join Club</button>`
            }
          </div>
        </div>
      </div>
    `;
  }).join('');
}

async function loadClubsFromFirebase() {
  try {
    const snap = await firebaseDB.ref('clubs').once('value');
    const data = snap.val();
    if (data) {
      allClubs = Object.values(data).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else {
      allClubs = [];
    }
    renderClubs();
    if (document.getElementById('page-admin')?.style.display === 'block' && typeof loadAdminPendingClubs === 'function') {
      loadAdminPendingClubs();
    }
  } catch (err) {
    console.error("Error loading clubs:", err);
  }
}

(function patchShowPageForClubs() {
  const origShowPage = window.showPage;
  window.showPage = function (pageId) {
    if (origShowPage) origShowPage(pageId);
    if (pageId === 'clubs') {
      loadClubsFromFirebase();
    }
  };
})();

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

// Hook into existing showPage to load admin pending clubs when staff tab is opened
(function patchShowPageForAdminClubs() {
  const origShowPage = window.showPage;
  window.showPage = function (pageId) {
    if (origShowPage) origShowPage(pageId);
    if (pageId === 'admin' && isStaff()) {
      if (!allClubs || allClubs.length === 0) {
        loadClubsFromFirebase();
      } else {
        loadAdminPendingClubs();
      }
    }
  };
})();

// ==========================================
// NOTIFICATIONS SYSTEM
// ==========================================
window.sendNotification = async (target, title, message, senderId = null) => {
  if (!firebaseDB || !target) return false;
  try {
    let uid = target;
    // Legacy support: if target contains @, look up the email
    if (target.includes && target.includes('@')) {
      const snap = await firebaseDB.ref('users').orderByChild('email').equalTo(target).once('value');
      if (snap.exists()) {
        uid = Object.keys(snap.val())[0];
      } else {
        return false;
      }
    }
    
    if (uid) {
      const notifId = 'notif_' + Date.now();
      await firebaseDB.ref(`users/${uid}/notifications/${notifId}`).set({
        title,
        message,
        timestamp: Date.now(),
        read: false,
        senderId: senderId || null
      });
      return true;
    }
    return false;
  } catch(e) { 
    console.error("Error sending notification:", e); 
    return false;
  }
};

let unreadNotifs = 0;
let unreadMsgs = 0;
function updateUnreadBadge() {
  const badgeEl = document.getElementById('notification-badge');
  if (!badgeEl) return;
  const total = unreadNotifs + unreadMsgs;
  if (total > 0) {
    badgeEl.textContent = total;
    badgeEl.style.display = 'flex';
  } else {
    badgeEl.style.display = 'none';
  }
}

window.listenForNotifications = (userId) => {
  if (!userId || !firebaseDB) return;
  firebaseDB.ref(`users/${userId}/notifications`).on('value', (snap) => {
    const data = snap.val();
    let unreadCount = 0;
    const listEl = document.getElementById('notification-list');
    const containerEl = document.getElementById('profile-notifications');
    const badgeEl = document.getElementById('notification-badge');
    
    if (data) {
      const notifs = Object.entries(data).map(([id, val]) => ({id, ...val})).sort((a,b) => b.timestamp - a.timestamp);
      unreadNotifs = notifs.filter(n => !n.read).length;
      updateUnreadBadge();
      
      if (notifs.length > 0) {
        if(containerEl) containerEl.style.display = 'block';
        if(listEl) listEl.innerHTML = notifs.map(n => `
          <div style="background: rgba(0,0,0,0.3); padding: 10px; border-radius: 6px; border-left: 3px solid ${n.read ? 'rgba(255,255,255,0.1)' : '#ffab00'}; margin-bottom: 5px;">
            <strong style="font-size: 0.95rem; display: block; margin-bottom: 3px; color: ${n.read ? 'var(--text-main)' : '#ffab00'};">${sanitizeHTML(n.title)}</strong>
            <span style="font-size: 0.85rem; color: var(--text-muted);">${sanitizeHTML(n.message).replace(/\n/g, '<br>')}</span>
          </div>
        `).join('');
      } else {
        if(containerEl) containerEl.style.display = 'none';
      }
    } else {
      unreadNotifs = 0;
      updateUnreadBadge();
      if(containerEl) containerEl.style.display = 'none';
    }
  });
};

window.listenForMessages = (userId) => {
  if (!userId || !firebaseDB) return;
  firebaseDB.ref(`users/${userId}/messages`).on('value', (snap) => {
    const data = snap.val();
    const listEl = document.getElementById('messages-list');
    const containerEl = document.getElementById('profile-messages');
    
    if (data) {
      const msgs = Object.entries(data).map(([id, val]) => ({id, ...val})).sort((a,b) => b.timestamp - a.timestamp);
      unreadMsgs = msgs.filter(m => !m.read).length;
      updateUnreadBadge();
      
      if (msgs.length > 0) {
        if(containerEl) containerEl.style.display = 'block';
        if(listEl) listEl.innerHTML = msgs.map(n => `
          <div style="background: rgba(0,0,0,0.3); padding: 10px; border-radius: 6px; border-left: 3px solid ${n.read ? 'rgba(255,255,255,0.1)' : '#00d4ff'}; margin-bottom: 5px; position: relative; cursor: pointer;" onclick="openPrivateChatModal('${n.id}', '${n.otherUserId}', '${encodeURIComponent(n.title)}')">
            <button class="btn btn-xs" style="position: absolute; top: 10px; right: 10px; padding: 2px 6px; background: transparent; border: 1px solid #ff4d4d; color: #ff4d4d; font-size: 0.7rem;" onclick="event.stopPropagation(); deleteMessage('${n.id}')">✕</button>
            <strong style="font-size: 0.95rem; display: block; margin-bottom: 3px; color: ${n.read ? 'var(--text-main)' : '#00d4ff'}; padding-right: 25px;">${sanitizeHTML(n.title)}</strong>
            <span style="font-size: 0.85rem; color: var(--text-muted);">${sanitizeHTML(n.lastMessage || '').replace(/\n/g, '<br>')}</span>
            <div style="font-size: 0.7rem; color: var(--text-muted); margin-top: 5px;">${new Date(n.timestamp).toLocaleDateString()}</div>
          </div>
        `).join('');
      } else {
        if(containerEl) containerEl.style.display = 'none';
      }
    } else {
      unreadMsgs = 0;
      updateUnreadBadge();
      if(containerEl) containerEl.style.display = 'none';
    }
  });
};

window.deleteMessage = async (msgId) => {
  if (!state.user || !firebaseDB) return;
  try {
    await firebaseDB.ref(`users/${state.user.id}/messages/${msgId}`).remove();
  } catch(e) {}
};

window.clearNotifications = async () => {
  if (!state.user || !state.user.id) return;
  try {
    await firebaseDB.ref(`users/${state.user.id}/notifications`).remove();
  } catch(e) {}
};

// Hook into openProfileModal to mark notifications as read when viewed
(function patchProfileModalForNotifications() {
  const origOpenProfileModal = window.openProfileModal;
  window.openProfileModal = function() {
    if (origOpenProfileModal) origOpenProfileModal();
    if (state.user && state.user.id && firebaseDB) {
      firebaseDB.ref(`users/${state.user.id}/notifications`).once('value', (snap) => {
        const data = snap.val();
        if (data) {
          let updates = {};
          Object.keys(data).forEach(k => {
            if (!data[k].read) updates[`${k}/read`] = true;
          });
          if (Object.keys(updates).length > 0) {
            firebaseDB.ref(`users/${state.user.id}/notifications`).update(updates);
          }
        }
      });
    }
  };
})();

// Initialize listener when user state changes
let _notifListenerAttached = false;
setInterval(() => {
  if (state.user && state.user.id && !_notifListenerAttached) {
    _notifListenerAttached = true;
    listenForNotifications(state.user.id);
    listenForMessages(state.user.id);
  } else if (!state.user && _notifListenerAttached) {
    _notifListenerAttached = false;
  }
}, 3000);

// ==========================================
// ADMIN SUPPORT TICKET
// ==========================================
window.adminOpenSupportTicket = (userId, userName) => {
  if (!isStaff()) return;
  openAdminReply(userId);
};

// ==========================================
// CLUB MANAGEMENT (OWNER)
// ==========================================
let currentManageClubId = null;

window.openManageClubModal = (clubId) => {
  const club = allClubs.find(c => c.id === clubId);
  if (!club || !state.user || (club.ownerEmail !== state.user.email && !isAdmin())) return;

  currentManageClubId = clubId;
  document.getElementById('manage-club-title').textContent = '⚙️ Manage ' + sanitizeHTML(club.name);
  const nameInput = document.getElementById('manage-club-name');
  if (nameInput) nameInput.value = club.pendingNameChange || club.name || '';
  document.getElementById('manage-club-desc').value = club.description || '';
  
  renderManageClubAnnouncements();
  renderManageClubMembers();

  document.getElementById('manage-club-modal').classList.add('active');
};

window.closeManageClubModal = () => {
  currentManageClubId = null;
  document.getElementById('manage-club-modal').classList.remove('active');
};

window.updateClubDetails = async () => {
  if (!currentManageClubId) return;
  const club = allClubs.find(c => c.id === currentManageClubId);
  if (!club) return;
  const desc = document.getElementById('manage-club-desc').value.trim();
  const nameInput = document.getElementById('manage-club-name');
  const newName = nameInput ? nameInput.value.trim() : null;

  try {
    let updates = {};
    if (desc !== club.description) updates['description'] = desc;
    
    if (newName && newName !== club.name && newName !== club.pendingNameChange) {
      updates['pendingNameChange'] = newName;
    }

    if (Object.keys(updates).length > 0) {
      await firebaseDB.ref(`clubs/${currentManageClubId}`).update(updates);
      if (updates.pendingNameChange) {
        alert('Details updated. Your club name change request has been submitted for admin approval.');
      } else {
        alert('Club details updated!');
      }
      loadClubsFromFirebase();
    }
  } catch (err) { console.error(err); }
};

window.postClubAnnouncement = async () => {
  if (!currentManageClubId) return;
  const club = allClubs.find(c => c.id === currentManageClubId);
  const input = document.getElementById('manage-club-announcement');
  const text = input.value.trim();
  if (!text || !club) return;

  const annId = 'ann_' + Date.now();
  const announcement = { id: annId, text, timestamp: Date.now() };

  try {
    if (!club.announcements) club.announcements = [];
    club.announcements.push(announcement);
    await firebaseDB.ref(`clubs/${currentManageClubId}/announcements`).set(club.announcements);
    
    if (club.members) {
      club.members.forEach(memberEmail => {
        if (memberEmail !== state.user.email) {
          sendNotification(memberEmail, `📢 ${club.name}`, text);
        }
      });
    }

    input.value = '';
    renderManageClubAnnouncements();
    loadClubsFromFirebase();
  } catch (err) { console.error(err); }
};

function renderManageClubAnnouncements() {
  const list = document.getElementById('manage-club-announcements-list');
  const club = allClubs.find(c => c.id === currentManageClubId);
  if (!club || !list) return;

  const anns = club.announcements || [];
  if (anns.length === 0) {
    list.innerHTML = '<p style="color:var(--text-muted);font-size:0.85rem;">No announcements yet.</p>';
    return;
  }
  
  list.innerHTML = [...anns].reverse().map(a => {
    const d = new Date(a.timestamp).toLocaleString('en-GB', { day: '2-digit', month: 'short' });
    return `
      <div style="background: rgba(255,255,255,0.05); padding: 10px; border-radius: 6px; display: flex; justify-content: space-between; align-items: flex-start;">
        <span style="font-size:0.9rem;">${sanitizeHTML(a.text)}</span>
        <span style="font-size:0.75rem; color:var(--text-muted); margin-left:10px; white-space: nowrap;">${d}</span>
      </div>
    `;
  }).join('');
}

function renderManageClubMembers() {
  const list = document.getElementById('manage-club-members-list');
  const club = allClubs.find(c => c.id === currentManageClubId);
  if (!club || !list) return;

  const members = club.members || [];
  list.innerHTML = members.map(mEmail => {
    const isOwner = mEmail === club.ownerEmail;
    return `
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.05);">
        <span style="font-size: 0.9rem;">${sanitizeHTML(mEmail)} ${isOwner ? '<span style="font-size:0.7rem;color:var(--accent-primary);border:1px solid var(--accent-primary);padding:1px 4px;border-radius:4px;margin-left:5px;">OWNER</span>' : ''}</span>
        ${!isOwner ? `<button class="btn btn-xs btn-outline" style="color:var(--accent-danger);border-color:var(--accent-danger);" onclick="kickClubMember('${mEmail}')">Kick</button>` : ''}
      </div>
    `;
  }).join('');
}

window.kickClubMember = async (memberEmail) => {
  if (!currentManageClubId) return;
  if (!confirm(`Are you sure you want to remove ${memberEmail} from the club?`)) return;

  const club = allClubs.find(c => c.id === currentManageClubId);
  if (!club) return;

  club.members = club.members.filter(m => m !== memberEmail);
  try {
    await firebaseDB.ref(`clubs/${currentManageClubId}/members`).set(club.members);
    sendNotification(memberEmail, 'Club Update', `You have been removed from ${club.name}.`);
    renderManageClubMembers();
    loadClubsFromFirebase();
  } catch (err) { console.error(err); }
};

window.switchRegRegion = (region) => {
  const ieBtn = document.getElementById('btn-reg-ie');
  const ukBtn = document.getElementById('btn-reg-uk');
  const ieContent = document.getElementById('reg-ie-content');
  const ukContent = document.getElementById('reg-uk-content');
  
  if (!ieBtn || !ukBtn || !ieContent || !ukContent) return;

  if (region === 'ie') {
    ieBtn.classList.replace('btn-outline', 'btn-primary');
    ukBtn.classList.replace('btn-primary', 'btn-outline');
    ieContent.style.display = 'block';
    ukContent.style.display = 'none';
  } else {
    ukBtn.classList.replace('btn-outline', 'btn-primary');
    ieBtn.classList.replace('btn-primary', 'btn-outline');
    ukContent.style.display = 'block';
    ieContent.style.display = 'none';
  }
};

// ============================================
// Club Hub Logic
// ============================================

let currentClubId = null;
let clubHubListeners = [];

window.openClubHubModal = (clubId) => {
  currentClubId = clubId;
  const club = allClubs.find(c => c.id === clubId);
  if (!club) return;
  
  document.getElementById('club-hub-title').innerText = club.name + ' Hub';
  
  const annDiv = document.getElementById('club-hub-announcement');
  if (club.announcements && club.announcements.length > 0) {
    const latestAnn = club.announcements[club.announcements.length - 1];
    annDiv.innerHTML = `<strong style="color:#ffab00; font-size:0.8rem; display:block; margin-bottom:3px;">📢 Latest Announcement</strong><span style="font-size:0.85rem; color:var(--text-main);">${sanitizeHTML(latestAnn.text)}</span>`;
    annDiv.style.display = 'block';
  } else {
    annDiv.style.display = 'none';
  }

  document.getElementById('club-hub-modal').classList.add('active');
  // Show Feed by default
  switchClubTab('feed');
  
  // Set up realtime listeners for this club
  setupClubListeners(clubId);
};

window.closeClubHubModal = () => {
  document.getElementById('club-hub-modal').classList.remove('active');
  // Detach listeners
  clubHubListeners.forEach(ref => ref.off());
  clubHubListeners = [];
  currentClubId = null;
};

window.switchClubTab = (tabId) => {
  document.querySelectorAll('.club-tab').forEach(t => {
    t.classList.remove('active');
    t.style.borderBottom = 'none';
    t.style.color = 'var(--text-muted)';
  });
  const activeBtn = document.getElementById('club-tab-' + tabId);
  activeBtn.classList.add('active');
  activeBtn.style.borderBottom = '2px solid var(--accent-primary)';
  activeBtn.style.color = 'var(--text-main)';

  document.querySelectorAll('.club-view').forEach(v => v.style.display = 'none');
  document.getElementById('club-view-' + tabId).style.display = 'block';

  const club = allClubs.find(c => c.id === currentClubId);
  const isOwner = club && state.user && club.ownerEmail === state.user.email;
  
  if (tabId === 'events') {
    document.getElementById('club-events-admin').style.display = isOwner ? 'block' : 'none';
  }
};

function setupClubListeners(clubId) {
  const club = allClubs.find(c => c.id === clubId);
  const isOwner = club && state.user && club.ownerEmail === state.user.email;
  const canDelete = isOwner || isStaff();

  // Chat / Feed
  const chatRef = firebaseDB.ref('clubs/' + clubId + '/chat');
  chatRef.limitToLast(50).on('value', snap => {
    const chatList = document.getElementById('club-chat-list');
    const data = snap.val();
    if (!data) {
      chatList.innerHTML = '<p style="color:var(--text-muted);text-align:center;">No messages yet. Say hi!</p>';
      return;
    }
    const msgs = Object.keys(data).map(k => ({...data[k], id: k})).sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp));
    chatList.innerHTML = msgs.map(m => `
      <div style="background: rgba(0,0,0,0.2); padding: 10px; border-radius: 8px;">
        <strong style="color: var(--accent-primary); font-size: 0.85rem;">${sanitizeHTML(m.authorName)}</strong>
        <span style="color: var(--text-muted); font-size: 0.7rem; float: right;">${new Date(m.timestamp).toLocaleString()}</span>
        <p style="margin: 5px 0 0 0; font-size: 0.9rem;">${sanitizeHTML(m.text)}</p>
        <div style="text-align:right; margin-top:5px;">
           <button class="btn btn-xs btn-outline" style="font-size:0.6rem; padding:2px 6px;" onclick="reportClubContent('chat', '${clubId}', '${m.id}', '${sanitizeHTML(m.text).replace(/'/g, '\\\'')}', '${sanitizeHTML(m.authorName)}')">Report</button>
           ${canDelete ? `<button class="btn btn-xs btn-danger" style="font-size:0.6rem; padding:2px 6px; margin-left:5px;" onclick="deleteClubContent('chat', '${clubId}', '${m.id}')">Delete</button>` : ''}
        </div>
      </div>
    `).join('');
  });
  clubHubListeners.push(chatRef);

  // Catches
  const catchesRef = firebaseDB.ref('clubs/' + clubId + '/catches');
  catchesRef.on('value', snap => {
    const list = document.getElementById('club-catches-list');
    const data = snap.val();
    if (!data) {
      list.innerHTML = '<p style="color:var(--text-muted);text-align:center;grid-column:1/-1;">No club catches yet.</p>';
      return;
    }
    const catches = Object.keys(data).map(k => ({...data[k], id: k})).sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp));
    list.innerHTML = catches.map(c => `
      <div style="background: rgba(0,0,0,0.2); border-radius: 8px; overflow: hidden; border: 1px solid rgba(255,255,255,0.05); position:relative;">
        ${c.photo ? `<img src="${c.photo}" style="width:100%; height:120px; object-fit:cover;" onclick="openImageModal('${c.photo}')">` : ''}
        <div style="padding: 8px;">
          <strong style="display:block; font-size:0.9rem; color:var(--text-main);">${sanitizeHTML(c.species)}</strong>
          <span style="font-size:0.75rem; color:var(--text-muted);">${sanitizeHTML(c.weight)}</span>
          <div style="margin-top:5px; font-size:0.75rem; color:var(--accent-primary);">by ${sanitizeHTML(c.authorName)}</div>
        </div>
        <div style="padding: 0 8px 8px 8px; display:flex; justify-content:flex-end; gap:5px;">
           <button class="btn btn-xs btn-outline" style="font-size:0.6rem; padding:2px 6px;" onclick="reportClubContent('catch', '${clubId}', '${c.id}', '${sanitizeHTML(c.species).replace(/'/g, '\\\'')}', '${sanitizeHTML(c.authorName)}')">Report</button>
           ${canDelete ? `<button class="btn btn-xs btn-danger" style="font-size:0.6rem; padding:2px 6px;" onclick="deleteClubContent('catches', '${clubId}', '${c.id}')">Delete</button>` : ''}
        </div>
      </div>
    `).join('');
  });
  clubHubListeners.push(catchesRef);

  // Events
  const eventsRef = firebaseDB.ref('clubs/' + clubId + '/events');
  eventsRef.on('value', snap => {
    const list = document.getElementById('club-events-list');
    const data = snap.val();
    if (!data) {
      list.innerHTML = '<p style="color:var(--text-muted);text-align:center;">No upcoming events or hunts.</p>';
      return;
    }
    const evts = Object.keys(data).map(k => ({...data[k], id: k})).sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp));
    list.innerHTML = evts.map(e => `
      <div style="background: linear-gradient(135deg, rgba(0,212,255,0.1), rgba(0,0,0,0.2)); border-left: 4px solid var(--accent-primary); padding: 15px; border-radius: 8px;">
        <h4 style="margin: 0 0 5px 0; color: #fff;">${sanitizeHTML(e.title)}</h4>
        <p style="margin: 0; font-size: 0.9rem; color: var(--text-secondary);">${sanitizeHTML(e.description)}</p>
        <span style="display:block; margin-top: 10px; font-size: 0.75rem; color: var(--text-muted);">Posted ${new Date(e.timestamp).toLocaleDateString()}</span>
        <div style="text-align:right; margin-top:5px;">
           ${canDelete ? `<button class="btn btn-xs btn-danger" style="font-size:0.6rem; padding:2px 6px;" onclick="deleteClubContent('events', '${clubId}', '${e.id}')">Delete</button>` : ''}
        </div>
      </div>
    `).join('');
  });
  clubHubListeners.push(eventsRef);
}

window.deleteClubContent = async (type, clubId, contentId) => {
  if (!confirm("Are you sure you want to delete this?")) return;
  try {
    await firebaseDB.ref('clubs/' + clubId + '/' + type + '/' + contentId).remove();
    if (isStaff()) {
      logModerationAction('Club Content Deleted', `Deleted club ${type} item (${contentId}) in club ${clubId}`, clubId);
    }
  } catch (err) {
    console.error(err);
    alert("Failed to delete.");
  }
};

window.reportClubContent = async (type, clubId, contentId, contentPreview, authorName) => {
  if (!state.user) return alert("You must be logged in to report.");
  const reason = prompt("Reason for reporting:");
  if (!reason) return;
  const report = {
    id: 'report_' + Date.now(),
    type: 'club_' + type,
    clubId: clubId,
    contentId: contentId,
    postText: contentPreview,
    postAuthor: authorName,
    reportedBy: state.user.name,
    reportedById: state.user.id || state.user.uid || state.user.email,
    reportReason: reason,
    reportDate: Date.now(),
    status: 'pending'
  };
  try {
    await firebaseDB.ref('reportedComments/' + report.id).set(report);
    alert("Reported successfully. Admins will review it.");
  } catch(e) {
    alert("Failed to report.");
  }
};


window.postClubChat = async () => {
  if (!currentClubId || !state.user) return;
  const input = document.getElementById('club-chat-input');
  const text = input.value.trim();
  if (!text) return;

  try {
    const chatRef = firebaseDB.ref('clubs/' + currentClubId + '/chat').push();
    await chatRef.set({
      text,
      authorName: state.user.name || 'Angler',
      authorEmail: state.user.email,
      timestamp: new Date().toISOString()
    });
    input.value = '';
  } catch (err) {
    console.error("Firebase write failed:", err);
    alert("Failed to post message. If this persists, there may be a Firebase permissions issue.");
  }
};

let currentCatchPhotoData = null;

window.openClubCatchModal = () => {
  document.getElementById('club-catch-species').value = '';
  document.getElementById('club-catch-weight').value = '';
  document.getElementById('club-catch-photo').value = '';
  currentCatchPhotoData = null;
  document.getElementById('club-catch-modal').classList.add('active');
};

document.getElementById('club-catch-photo').addEventListener('change', async function(e) {
  const file = e.target.files[0];
  if (!file) return;
  
  try {
    currentCatchPhotoData = await compressImage(file, 800);
  } catch (err) {
    console.error("Compression failed:", err);
    // Fallback to raw if compression fails
    const reader = new FileReader();
    reader.onload = function(event) {
      currentCatchPhotoData = event.target.result;
    };
    reader.readAsDataURL(file);
  }
});

window.submitClubCatch = async () => {
  if (!currentClubId || !state.user) return;
  const species = document.getElementById('club-catch-species').value.trim();
  const weight = document.getElementById('club-catch-weight').value.trim();
  
  if (!species) return alert("Please enter the species!");

  try {
    const catchRef = firebaseDB.ref('clubs/' + currentClubId + '/catches').push();
    await catchRef.set({
      species,
      weight,
      photo: currentCatchPhotoData,
      authorName: state.user.name || 'Angler',
      authorEmail: state.user.email,
      timestamp: new Date().toISOString()
    });
    
    document.getElementById('club-catch-modal').classList.remove('active');
  } catch (err) {
    console.error("Firebase write failed:", err);
    alert("Failed to post catch. If this persists, the photo may be too large or there may be a permissions issue.");
  }
};

window.openCreateClubEventModal = () => {
  document.getElementById('club-event-title').value = '';
  document.getElementById('club-event-desc').value = '';
  document.getElementById('club-event-modal').classList.add('active');
};

window.submitClubEvent = async () => {
  if (!currentClubId || !state.user) return;
  const title = document.getElementById('club-event-title').value.trim();
  const desc = document.getElementById('club-event-desc').value.trim();
  
  if (!title) return alert("Please enter an event title!");

  try {
    const eventRef = firebaseDB.ref('clubs/' + currentClubId + '/events').push();
    await eventRef.set({
      title,
      description: desc,
      authorName: state.user.name || 'Angler',
      authorEmail: state.user.email,
      timestamp: new Date().toISOString()
    });
    
    document.getElementById('club-event-modal').classList.remove('active');
    } catch (err) {
    console.error("Firebase write failed:", err);
    alert("Failed to create event. If this persists, there may be a permissions issue.");
  }
};

// ==========================================
// TACKLE MARKETPLACE
// ==========================================

let allMarketplaceListings = [];
let currentMarketplaceFilter = 'all';
let currentMarketplaceSearch = '';
let currentListingPhotoData = null;

window.handleMarketplaceSearch = (term) => {
  currentMarketplaceSearch = (term || '').toLowerCase().trim();
  renderMarketplace();
};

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

  let filtered = allMarketplaceListings;
  if (currentMarketplaceFilter !== 'all') {
    filtered = filtered.filter(item => item.category === currentMarketplaceFilter);
  }

  if (currentMarketplaceSearch) {
    filtered = filtered.filter(item => {
      const q = currentMarketplaceSearch;
      return (item.title && item.title.toLowerCase().includes(q)) ||
             (item.description && item.description.toLowerCase().includes(q)) ||
             (item.category && item.category.toLowerCase().includes(q)) ||
             (item.sellerName && item.sellerName.toLowerCase().includes(q));
    });
  }

  if (filtered.length === 0) {
    const msg = currentMarketplaceSearch ? ('No listings matching "' + sanitizeHTML(currentMarketplaceSearch) + '".') : 'No listings found in this category. Be the first to post!';
    grid.innerHTML = '<p style="text-align: center; color: var(--text-muted); width: 100%;">' + msg + '</p>';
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
      <div class="club-card" style="display: flex; flex-direction: column; overflow: hidden; background: var(--bg-card); border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.3); border: 1px solid var(--border-glass); position: relative; ${isSold ? 'opacity: 0.6;' : ''}">
        ${statusBanner}
        ${item.photo ? `<img src="${item.photo}" style="width: 100%; height: 200px; object-fit: cover;" alt="${sanitizeHTML(item.title)}">` : '<div style="width:100%; height:200px; background:var(--bg-main); display:flex; align-items:center; justify-content:center; color:var(--text-muted);">No Image</div>'}
        <div style="padding: 15px; display: flex; flex-direction: column; flex: 1;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px;">
            <h3 style="margin: 0; font-size: 1.2rem; color: #fff;">${sanitizeHTML(item.title)}</h3>
            <span style="font-weight: bold; color: var(--accent-primary); font-size: 1.2rem;">€${item.price}</span>
          </div>
          <div style="display: flex; gap: 8px; margin-bottom: 10px; flex-wrap: wrap;">
            <span class="badge" style="background: rgba(0,212,255,0.2); color: #00d4ff; padding: 4px 8px; border-radius: 4px; font-size: 0.75rem;">${sanitizeHTML(item.category)}</span>
            <span class="badge" style="background: rgba(255,255,255,0.1); color: #fff; padding: 4px 8px; border-radius: 4px; font-size: 0.75rem;">${sanitizeHTML(item.condition)}</span>
          </div>
          <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 15px; flex: 1;">${sanitizeHTML(item.description)}</p>
          <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-glass); padding-top: 15px; margin-top: auto;">
            <div style="font-size: 0.8rem; color: var(--text-muted);">
              <div>Sold by: ${sanitizeHTML(item.sellerName)}</div>
              <div>${new Date(item.createdAt).toLocaleDateString()}</div>
            </div>
            <div style="display: flex; gap: 10px; align-items: center;">
              ${canDelete ? `
                <select onchange="updateListingStatus('${item.id}', this.value)" style="padding: 6px; border-radius: 6px; background: var(--bg-main); color: var(--text-main); border: 1px solid var(--border-glass); font-size: 0.8rem;">
                  <option value="available" ${!item.status || item.status === 'available' ? 'selected' : ''}>Available</option>
                  <option value="pending" ${item.status === 'pending' ? 'selected' : ''}>In Talks</option>
                  <option value="sold" ${item.status === 'sold' ? 'selected' : ''}>Sold</option>
                </select>
                <button class="btn btn-outline" style="border-color: #ff4d4d; color: #ff4d4d; padding: 6px 12px;" onclick="deleteListing('${item.id}')">Delete</button>
              ` : ''}
              <button class="btn btn-primary" style="padding: 6px 12px;" onclick="openContactSellerModal('Marketplace: ${encodeURIComponent(item.title)}', '${item.sellerId || ''}')">Contact</button>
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
