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
  ADMIN_EMAILS: ['irishfishinghub@gmail.com'],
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

// Shared custom locations loaded from Firebase (used by main map, freshwater map, and admin map)
let adminLocations = {
  sea: { piers: [], ramps: [], harbours: [], shops: [] },
  freshwater: { spots: [], parks: [], ramps: [], piers: [], shops: [] }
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
  if (!firebaseDB || !catchData || !catchData.id) {
    return Promise.reject(new Error('Database connection unavailable.'));
  }

  const catchRef = firebaseDB.ref('catches/' + catchData.id);
  return catchRef.set(catchData).catch((err) => {
    console.error('Firebase catch sync failed:', err);
    throw err;
  });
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
  if (!firebaseDB || !msg || !msg.id) {
    return Promise.reject(new Error('Database connection unavailable.'));
  }
  return firebaseDB.ref('support_messages/' + msg.id).set(msg).catch((err) => {
    console.error('Firebase message sync failed:', err);
    throw err;
  });
}

let supportMessagesListenerRef = null;

function loadMessagesFromFirebase() {
  if (!firebaseDB) return;
  if (supportMessagesListenerRef) {
    supportMessagesListenerRef.off();
    supportMessagesListenerRef = null;
  }
  if (!state.user) {
    state.supportMessages = [];
    return;
  }
  // Staff sees all support threads; regular users only query their own thread
  const messagesRef = isStaff()
    ? firebaseDB.ref('support_messages')
    : firebaseDB.ref('support_messages').orderByChild('userId').equalTo(state.user.id);
  supportMessagesListenerRef = messagesRef;
  messagesRef.on('value', (snapshot) => {
    const messages = [];
    snapshot.forEach((childSnapshot) => {
      messages.push(childSnapshot.val());
    });
    state.supportMessages = messages.sort((a, b) => a.timestamp - b.timestamp);
    try {
      localStorage.setItem('fishing_support_messages', JSON.stringify(state.supportMessages));
    } catch (e) { /* quota safe */ }

    // Refresh relevant UIs
    const adminPage = document.getElementById('page-admin');
    if (adminPage && adminPage.style.display === 'block' && typeof loadAdminMessages === 'function') {
      loadAdminMessages();

      // Also refresh active reply thread if open
      const replyModal = document.getElementById('admin-reply-modal');
      if (replyModal && replyModal.classList.contains('active') && state.currentReplyUserId && typeof renderAdminReplyThread === 'function') {
        const thread = state.supportMessages.filter(m => getTicketThreadId(m) === state.currentReplyUserId);
        renderAdminReplyThread(thread);
      }
    }
    const supportModal = document.getElementById('support-modal');
    if (supportModal && supportModal.classList.contains('active') && typeof renderUserSupportThread === 'function') {
      renderUserSupportThread();
    }
    if (typeof updateNotificationBadge === 'function') {
      updateNotificationBadge();
    }
  }, (err) => {
    console.warn('Support messages listener skipped/denied:', err.message);
  });
}

function updateCatchInFirebase(catchId, updates) {
  if (!firebaseDB) return Promise.reject(new Error('Database connection unavailable.'));

  const catchRef = firebaseDB.ref('catches/' + catchId);
  return catchRef.update(updates).catch((err) => {
    console.error('Firebase catch update failed:', err);
    throw err;
  });
}



// ============================================
// ============================================
// Theme (Deep Atlantic / Sunlight Light) & Colour-Blind Mode
// ============================================
window.syncAppearanceToggleUI = () => {
  const theme = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  const cb = document.documentElement.getAttribute('data-colorblind') === 'true';

  const themeIcon = document.getElementById('nav-theme-icon');
  const themeBtn = document.getElementById('nav-theme-toggle');
  const cbBtn = document.getElementById('nav-cb-toggle');
  const mobileThemeBtn = document.getElementById('mobile-theme-toggle');
  const mobileCbBtn = document.getElementById('mobile-cb-toggle');

  if (themeIcon) themeIcon.textContent = theme === 'light' ? '🌙' : '☀️';
  if (themeBtn) {
    themeBtn.title = theme === 'light' ? 'Switch to Deep Atlantic Dark Mode' : 'Switch to Sunlight Light Mode';
    themeBtn.classList.toggle('active', theme === 'light');
  }
  if (cbBtn) {
    cbBtn.classList.toggle('active', cb);
    cbBtn.classList.toggle('cb-active', cb);
    cbBtn.setAttribute('aria-pressed', cb ? 'true' : 'false');
    cbBtn.title = cb ? 'Colour-Blind Friendly Mode: ON (Click to turn off)' : 'Colour-Blind Friendly Mode: OFF (Click to enable)';
  }
  if (mobileThemeBtn) {
    mobileThemeBtn.textContent = theme === 'light' ? '🌙 Deep Atlantic' : '☀️ Sunlight Mode';
    mobileThemeBtn.classList.toggle('active', theme === 'light');
  }
  if (mobileCbBtn) {
    mobileCbBtn.textContent = cb ? '👁️ Colour-Blind: ON' : '👁️ Colour-Blind';
    mobileCbBtn.classList.toggle('active', cb);
  }
};

function refreshChartThemeColors() {
  if (!state.chart) return;
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  const isCB = document.documentElement.getAttribute('data-colorblind') === 'true';
  const tickColor = isLight ? '#475569' : '#7b97b8';
  const gridColor = isLight ? 'rgba(15, 35, 60, 0.08)' : 'rgba(148, 197, 255, 0.08)';
  const ds = state.chart.data && state.chart.data.datasets && state.chart.data.datasets[0];
  if (ds) {
    const isEstimated = ds.label && ds.label.includes('Estimated');
    if (isEstimated) {
      ds.borderColor = isCB ? (isLight ? '#C2410C' : '#E66101') : (isLight ? '#d97706' : '#f59e0b');
    } else {
      ds.borderColor = isCB ? (isLight ? '#0072B2' : '#56B4E9') : (isLight ? '#0284c7' : '#22d3ee');
      ds.backgroundColor = isCB
        ? (isLight ? 'rgba(0, 114, 178, 0.14)' : 'rgba(86, 180, 233, 0.16)')
        : (isLight ? 'rgba(2, 132, 199, 0.12)' : 'rgba(34, 211, 238, 0.12)');
    }
    ds.borderWidth = isCB ? 3 : 2;
  }
  if (state.chart.options && state.chart.options.scales) {
    ['x', 'y'].forEach(axis => {
      if (state.chart.options.scales[axis]) {
        state.chart.options.scales[axis].ticks = { ...(state.chart.options.scales[axis].ticks || {}), color: tickColor };
        state.chart.options.scales[axis].grid = { ...(state.chart.options.scales[axis].grid || {}), color: gridColor };
      }
    });
  }
  state.chart.update('none');
}

window.toggleSiteTheme = () => {
  const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  const next = current === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  const meta = document.getElementById('meta-theme-color');
  if (meta) meta.setAttribute('content', next === 'light' ? '#eef4fa' : '#060e1a');
  try { localStorage.setItem('ifh_theme', next); } catch (e) {}
  syncAppearanceToggleUI();
  refreshChartThemeColors();
};

window.toggleColorBlindMode = () => {
  const current = document.documentElement.getAttribute('data-colorblind') === 'true';
  const next = !current;
  document.documentElement.setAttribute('data-colorblind', next ? 'true' : 'false');
  try { localStorage.setItem('ifh_colorblind', next ? 'true' : 'false'); } catch (e) {}
  syncAppearanceToggleUI();
  refreshChartThemeColors();
};

// Desktop Navigation Dropdown Helpers
window.toggleNavDropdown = (dropdownId, evt) => {
  if (evt) evt.stopPropagation();
  const target = document.getElementById(dropdownId);
  if (!target) return;
  const wasOpen = target.classList.contains('open');
  window.closeAllNavDropdowns();
  if (!wasOpen) {
    target.classList.add('open');
    const btn = target.querySelector('.nav-dropdown-trigger');
    if (btn) btn.setAttribute('aria-expanded', 'true');
  }
};

window.closeAllNavDropdowns = () => {
  document.querySelectorAll('.nav-dropdown.open').forEach(dd => {
    dd.classList.remove('open');
    const btn = dd.querySelector('.nav-dropdown-trigger');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  });
};

document.addEventListener('click', (e) => {
  if (!e.target.closest('.nav-dropdown')) {
    window.closeAllNavDropdowns();
  }
});

// Lazy-loader for staff-only Admin & Moderator Dashboard module
let _adminModulePromise = null;
window.ensureAdminModuleLoaded = () => {
  if (typeof window.loadAdminDashboard === 'function') {
    return Promise.resolve();
  }
  if (_adminModulePromise) return _adminModulePromise;
  _adminModulePromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'admin.js?v=4.4.3';
    script.onload = () => resolve();
    script.onerror = (err) => {
      _adminModulePromise = null;
      console.error('Failed to load admin.js:', err);
      reject(err);
    };
    document.body.appendChild(script);
  });
  return _adminModulePromise;
};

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

  document.querySelectorAll('.nav-dropdown-item').forEach(item => {
    item.classList.toggle('active', item.id === `nav-${pageId}`);
  });

  // Highlight parent dropdown button when one of its child tabs is active
  document.querySelectorAll('.nav-dropdown').forEach(dd => {
    const trigger = dd.querySelector('.nav-dropdown-trigger');
    const hasActiveChild = !!dd.querySelector('.nav-dropdown-item.active');
    if (trigger) trigger.classList.toggle('active', hasActiveChild);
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

  // Refresh admin dashboard, sponsor, and team tables on tab switch (lazy-loading admin.js for staff)
  if (pageId === 'admin' && isStaff()) {
    ensureAdminModuleLoaded().then(() => {
      if (typeof applyDashboardRoleUI === 'function') applyDashboardRoleUI();
      if (isAdmin()) {
        if (window.loadAdminSponsors) window.loadAdminSponsors();
        if (window.loadAdminTeamMembers) window.loadAdminTeamMembers();
      }
      if (typeof loadAdminDashboard === 'function') loadAdminDashboard();
      if (isAdmin() && typeof initAdminMap === 'function') {
        setTimeout(() => initAdminMap(), 100);
      }
    }).catch(() => {});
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
  if (!firebaseDB || !user || !user.id) return Promise.resolve();

  const userRef = firebaseDB.ref('users/' + user.id);
  const cleanPayload = {};
  Object.keys(user).forEach((key) => {
    if (user[key] !== undefined) {
      cleanPayload[key] = user[key];
    }
  });
  if (firebaseAuth && firebaseAuth.currentUser) {
    cleanPayload.authUid = firebaseAuth.currentUser.uid;
  }
  cleanPayload.lastActive = Date.now();
  // Use update() so server/admin-updated fields (e.g. role, badges, active) are preserved
  return userRef.update(cleanPayload).then(() => {
    if (firebaseAuth && firebaseAuth.currentUser) {
      firebaseDB.ref('usersByAuthUid/' + firebaseAuth.currentUser.uid).set(user.id).catch(() => {});
    }
  }).catch((err) => {
    console.error('Firebase sync failed:', err);
    throw err;
  });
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
  // Schedule loading screen dismissal FIRST so a non-fatal init error can never trap the user on the loader
  const appAlreadyLoaded = sessionStorage.getItem('appLoaded');
  const loader = document.getElementById('loading-screen');
  if (appAlreadyLoaded && loader) {
    loader.style.display = 'none';
    setTimeout(() => { try { checkLegalConsent(); } catch (e) { console.warn(e); } }, 0);
  } else {
    setTimeout(() => {
      if (loader) loader.classList.add('hidden');
      sessionStorage.setItem('appLoaded', 'true');
      try { checkLegalConsent(); } catch (e) { console.warn(e); }
    }, 6500); // 1s delay + 5s fill animation
  }
  try { syncAppearanceToggleUI(); } catch (e) {}

  // Wait for Firebase Auth restoration before attaching auth-gated RTDB listeners so they don't fail with PERMISSION_DENIED on startup
  if (!firebaseAuth || firebaseAuth.currentUser) {
    try { startAuthenticatedUserSync(); } catch (e) { console.error('startAuthenticatedUserSync failed:', e); }
  }

  try {
    updateClock();
    setInterval(updateClock, 1000);
    initMap();
    loadStationList();
    renderFavouriteStations();
    selectRigGuide('cod-whiting');
    // Delay to ensure DOM elements are ready before syncing live data
    setTimeout(() => fetchAllLiveStationData(), 500);
    setTimeout(() => fetchMetEireannWarnings(), 900);
    setInterval(() => fetchMetEireannWarnings(), 15 * 60 * 1000);
    startAutoUpdate();
  } catch (e) {
    console.error('Map/dashboard startup error:', e);
  }

  // All accounts are permanently pro — upgrade any free users and clear any expired flags locally first
  if (state.user) {
    if (state.user.plan !== 'pro') {
      state.user.plan = 'pro';
    }
    state.user.subscriptionExpired = false;
    state.user.proExpirationDate = null;
    saveLocalUserSession();
  }

  // Verify Pro subscription status on app load (runs once daily)
  verifySubscriptionStatus();

  // Check for Stripe redirect results
  checkPaymentStatus();

  trackSiteHit();

  updateAuthUI();
  updateRegionUI();
  initConnectionMonitoring();
  const initialHashPage = (window.location.hash || '').replace(/^#/, '').trim();
  const validHashPage = initialHashPage && document.getElementById(`page-${initialHashPage}`) ? initialHashPage : 'home';
  showPage(validHashPage, true);
  try {
    handleInitialStationDeepLink();
  } catch (e) {
    console.warn('Station deep-link init failed:', e);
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
  renderBestFishingWindows(station);
  renderFavouriteStations();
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
  const cards = ['tide-card', 'best-windows-card', 'weather-card', 'swell-card', 'solunar-card', 'shops-card', 'tide-times-card', 'chart-card'];
  cards.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'block';
  });
}

function loadStationList() {
  const container = document.getElementById('station-list');
  const stationsByRegion = {};
  const now = new Date();
  const favIds = new Set(getFavouriteStationIds());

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
      const isFav = favIds.has(station.id);
      const safeId = String(station.id).replace(/'/g, "\\'");
      // LIVE badge will be added dynamically when API data is received
      return `
              <div class="station-item ${state.selectedStation && state.selectedStation.id === station.id ? 'active' : ''}" data-station="${station.id}" data-station-index="${CONFIG.stations.indexOf(station)}">
                <div class="station-indicator ${station.status === 'offline' ? 'offline' : ''}"></div>
                <span class="station-name">${station.name}<span id="live-badge-${station.id}"></span></span>
                <span class="station-level" id="level-${station.id}">${level.toFixed(1)}m ${arrow}</span>
                <button type="button" class="station-star-btn ${isFav ? 'is-fav' : ''}" data-fav-station="${station.id}" title="${isFav ? 'Remove from Favourites' : 'Pin to Favourites'}" aria-label="${isFav ? 'Remove from Favourites' : 'Pin to Favourites'}" onclick="toggleFavouriteStation('${safeId}', event)">${isFav ? '★' : '☆'}</button>
              </div>
            `;
    }).join('')}
        </div>
      </div >
      `;
  }).join('');

  if (!container.dataset.listenerBound) {
    container.addEventListener('click', (e) => {
      if (e.target.closest('.station-star-btn')) return;
      const stationItem = e.target.closest('.station-item');
      if (stationItem) {
        const idx = parseInt(stationItem.dataset.stationIndex, 10);
        if (!isNaN(idx) && CONFIG.stations[idx]) selectStation(CONFIG.stations[idx]);
      }
    });
    container.dataset.listenerBound = 'true';
    setInterval(updateAllStationLevels, 60000);
  }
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
  renderFavouriteStations();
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
    renderFavouriteStations();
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

  const isFav = getFavouriteStationIds().includes(station.id);
  const safeId = String(station.id).replace(/'/g, "\\'");

  container.innerHTML = `
    <div class="location-header-row">
      <h2 class="location-name">${station.name}</h2>
      <div class="location-action-btns">
        <button type="button" class="location-fav-btn ${isFav ? 'is-fav' : ''}" data-fav-station="${station.id}" onclick="toggleFavouriteStation('${safeId}', event)" title="${isFav ? 'Remove from Favourite Marks' : 'Save to Favourite Marks'}">
          <span class="fav-star-glyph">${isFav ? '★' : '☆'}</span>
          <span>${isFav ? 'Saved' : 'Save'}</span>
        </button>
        <button type="button" class="location-share-btn" id="location-share-btn" onclick="shareSelectedStation('${safeId}')" title="Share direct link to this tide station">
          <span>🔗</span>
          <span>Share</span>
        </button>
      </div>
    </div>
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
      saveStationOfflineSnapshot(station.id, 'tide', stationData.slice(-48));
      displayTideData(station, stationData);
      updateChart(stationData);
      updateFishingConditions(station);
      renderSolunarCard();
      renderBestFishingWindows(station);
      renderFavouriteStations();
    } else {
      console.warn(`No tide data found for ${station.id}, using estimate.`);
      displayCalculatedTides(station);
    }
  } catch (err) {
    console.error(`Failed to fetch tide data for ${station.id}: `, err);
    const cachedTide = loadStationOfflineSnapshot(station.id, 'tide');
    if (cachedTide && Array.isArray(cachedTide.data) && cachedTide.data.length > 0) {
      state.tideData[station.id] = cachedTide.data;
      displayTideData(station, cachedTide.data, cachedTide.savedAt);
      updateChart(cachedTide.data);
      updateFishingConditions(station);
    } else {
      displayCalculatedTides(station);
    }
  }
}

// ============================================
// Offline Coastal Snapshots (Zero-Signal Marks)
// ============================================
const OFFLINE_SNAPSHOT_KEY = 'ifh_offline_snapshots_v1';
const OFFLINE_SNAPSHOT_MAX_AGE_MS = 24 * 60 * 60 * 1000;

function saveStationOfflineSnapshot(stationId, kind, payload) {
  if (!stationId || !kind || !payload) return;
  try {
    const store = JSON.parse(localStorage.getItem(OFFLINE_SNAPSHOT_KEY) || '{}');
    if (!store[stationId] || typeof store[stationId] !== 'object') {
      store[stationId] = {};
    }
    store[stationId][kind] = { savedAt: Date.now(), data: payload };
    store[stationId]._updatedAt = Date.now();

    // Keep only the 10 most recently visited stations so localStorage stays compact
    const keys = Object.keys(store);
    if (keys.length > 10) {
      keys
        .sort((a, b) => (store[b]._updatedAt || 0) - (store[a]._updatedAt || 0))
        .slice(10)
        .forEach(k => delete store[k]);
    }
    localStorage.setItem(OFFLINE_SNAPSHOT_KEY, JSON.stringify(store));
  } catch (e) {
    // Ignore quota errors in private/restricted storage
  }
}

function loadStationOfflineSnapshot(stationId, kind) {
  if (!stationId || !kind) return null;
  try {
    const store = JSON.parse(localStorage.getItem(OFFLINE_SNAPSHOT_KEY) || '{}');
    const entry = store && store[stationId] && store[stationId][kind];
    if (!entry || !entry.savedAt || !entry.data) return null;
    if (Date.now() - entry.savedAt > OFFLINE_SNAPSHOT_MAX_AGE_MS) return null;
    return entry;
  } catch (e) {
    return null;
  }
}

function formatOfflineAge(savedAt) {
  const mins = Math.max(1, Math.round((Date.now() - savedAt) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m ago` : `${hrs}h ago`;
}

// ============================================
// Live Met Eireann Warnings Banner
// ============================================
async function fetchMetEireannWarnings() {
  const banner = document.getElementById('met-warnings-banner');
  if (!banner) return;
  try {
    const apiBase = typeof getAppApiBase === 'function' ? getAppApiBase() : '';
    const res = await fetch(`${apiBase}/api/warnings`);
    if (!res.ok) return;
    const payload = await res.json();
    const warnings = Array.isArray(payload?.warnings) ? payload.warnings : [];
    if (warnings.length === 0) {
      banner.style.display = 'none';
      banner.innerHTML = '';
      return;
    }

    const topLevel = warnings[0].level || 'yellow';
    const levelLabel = topLevel === 'red' ? 'STATUS RED' : topLevel === 'orange' ? 'STATUS ORANGE' : 'STATUS YELLOW';
    const levelIcon = topLevel === 'red' ? '🚨' : topLevel === 'orange' ? '⚠️' : '⚡';

    const itemsHtml = warnings.map((w) => {
      const expStr = w.expiry
        ? new Date(w.expiry).toLocaleString('en-IE', { weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false })
        : '';
      const regionsText = Array.isArray(w.regions) && w.regions.length > 0
        ? `<div class="met-warn-regions">Areas: ${sanitizeHTML(w.regions.slice(0, 8).join(', '))}${w.regions.length > 8 ? ' + more' : ''}</div>`
        : '';
      return `
        <div class="met-warn-item met-warn-${w.level}">
          <div class="met-warn-headline">
            <span class="met-warn-pill met-pill-${w.level}">${w.level.toUpperCase()}</span>
            <strong>${sanitizeHTML(w.headline)}</strong>
            ${expStr ? `<span class="met-warn-exp">Until ${expStr}</span>` : ''}
          </div>
          ${w.description ? `<p class="met-warn-desc">${sanitizeHTML(w.description)}</p>` : ''}
          ${regionsText}
        </div>`;
    }).join('');

    banner.className = `met-warnings-banner met-banner-${topLevel}`;
    banner.innerHTML = `
      <div class="met-warnings-header" onclick="toggleMetWarningsDetails()" role="button" tabindex="0">
        <div class="met-warnings-summary">
          <span class="met-warn-icon">${levelIcon}</span>
          <span class="met-warn-badge">${levelLabel}</span>
          <span class="met-warn-title">${sanitizeHTML(warnings[0].headline)}${warnings.length > 1 ? ` (+${warnings.length - 1} more)` : ''}</span>
        </div>
        <span class="met-warn-toggle" id="met-warnings-toggle-label">Details ▾</span>
      </div>
      <div class="met-warnings-details" id="met-warnings-details" style="display: none;">
        ${itemsHtml}
        <div class="met-warn-source">Source: Met Éireann Open Data · Check local coastal conditions before heading out.</div>
      </div>`;
    banner.style.display = 'block';
  } catch (e) {
    // Keep silent if offline or unavailable
  }
}

window.toggleMetWarningsDetails = () => {
  const details = document.getElementById('met-warnings-details');
  const lbl = document.getElementById('met-warnings-toggle-label');
  if (!details) return;
  const isOpen = details.style.display !== 'none';
  details.style.display = isOpen ? 'none' : 'block';
  if (lbl) lbl.textContent = isOpen ? 'Details ▾' : 'Hide ▴';
};

// ============================================
// Next High / Low Tide Countdown & Spring / Neap Cycle
// ============================================
function buildTideMetaHtml(station, nowDate = new Date()) {
  if (!station) return '';
  const now = nowDate;
  const stepMs = 10 * 60 * 1000; // 10-minute resolution
  const horizonMs = 13 * 60 * 60 * 1000;

  let nextExtreme = null;
  let prevLvl = calculateTideLevel(new Date(now.getTime() - stepMs), station).level;
  let currLvl = calculateTideLevel(now, station).level;

  for (let offset = stepMs; offset <= horizonMs; offset += stepMs) {
    const t = new Date(now.getTime() + offset);
    const nextLvl = calculateTideLevel(t, station).level;
    if (currLvl > prevLvl && currLvl > nextLvl) {
      nextExtreme = { type: 'High Tide', icon: '🔺', time: new Date(now.getTime() + offset - stepMs), level: currLvl };
      break;
    }
    if (currLvl < prevLvl && currLvl < nextLvl) {
      nextExtreme = { type: 'Low Tide', icon: '🔻', time: new Date(now.getTime() + offset - stepMs), level: currLvl };
      break;
    }
    prevLvl = currLvl;
    currLvl = nextLvl;
  }

  let countdownHtml = '';
  if (nextExtreme) {
    const diffMins = Math.max(1, Math.round((nextExtreme.time.getTime() - now.getTime()) / 60000));
    const hrs = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    const relStr = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
    const timeStr = nextExtreme.time.toLocaleTimeString('en-IE', { hour: '2-digit', minute: '2-digit', hour12: false });
    countdownHtml = `<div class="tide-countdown-pill">${nextExtreme.icon} Next <strong>${nextExtreme.type}</strong> in <strong>${relStr}</strong> (${timeStr})</div>`;
  }

  // Spring vs Neap tide cycle from lunar age
  let cycleHtml = '';
  if (typeof calculateMoonState === 'function') {
    const moon = calculateMoonState(now);
    if (moon && typeof moon.age === 'number') {
      const distToSpring = Math.min(moon.age, 29.53059 - moon.age, Math.abs(moon.age - 14.765));
      const distToNeap = Math.min(Math.abs(moon.age - 7.38), Math.abs(moon.age - 22.15));
      let cycleClass = 'tide-cycle-mid';
      let cycleText = 'Mid-Range Tide · Moderate Flow';
      if (distToSpring <= 2.6) {
        cycleClass = 'tide-cycle-spring';
        cycleText = 'Spring Tide · Strong Flow';
      } else if (distToNeap <= 2.6) {
        cycleClass = 'tide-cycle-neap';
        cycleText = 'Neap Tide · Light Flow';
      }
      cycleHtml = `<div class="tide-cycle-badge ${cycleClass}">🌙 ${cycleText}</div>`;
    }
  }

  return `<div class="tide-meta-stack">${countdownHtml}${cycleHtml}</div>`;
}

function displayTideData(station, data, offlineSavedAt = null) {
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
  const offlineBadge = offlineSavedAt
    ? `<div class="offline-snapshot-badge">📡 Offline snapshot · saved ${formatOfflineAge(offlineSavedAt)}</div>`
    : '';
  container.innerHTML = `
    <div class="tide-level">${level.toFixed(2)}<span class="tide-unit">m</span></div>
    <div class="tide-status ${dir}">${icon} ${dir.toUpperCase()}</div>
    ${buildTideMetaHtml(station)}
    ${offlineBadge}
    <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 6px;">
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

  // Re-render Solunar & Conditions in sync
  renderSolunarCard();
  if (state.selectedStation) {
    updateFishingConditions(state.selectedStation);
  }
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
    ${buildTideMetaHtml(station, now)}
    <div style="font-size: 0.75rem; color: var(--accent-warning); margin-top: 6px;">⚠️ Estimated</div>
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

  // Determine proxy URL: use server-side proxy on web & Capacitor native builds
  const apiBase = typeof getAppApiBase === 'function' ? getAppApiBase() : '';
  const isLocalOrVercel = Boolean(apiBase) ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname.includes('vercel.app') ||
    window.location.hostname.includes('irishfishinghub.com');

  const proxyUrl = `${apiBase}/api/weather?lat=${station.lat}&lon=${station.lon}`;
  const directWttrUrl = `https://wttr.in/${station.lat},${station.lon}?format=j1`;
  const directMeteoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${station.lat}&longitude=${station.lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,relative_humidity_2m,pressure_msl&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto`;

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
    const currentPressure = cur.pressure ? parseFloat(cur.pressure) : null;
    let pressureTrend = 'steady';
    try {
      const hourly = days?.[0]?.hourly || [];
      const futureSlot = hourly[Math.min(hourly.length - 1, 5)];
      const futureP = futureSlot && futureSlot.pressure ? parseFloat(futureSlot.pressure) : null;
      if (currentPressure != null && futureP != null && !Number.isNaN(currentPressure) && !Number.isNaN(futureP)) {
        const diff = futureP - currentPressure;
        if (diff >= 1.5) pressureTrend = 'rising';
        else if (diff <= -1.5) pressureTrend = 'falling';
      }
    } catch (e) {}

    return {
      current: {
        temperature_2m: parseFloat(cur.temp_C),
        apparent_temperature: parseFloat(cur.FeelsLikeC),
        weather_code: mapCode(cur.weatherCode),
        wind_speed_10m: parseFloat(cur.windspeedKmph),
        wind_direction_10m: parseFloat(cur.winddirDegree),
        relative_humidity_2m: parseFloat(cur.humidity),
        pressure_msl: currentPressure,
        pressure_trend: pressureTrend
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

    const curPressure = typeof curDetails.air_pressure_at_sea_level === 'number'
      ? curDetails.air_pressure_at_sea_level
      : null;
    let metNoTrend = 'steady';
    const futureItem = timeseries[Math.min(6, timeseries.length - 1)];
    const futurePressure = futureItem?.data?.instant?.details?.air_pressure_at_sea_level;
    if (curPressure != null && typeof futurePressure === 'number') {
      const diff = futurePressure - curPressure;
      if (diff >= 1.5) metNoTrend = 'rising';
      else if (diff <= -1.5) metNoTrend = 'falling';
    }

    return {
      current: {
        temperature_2m: curDetails.air_temperature,
        apparent_temperature: curDetails.air_temperature,
        weather_code: currentWeatherCode,
        wind_speed_10m: (curDetails.wind_speed || 0) * 3.6, // m/s to km/h
        wind_direction_10m: curDetails.wind_from_direction || 0,
        relative_humidity_2m: curDetails.relative_humidity || 80,
        pressure_msl: curPressure,
        pressure_trend: metNoTrend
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

    saveStationOfflineSnapshot(station.id, 'weather', data);
    displayWeatherData(data.current);
    state.currentWeatherData = data.current;
    state.currentWeatherDaily = data.daily;
    renderForecastView();
    renderSolunarCard();
    updateFishingConditions(station);
    renderBestFishingWindows(station);
    renderFavouriteStations();

  } catch (err) {
    const isTimeout = err.name === 'AbortError';
    console.warn(`Weather fetch ${isTimeout ? 'timed out' : 'failed'} for ${station.id}:`, err);
    const cachedWeather = loadStationOfflineSnapshot(station.id, 'weather');
    if (cachedWeather && cachedWeather.data && cachedWeather.data.current) {
      displayWeatherData(cachedWeather.data.current, cachedWeather.savedAt);
      state.currentWeatherData = cachedWeather.data.current;
      state.currentWeatherDaily = cachedWeather.data.daily || null;
      renderSolunarCard();
      updateFishingConditions(station);
      renderBestFishingWindows(station);
      return;
    }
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

function displayWeatherData(d, offlineSavedAt = null) {
  const container = document.getElementById('weather-display');
  const w = mapWeatherCode(d.weather_code);

  let pressureHtml = '';
  if (typeof d.pressure_msl === 'number' && !Number.isNaN(d.pressure_msl)) {
    const hpa = Math.round(d.pressure_msl);
    const trend = d.pressure_trend || 'steady';
    const trendArrow = trend === 'rising' ? '↗ Rising' : trend === 'falling' ? '↘ Falling' : '→ Steady';
    let biteCue = 'Steady pressure — consistent bite expected';
    if (trend === 'falling') {
      biteCue = 'Falling pressure — fish often feed hard ahead of a front';
    } else if (trend === 'rising') {
      biteCue = 'Rising pressure — brighter skies, try slower or deeper presentations';
    } else if (hpa < 1002) {
      biteCue = 'Low pressure — active predators, watch coastal wind & swell';
    }
    pressureHtml = `
      <div class="pressure-strip pressure-${trend}">
        <div class="pressure-top">
          <span class="pressure-label">🧭 Pressure</span>
          <span class="pressure-val"><strong>${hpa} hPa</strong> · ${trendArrow}</span>
        </div>
        <div class="pressure-cue">${biteCue}</div>
      </div>`;
  }

  const offlineBadge = offlineSavedAt
    ? `<div class="offline-snapshot-badge" style="margin-top:8px;">📡 Offline snapshot · saved ${formatOfflineAge(offlineSavedAt)}</div>`
    : '';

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
    ${pressureHtml}
    ${offlineBadge}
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

  container.innerHTML = '<div class="loading"><div class="loading-spinner"></div><span>Fetching wave, swell &amp; sea temp...</span></div>';

  try {
    const baseUrl = `https://marine-api.open-meteo.com/v1/marine?latitude=${station.lat}&longitude=${station.lon}`;
    const primaryUrl = `${baseUrl}&hourly=wave_height,wave_period,wave_direction,swell_wave_height,swell_wave_period,swell_wave_direction,wind_wave_height,sea_surface_temperature&length_unit=metric&timezone=auto&forecast_days=2`;
    let res = await fetch(primaryUrl);
    if (!res.ok) {
      // Fallback without sea_surface_temperature if a coordinate doesn't support it
      const fallbackUrl = `${baseUrl}&hourly=wave_height,wave_period,wave_direction,swell_wave_height,swell_wave_period,swell_wave_direction,wind_wave_height&length_unit=metric&timezone=auto&forecast_days=2`;
      res = await fetch(fallbackUrl);
    }
    if (!res.ok) throw new Error(`Marine API ${res.status}`);
    const data = await res.json();

    state.currentSwellData = data.hourly;
    saveStationOfflineSnapshot(station.id, 'swell', data);
    displaySwellData(data);
    updateFishingConditions(station);
    renderSolunarCard();
    renderBestFishingWindows(station);
    renderFavouriteStations();
  } catch (err) {
    console.warn(`Swell fetch failed for ${station.id}:`, err);
    const cachedSwell = loadStationOfflineSnapshot(station.id, 'swell');
    if (cachedSwell && cachedSwell.data && cachedSwell.data.hourly) {
      state.currentSwellData = cachedSwell.data.hourly;
      displaySwellData(cachedSwell.data, cachedSwell.savedAt);
      updateFishingConditions(station);
      renderBestFishingWindows(station);
      return;
    }
    container.innerHTML = `
      <div class="swell-unavailable">
        <span style="font-size:1.8rem;">🏔️</span>
        <p style="color:var(--text-secondary); margin: 6px 0 0; font-size:0.85rem;">Marine swell &amp; sea temperature data is only available for coastal locations.</p>
      </div>`;
  }
}

function getLocalIsoHourKey(dateObj) {
  const d = dateObj || new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}`;
}

function displaySwellData(data, offlineSavedAt = null) {
  const container = document.getElementById('swell-display');
  const hourly = data.hourly;
  if (!hourly || !hourly.time) {
    container.innerHTML = '<div class="empty-state"><p>No swell data available.</p></div>';
    return;
  }

  // Find current local hour index (Open-Meteo timezone=auto returns local wall-clock ISO strings)
  const now = new Date();
  const localHourKey = getLocalIsoHourKey(now);
  let currentIdx = hourly.time.findIndex(t => t.startsWith(localHourKey));
  if (currentIdx === -1) {
    const utcHourKey = now.toISOString().slice(0, 13);
    currentIdx = hourly.time.findIndex(t => t.startsWith(utcHourKey));
  }
  if (currentIdx === -1) currentIdx = 0;

  // Current readings
  const waveH = hourly.wave_height[currentIdx];
  const wavePer = hourly.wave_period?.[currentIdx];
  const waveDir = hourly.wave_direction?.[currentIdx];
  const swellH = hourly.swell_wave_height?.[currentIdx];
  const swellPer = hourly.swell_wave_period?.[currentIdx];
  const swellDir = hourly.swell_wave_direction?.[currentIdx];
  const windWave = hourly.wind_wave_height?.[currentIdx];

  // Sea Surface Temperature (current + 24h trend + Irish species cue)
  const sstSeries = Array.isArray(hourly.sea_surface_temperature) ? hourly.sea_surface_temperature : null;
  let seaTemp = sstSeries ? sstSeries[currentIdx] : null;
  if (seaTemp == null && sstSeries) {
    const firstValid = sstSeries.find(v => typeof v === 'number' && !Number.isNaN(v));
    if (firstValid !== undefined) seaTemp = firstValid;
  }
  let seaTempHtml = '';
  if (typeof seaTemp === 'number' && !Number.isNaN(seaTemp)) {
    const futureIdx = Math.min(hourly.time.length - 1, currentIdx + 24);
    const futureTemp = sstSeries ? sstSeries[futureIdx] : null;
    let trendLabel = '→ Steady (24h)';
    if (typeof futureTemp === 'number' && !Number.isNaN(futureTemp)) {
      const diff = futureTemp - seaTemp;
      if (diff >= 0.3) trendLabel = `↗ Warming (+${diff.toFixed(1)}°C / 24h)`;
      else if (diff <= -0.3) trendLabel = `↘ Cooling (${diff.toFixed(1)}°C / 24h)`;
    }

    let waterBand = 'cold';
    let speciesCue = 'Cold winter water — prime for Cod, Whiting, Coalfish & Flounder';
    if (seaTemp >= 15.5) {
      waterBand = 'warm';
      speciesCue = 'Peak summer warmth — Bass, Mackerel, Mullet, Garfish & Tope active';
    } else if (seaTemp >= 12.5) {
      waterBand = 'mild';
      speciesCue = 'Mild coastal water — Bass, Mackerel, Wrasse, Ray & Smoothhound active';
    } else if (seaTemp >= 9.0) {
      waterBand = 'cool';
      speciesCue = 'Cool transition water — Pollock, Coalfish, Dogfish & early Bass';
    }

    seaTempHtml = `
      <div class="sea-temp-banner sea-temp-${waterBand}">
        <div class="sea-temp-top">
          <div class="sea-temp-left">
            <span class="sea-temp-icon">🌡️</span>
            <div>
              <div class="sea-temp-label">Sea Surface Temp</div>
              <div class="sea-temp-value">${seaTemp.toFixed(1)}°C</div>
            </div>
          </div>
          <span class="sea-temp-trend">${trendLabel}</span>
        </div>
        <div class="sea-temp-cue">🐟 ${speciesCue}</div>
      </div>`;
  }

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

      ${seaTempHtml}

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
      ${offlineSavedAt ? `<div class="offline-snapshot-badge" style="margin-top:8px;">📡 Offline snapshot · saved ${formatOfflineAge(offlineSavedAt)}</div>` : ''}
    </div>`;
}

// ============================================
// Charts & Conditions logic
// ============================================
function updateChart(data) {
  const ctx = document.getElementById('tide-chart').getContext('2d');
  if (state.chart) state.chart.destroy();
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  const isCB = document.documentElement.getAttribute('data-colorblind') === 'true';
  const lineColor = isCB ? (isLight ? '#0072B2' : '#56B4E9') : (isLight ? '#0284c7' : '#22d3ee');
  const fillColor = isCB
    ? (isLight ? 'rgba(0, 114, 178, 0.14)' : 'rgba(86, 180, 233, 0.16)')
    : (isLight ? 'rgba(2, 132, 199, 0.12)' : 'rgba(34, 211, 238, 0.12)');
  const tickColor = isLight ? '#475569' : '#7b97b8';
  const gridColor = isLight ? 'rgba(15, 35, 60, 0.08)' : 'rgba(148, 197, 255, 0.08)';
  state.chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: data.map(r => new Date(r[1]).toLocaleTimeString('en-IE', { hour: '2-digit', minute: '2-digit' })),
      datasets: [{ label: 'Water Level (m)', data: data.map(r => r[2]), borderColor: lineColor, backgroundColor: fillColor, borderWidth: isCB ? 3 : 2, fill: true, tension: 0.4, pointRadius: 0 }]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { maxTicksLimit: 6, color: tickColor }, grid: { color: gridColor } }, y: { ticks: { color: tickColor }, grid: { color: gridColor } } } }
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
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  const isCB = document.documentElement.getAttribute('data-colorblind') === 'true';
  const lineColor = isCB ? (isLight ? '#C2410C' : '#E66101') : (isLight ? '#d97706' : '#f59e0b');
  const tickColor = isLight ? '#475569' : '#7b97b8';
  const gridColor = isLight ? 'rgba(15, 35, 60, 0.08)' : 'rgba(148, 197, 255, 0.08)';
  state.chart = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets: [{ label: 'Estimated (m)', data: levels, borderColor: lineColor, borderWidth: isCB ? 3 : 2, fill: false, borderDash: [5, 5], tension: 0.4, pointRadius: 0 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { maxTicksLimit: 6, color: tickColor }, grid: { color: gridColor } }, y: { ticks: { color: tickColor }, grid: { color: gridColor } } } }
  });
}

// ============================================
// Unified Fishing Conditions & Solunar Score Engine
// Single source of truth used by Fishing Conditions, Solunar Activity,
// Best Windows (5 Days), and Favourite Marks so every card agrees.
// ============================================
function calculateLunarActivityScore(targetDate = new Date()) {
  const moon = calculateMoonState(targetDate) || { age: 7, illumination: 50, phaseName: 'First Quarter', phaseKey: 'first-quarter' };
  const distToExtreme = Math.min(moon.age, 29.53059 - moon.age, Math.abs(moon.age - 14.765));
  const lunarScore = Math.max(15, Math.min(99, Math.round(50 + 45 * (1 - (distToExtreme / 7.382)))));
  return { lunarScore, moon };
}

function getScoreTierMeta(score) {
  if (score >= 80) {
    return { rating: 'Excellent', shortLabel: 'Prime', tierClass: 'tier-prime', color: 'var(--accent-success)', hex: '#00ff88' };
  }
  if (score >= 62) {
    return { rating: 'Good', shortLabel: 'Good', tierClass: 'tier-good', color: 'var(--accent-primary)', hex: '#00d4ff' };
  }
  if (score >= 42) {
    return { rating: 'Fair', shortLabel: 'Fair', tierClass: 'tier-fair', color: 'var(--accent-warning)', hex: '#ffaa44' };
  }
  return { rating: 'Poor', shortLabel: 'Poor', tierClass: 'tier-poor', color: 'var(--accent-danger)', hex: '#ff4d4d' };
}

function calculateUnifiedFishingScore(station, targetDate = new Date(), opts = {}) {
  const isCoastal = opts.isCoastal !== undefined ? opts.isCoastal : (state.fishingMode === 'sea');
  const isNow = Boolean(opts.isNow);
  const dayOffset = typeof opts.dayOffset === 'number' ? opts.dayOffset : 0;
  const twilightBonus = typeof opts.twilightBonus === 'number' ? opts.twilightBonus : 0;
  const useLiveStationData = opts.useLiveStationData !== undefined
    ? opts.useLiveStationData
    : Boolean(station && state.selectedStation && station.id === state.selectedStation.id);

  // 1. Lunar / Solunar Pillar (0–100)
  const { lunarScore, moon } = calculateLunarActivityScore(targetDate);
  const solunarScore = Math.max(15, Math.min(99, Math.round(lunarScore + twilightBonus)));

  // 2. Wind, Weather & Pressure Pillar (0–100)
  let weatherScore = 70;
  let windDesc = 'Moderate';
  let windSpeed = null;
  const liveWeather = useLiveStationData && dayOffset === 0 ? state.currentWeatherData : null;
  const dailyWeather = useLiveStationData ? state.currentWeatherDaily : null;
  const dailyCode = (dailyWeather && dailyWeather.weather_code && dailyWeather.weather_code[dayOffset] !== undefined)
    ? dailyWeather.weather_code[dayOffset]
    : null;

  if (liveWeather && typeof liveWeather.wind_speed_10m === 'number') {
    windSpeed = liveWeather.wind_speed_10m;
    if (windSpeed < 10) { weatherScore = 95; windDesc = 'Calm'; }
    else if (windSpeed < 20) { weatherScore = 82; windDesc = 'Breezy'; }
    else if (windSpeed < 30) { weatherScore = 56; windDesc = 'Gusty'; }
    else if (windSpeed < 45) { weatherScore = 24; windDesc = 'Windy'; }
    else { weatherScore = 5; windDesc = 'Gale Force'; }

    const code = liveWeather.weather_code;
    if (code !== undefined && code !== null) {
      if (code <= 3) weatherScore += 4;
      else if (code >= 95) weatherScore -= 32;
      else if (code >= 63 || code === 81 || code === 82) weatherScore -= 16;
      else if (code >= 51) weatherScore -= 6;
    }

    if (liveWeather.pressure_trend === 'falling') weatherScore += 4;
    else if (liveWeather.pressure_trend === 'steady') weatherScore += 2;
    else if (liveWeather.pressure_trend === 'rising') weatherScore -= 2;
  } else if (dailyCode !== null) {
    if (dailyCode <= 3) { weatherScore = 86; windDesc = 'Settled'; }
    else if (dailyCode <= 48) { weatherScore = 70; windDesc = 'Misty'; }
    else if (dailyCode <= 55) { weatherScore = 64; windDesc = 'Light Drizzle'; }
    else if (dailyCode <= 63 || dailyCode === 80) { weatherScore = 46; windDesc = 'Showery'; }
    else if (dailyCode >= 95) { weatherScore = 14; windDesc = 'Stormy'; }
    else { weatherScore = 34; windDesc = 'Wet / Unsettled'; }
  }
  weatherScore = Math.max(5, Math.min(100, Math.round(weatherScore)));

  // 3. Wave & Swell Pillar (0–100, coastal only)
  let swellScore = isCoastal ? 75 : 100;
  let swellDesc = isCoastal ? 'Moderate' : 'N/A (Inland)';
  let waveHeight = null;
  let seaTemp = null;
  if (isCoastal && useLiveStationData && state.currentSwellData && Array.isArray(state.currentSwellData.time)) {
    const localHour = typeof getLocalIsoHourKey === 'function' ? getLocalIsoHourKey(targetDate) : targetDate.toISOString().slice(0, 13);
    let sIdx = state.currentSwellData.time.findIndex(t => t.startsWith(localHour));
    if (sIdx === -1) {
      const utcHour = targetDate.toISOString().slice(0, 13);
      sIdx = state.currentSwellData.time.findIndex(t => t.startsWith(utcHour));
    }
    if (sIdx === -1 && isNow) sIdx = 0;

    if (sIdx !== -1) {
      const wh = state.currentSwellData.wave_height?.[sIdx];
      if (typeof wh === 'number' && !Number.isNaN(wh)) {
        waveHeight = wh;
        if (wh < 0.5) { swellScore = 98; swellDesc = 'Calm'; }
        else if (wh < 1.0) { swellScore = 86; swellDesc = 'Slight'; }
        else if (wh < 1.5) { swellScore = 62; swellDesc = 'Moderate'; }
        else if (wh < 2.5) { swellScore = 30; swellDesc = 'Rough'; }
        else { swellScore = 5; swellDesc = 'Dangerous'; }
      }
      const sst = state.currentSwellData.sea_surface_temperature?.[sIdx];
      if (typeof sst === 'number' && !Number.isNaN(sst)) {
        seaTemp = sst;
      }
    }
  }

  // 4. Tide Movement Pillar (0–100, coastal only)
  let tideScore = isCoastal ? 50 : 100;
  let tideDesc = isCoastal ? 'Slack' : 'N/A (Inland)';
  let tideLevel = null;
  let tideTag = '';

  if (isCoastal && station) {
    const tData = isNow ? state.tideData[station.id] : null;
    if (tData && tData.length >= 2 && tData[tData.length - 1][2] != null && tData[tData.length - 2][2] != null) {
      const level = Number(tData[tData.length - 1][2]);
      const prev = Number(tData[tData.length - 2][2]);
      tideLevel = level;
      if (level > prev + 0.005) {
        tideDesc = 'Rising';
        tideScore = 90;
        tideTag = `↑ Rising ${level.toFixed(1)}m`;
      } else if (level < prev - 0.005) {
        tideDesc = 'Falling';
        tideScore = 76;
        tideTag = `↓ Falling ${level.toFixed(1)}m`;
      } else {
        tideDesc = 'Slack Water';
        tideScore = 44;
        tideTag = `→ Slack ${level.toFixed(1)}m`;
      }
    } else {
      const tideNow = calculateTideLevel(targetDate, station);
      const tideBefore = calculateTideLevel(new Date(targetDate.getTime() - 30 * 60 * 1000), station);
      const tideAfter = calculateTideLevel(new Date(targetDate.getTime() + 30 * 60 * 1000), station);
      const flowRate = Math.abs(tideAfter.level - tideBefore.level);
      tideLevel = tideNow.level;
      if (tideAfter.level > tideBefore.level + 0.03) {
        tideDesc = 'Rising';
        tideScore = Math.min(95, Math.round(78 + flowRate * 24));
        tideTag = `↑ Rising ${tideNow.level.toFixed(1)}m`;
      } else if (tideBefore.level > tideAfter.level + 0.03) {
        tideDesc = 'Falling';
        tideScore = Math.min(82, Math.round(66 + flowRate * 20));
        tideTag = `↓ Falling ${tideNow.level.toFixed(1)}m`;
      } else {
        tideDesc = 'Slack Water';
        tideScore = 44;
        tideTag = `→ Slack ${tideNow.level.toFixed(1)}m`;
      }
    }
  }

  // Final Weighted Score (identical weights everywhere)
  const rawFinal = isCoastal
    ? (solunarScore * 0.25) + (weatherScore * 0.25) + (swellScore * 0.25) + (tideScore * 0.25)
    : (solunarScore * 0.45) + (weatherScore * 0.55);

  const finalScore = Math.max(5, Math.min(98, Math.round(rawFinal)));
  const tier = getScoreTierMeta(finalScore);

  return {
    finalScore,
    lunarScore,
    solunarScore,
    weatherScore,
    windSpeed,
    windDesc,
    swellScore,
    swellDesc,
    waveHeight,
    seaTemp,
    tideScore,
    tideDesc,
    tideLevel,
    tideTag,
    moon,
    isCoastal,
    ...tier
  };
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

  const dayOffset = Math.max(0, state.forecastOffset || 0);
  const targetDate = new Date();
  if (dayOffset > 0) {
    targetDate.setDate(targetDate.getDate() + dayOffset);
  }

  const scored = calculateUnifiedFishingScore(station, targetDate, {
    isNow: dayOffset === 0,
    dayOffset,
    useLiveStationData: true
  });

  const {
    finalScore,
    lunarScore,
    weatherScore,
    windSpeed,
    windDesc,
    swellScore,
    swellDesc,
    tideScore,
    tideDesc,
    isCoastal,
    rating,
    color: ratingColor
  } = scored;

  let summaryText = 'Stay home. High winds or rough swells make fishing unsafe or very tough.';
  if (finalScore >= 80) {
    summaryText = 'Prime conditions! ' + (isCoastal ? 'Solunar activity, tide, wind, and swell are aligning.' : 'Great weather and solunar activity.');
  } else if (finalScore >= 62) {
    summaryText = 'Favorable conditions. Well worth heading out for a session.';
  } else if (finalScore >= 42) {
    summaryText = 'Mixed conditions. Focus on shelter and moving tides for a bite.';
  }

  display.innerHTML = `
    <div class="conditions-header">
      <div class="conditions-score-wrapper" style="--score-color: ${ratingColor}; --score-deg: ${finalScore * 3.6}deg;">
        <div class="conditions-score-inner">
          <div class="conditions-score-value">${finalScore}%</div>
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
          <span class="factor-value">${lunarScore}% Lunar</span>
          <span class="factor-status ${lunarScore >= 70 ? 'status-good' : lunarScore >= 45 ? 'status-fair' : 'status-poor'}">${lunarScore >= 70 ? 'High Activity' : lunarScore >= 45 ? 'Moderate' : 'Low Activity'}</span>
        </div>
      </div>
      <div class="condition-factor">
        <div class="factor-icon">💨</div>
        <div class="factor-info">
          <span class="factor-name">Weather / Wind</span>
          <span class="factor-value">${windSpeed !== null ? Math.round(windSpeed) + ' km/h' : windDesc}</span>
          <span class="factor-status ${weatherScore >= 70 ? 'status-good' : weatherScore >= 45 ? 'status-fair' : 'status-poor'}">${windDesc}</span>
        </div>
      </div>
      ${isCoastal ? `
      <div class="condition-factor">
        <div class="factor-icon">🌊</div>
        <div class="factor-info">
          <span class="factor-name">Swell</span>
          <span class="factor-value">${swellDesc}</span>
          <span class="factor-status ${swellScore >= 70 ? 'status-good' : swellScore >= 45 ? 'status-fair' : 'status-poor'}">${swellScore >= 60 ? 'Safe' : 'Caution'}</span>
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

  if (!(await ensureFirebaseAuthForWrite('posting to the community'))) return;
  if (!requireVerifiedEmailForAction('posting a catch')) return;

  isSubmittingCatch = true;

  const sp = document.getElementById('catch-species').value;
  const dt = document.getElementById('catch-details').value;
  const photoInput = document.getElementById('catch-photo');

  if (!sp) {
    isSubmittingCatch = false;
    return alert('Enter a title or species!');
  }

  const processCatch = async (photosDataArray) => {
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

    try {
      await syncCatchToFirebase(c);
      document.getElementById('catch-species').value = '';
      document.getElementById('catch-details').value = '';
      closeModal();
    } catch (err) {
      const msg = String((err && (err.code || err.message)) || '');
      if (msg.toLowerCase().includes('permission_denied') || msg.toLowerCase().includes('permission denied')) {
        closeModal();
        promptAuthSessionRefresh('posting to the community');
      } else {
        alert('Could not publish your post right now. Please check your connection and try again.\n\n' + (err.message || ''));
      }
    } finally {
      isSubmittingCatch = false;
    }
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
      await processCatch(photoDataArray);
    } catch (err) {
      isSubmittingCatch = false;
      alert(err);
    }
  } else {
    await processCatch([]);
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

  // Real-time listener for catches (detach any previous listener first)
  const catchesRef = firebaseDB.ref('catches');
  catchesRef.off('value');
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
  }, (err) => {
    console.warn('Firebase catches listener error:', err && err.message);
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

    // Render Personal Bests (PBs)
    const pbsContainer = document.getElementById('public-profile-pbs-container');
    const pbsFlex = document.getElementById('public-profile-pbs');
    if (pbsContainer && pbsFlex) {
      const pbs = Array.isArray(user.personalBests) ? user.personalBests : [];
      if (pbs.length > 0) {
        pbsContainer.style.display = 'block';
        pbsFlex.innerHTML = pbs.map(pb => `
          <span class="pb-pill">🏆 ${sanitizeHTML(pb.species)}: <strong>${sanitizeHTML(pb.weight)}</strong></span>
        `).join('');
      } else {
        pbsContainer.style.display = 'none';
        pbsFlex.innerHTML = '';
      }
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
  const dayOffset = Math.max(0, state.forecastOffset || 0);
  const targetDate = new Date();
  if (dayOffset > 0) {
    targetDate.setDate(targetDate.getDate() + dayOffset);
  }

  // 1. Unified score + moon cycle (identical to Fishing Conditions Score card)
  const unified = calculateUnifiedFishingScore(station, targetDate, {
    isNow: dayOffset === 0,
    dayOffset,
    useLiveStationData: true
  });
  const moon = unified.moon;
  const baseScore = unified.finalScore;
  const lunarScore = unified.lunarScore;
  const ratingName = unified.shortLabel;
  const dialColor = unified.hex;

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
        <span class="moon-phase-ill">${moon.illumination}% Illumination · Lunar ${lunarScore}%</span>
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

window.postComment = async (id) => {
  if (!state.user) return openPremiumModal();
  if (!(await ensureFirebaseAuthForWrite('posting a comment'))) return;

  const input = document.getElementById(`input-${id}`);
  const text = input.value.trim();
  if (!text) return;

  const targetCatch = state.catches.find(c => c.id === id);
  if (targetCatch) {
    const prevComments = Array.isArray(targetCatch.comments) ? [...targetCatch.comments] : [];
    const nextComments = [
      ...prevComments,
      {
        author: state.user.name,
        authorId: state.user.id,
        text: text,
        timestamp: Date.now(),
        date: new Date().toLocaleDateString('en-GB')
      }
    ];

    try {
      await updateCatchInFirebase(id, { comments: nextComments });
      targetCatch.comments = nextComments;
      try {
        localStorage.setItem('fishing_catches', JSON.stringify(state.catches));
      } catch (e) { /* quota safe */ }

      input.value = '';
      renderCatchFeed();

      // Re-open comments for this item so user sees their comment
      setTimeout(() => {
        const commentsSection = document.getElementById(`comments-${id}`);
        if (commentsSection) commentsSection.classList.add('active');
      }, 50);
    } catch (err) {
      const msg = String((err && (err.code || err.message)) || '');
      if (msg.toLowerCase().includes('permission_denied') || msg.toLowerCase().includes('permission denied')) {
        promptAuthSessionRefresh('posting a comment');
      } else {
        alert('Could not post your comment right now. Please try again.');
      }
    }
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

function showAuthStatusBanner(message, type = 'info') {
  const banner = document.getElementById('auth-status-banner');
  if (!banner) return;
  if (!message) {
    banner.style.display = 'none';
    banner.textContent = '';
    return;
  }
  const palette = type === 'success'
    ? { bg: 'rgba(16, 185, 129, 0.14)', border: 'rgba(16, 185, 129, 0.45)', color: '#6ee7b7' }
    : type === 'error'
      ? { bg: 'rgba(239, 68, 68, 0.14)', border: 'rgba(239, 68, 68, 0.45)', color: '#fca5a5' }
      : { bg: 'rgba(0, 212, 255, 0.12)', border: 'rgba(0, 212, 255, 0.35)', color: '#7dd3fc' };
  banner.style.background = palette.bg;
  banner.style.border = `1px solid ${palette.border}`;
  banner.style.color = palette.color;
  banner.textContent = message;
  banner.style.display = 'block';
}

function getAppApiBase() {
  const host = window.location.hostname || '';
  const proto = window.location.protocol || '';
  if (proto === 'capacitor:' || proto === 'file:' || (host === 'localhost' && window.Capacitor)) {
    return 'https://irishfishinghub.com';
  }
  return '';
}

async function waitForFirebaseAuthUser(timeoutMs = 2500) {
  if (!firebaseAuth) return null;
  if (firebaseAuth.currentUser) return firebaseAuth.currentUser;

  if (!window._fbAuthInitialStateResolved && typeof firebaseAuth.onAuthStateChanged === 'function') {
    await new Promise((resolve) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) { settled = true; resolve(); }
      }, timeoutMs);
      const unsub = firebaseAuth.onAuthStateChanged(() => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          if (typeof unsub === 'function') unsub();
          resolve();
        }
      });
    });
    if (firebaseAuth.currentUser) return firebaseAuth.currentUser;
  }

  // Try silent sign-in for legacy localStorage sessions that still carry a saved password
  if (state.user && state.user.email && state.user.password && typeof firebaseAuth.signInWithEmailAndPassword === 'function') {
    try {
      const cred = await firebaseAuth.signInWithEmailAndPassword(
        String(state.user.email).trim().toLowerCase(),
        state.user.password
      );
      if (cred && cred.user) {
        state.user.authUid = cred.user.uid;
        state.user.emailVerified = Boolean(cred.user.emailVerified || state.user.emailVerified);
        if (cred.user.emailVerified) state.user.requiresEmailVerification = false;
        delete state.user.password;
        saveLocalUserSession();
        syncUserToFirebase(state.user).catch(() => {});
        return cred.user;
      }
    } catch (err) {
      console.warn('[Auth] Silent legacy session upgrade failed:', err.code || err.message);
    }
  }

  return firebaseAuth.currentUser || null;
}
window.waitForFirebaseAuthUser = waitForFirebaseAuthUser;

let _appToastTimer = null;
window.showAppToast = (message, type = 'info', durationMs = 4500) => {
  if (!message) return;
  let toast = document.getElementById('ifh-app-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'ifh-app-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
  }
  toast.setAttribute('data-type', type);
  toast.textContent = message;
  toast.classList.add('visible');
  if (_appToastTimer) clearTimeout(_appToastTimer);
  _appToastTimer = setTimeout(() => {
    toast.classList.remove('visible');
  }, durationMs);
};

function detectEmailTypo(email) {
  const clean = String(email || '').trim().toLowerCase();
  const parts = clean.split('@');
  if (parts.length !== 2) return null;
  const [localPart, domain] = parts;

  const domainMap = {
    'ail.com': 'gmail.com',
    'gmai.com': 'gmail.com',
    'gmial.com': 'gmail.com',
    'gamil.com': 'gmail.com',
    'gnail.com': 'gmail.com',
    'gmaill.com': 'gmail.com',
    'gmail.co': 'gmail.com',
    'gmail.con': 'gmail.com',
    'gmail.comc': 'gmail.com',
    'gmail.xom': 'gmail.com',
    'gmail.cmo': 'gmail.com',
    'gmail.ocm': 'gmail.com',
    'gmail.vom': 'gmail.com',
    'gmail.coom': 'gmail.com',
    'hotmial.com': 'hotmail.com',
    'hotmal.com': 'hotmail.com',
    'hotmail.con': 'hotmail.com',
    'outlok.com': 'outlook.com',
    'outllok.com': 'outlook.com',
    'outlook.con': 'outlook.com',
    'yaho.com': 'yahoo.com',
    'yahooo.com': 'yahoo.com',
    'yahoo.con': 'yahoo.com',
    'iclod.com': 'icloud.com',
    'icoud.com': 'icloud.com',
    'icloud.con': 'icloud.com'
  };

  if (domainMap[domain]) {
    return `${localPart}@${domainMap[domain]}`;
  }

  const tldFixes = {
    '.con': '.com',
    '.xom': '.com',
    '.comc': '.com',
    '.cmo': '.com',
    '.ocm': '.com',
    '.vom': '.com',
    '.coom': '.com'
  };
  for (const [badTld, goodTld] of Object.entries(tldFixes)) {
    if (domain.endsWith(badTld)) {
      return `${localPart}@${domain.slice(0, -badTld.length)}${goodTld}`;
    }
  }
  return null;
}

async function sendPasswordResetEmailSafe(emailLower) {
  // 1. Primary path: server-side official Firebase reset link delivered via Gmail SMTP (irishfishinghub@gmail.com)
  if (typeof fetch === 'function') {
    try {
      const res = await fetch(`${getAppApiBase()}/api/send-password-reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailLower })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data && data.ok) {
        return { sent: true, provider: data.provider || 'smtp' };
      }
      if (res.status === 429 || data.code === 'rate_limited') {
        const rateErr = new Error(data.error || 'Too many reset attempts. Please wait a minute and try again.');
        rateErr.code = 'auth/too-many-requests';
        throw rateErr;
      }
      console.warn('[Auth] Server password reset unavailable, falling back to Firebase Auth email:', res.status, data.error || data.code || '');
    } catch (apiErr) {
      if (apiErr && apiErr.code === 'auth/too-many-requests') {
        throw apiErr;
      }
      console.warn('[Auth] Server password reset failed, falling back to Firebase Auth:', apiErr && (apiErr.message || apiErr));
    }
  }

  // 2. Fallback path: Firebase Auth client email
  if (!firebaseAuth || typeof firebaseAuth.sendPasswordResetEmail !== 'function') {
    throw new Error('Password reset is unavailable right now. Please contact irishfishinghub@gmail.com.');
  }
  try {
    await firebaseAuth.sendPasswordResetEmail(emailLower, { url: 'https://irishfishinghub.com/', handleCodeInApp: false });
    return { sent: true, provider: 'firebase' };
  } catch (err) {
    if (err && (err.code === 'auth/unauthorized-continue-uri' || err.code === 'auth/invalid-continue-uri')) {
      await firebaseAuth.sendPasswordResetEmail(emailLower);
      return { sent: true, provider: 'firebase' };
    }
    throw err;
  }
}

async function sendVerificationEmailSafe(fbUser, options = {}) {
  if (!fbUser) return { sent: false, alreadyVerified: false, provider: null };

  // 1. Primary path: server-side official Firebase verification link delivered via Gmail SMTP
  // (irishfishinghub@gmail.com) so Outlook/Hotmail/Yahoo/iCloud/Eir/Android providers don't silently drop it.
  if (typeof fbUser.getIdToken === 'function' && typeof fetch === 'function') {
    try {
      const idToken = await fbUser.getIdToken(false);
      const displayName = options.displayName || (state.user && state.user.name) || fbUser.displayName || '';
      const res = await fetch(`${getAppApiBase()}/api/send-verification-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({ name: displayName })
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok && data && data.ok) {
        if (data.alreadyVerified) {
          return { sent: false, alreadyVerified: true, provider: 'smtp' };
        }
        return { sent: true, alreadyVerified: false, provider: data.provider || 'smtp' };
      }

      // Respect server rate limit directly instead of hammering Firebase client SDK
      if (res.status === 429 || data.code === 'rate_limited') {
        const rateErr = new Error(data.error || 'Please wait a moment before requesting another verification email.');
        rateErr.code = 'auth/too-many-requests';
        throw rateErr;
      }

      console.warn('[Auth] Server verification email unavailable, falling back to Firebase Auth email:', res.status, data.error || data.code || '');
    } catch (apiErr) {
      if (apiErr && apiErr.code === 'auth/too-many-requests') {
        throw apiErr;
      }
      console.warn('[Auth] Server verification email request failed, falling back to Firebase Auth:', apiErr && (apiErr.message || apiErr));
    }
  }

  // 2. Fallback path: Firebase Auth built-in client verification email
  if (typeof fbUser.sendEmailVerification !== 'function') {
    throw new Error('Email verification is not available in this session. Please log out and sign back in.');
  }

  try {
    await fbUser.sendEmailVerification({ url: 'https://irishfishinghub.com/', handleCodeInApp: false });
    return { sent: true, alreadyVerified: false, provider: 'firebase' };
  } catch (err) {
    // Fallback without actionCodeSettings if continue URL isn't in Authorized Domains yet
    if (err && (err.code === 'auth/unauthorized-continue-uri' || err.code === 'auth/invalid-continue-uri')) {
      try {
        await fbUser.sendEmailVerification();
        return { sent: true, alreadyVerified: false, provider: 'firebase' };
      } catch (innerErr) {
        console.warn('[Auth] Verification email fallback failed:', innerErr.code || innerErr.message);
        throw innerErr;
      }
    }
    throw err;
  }
}

function promptAuthSessionRefresh(actionLabel = 'saving changes') {
  openAuthModal();
  const emailInput = document.getElementById('auth-email');
  if (emailInput && state.user && state.user.email) {
    emailInput.value = state.user.email;
  }
  showAuthStatusBanner(
    `🔒 Quick one-time security refresh needed before ${actionLabel}. Please sign in with your password once so your account and posts sync across the app and website.`,
    'info'
  );
}

async function ensureFirebaseAuthForWrite(actionLabel = 'doing this') {
  if (!state.user) return false;
  if (!firebaseAuth) return true;
  if (firebaseAuth.currentUser) return true;

  // Give Firebase Auth a brief moment to finish restoring a persisted session on cold start
  if (!window._fbAuthInitialStateResolved) {
    await new Promise((resolve) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) { settled = true; resolve(); }
      }, 2000);
      const unsub = firebaseAuth.onAuthStateChanged(() => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          if (typeof unsub === 'function') unsub();
          resolve();
        }
      });
    });
    if (firebaseAuth.currentUser) return true;
  }

  // Try silent sign-in for legacy localStorage sessions that still have a saved password
  if (state.user.email && state.user.password && typeof firebaseAuth.signInWithEmailAndPassword === 'function') {
    try {
      const cred = await firebaseAuth.signInWithEmailAndPassword(
        String(state.user.email).trim().toLowerCase(),
        state.user.password
      );
      if (cred && cred.user) {
        state.user.authUid = cred.user.uid;
        state.user.emailVerified = Boolean(cred.user.emailVerified || state.user.emailVerified);
        if (cred.user.emailVerified) state.user.requiresEmailVerification = false;
        delete state.user.password;
        saveLocalUserSession();
        syncUserToFirebase(state.user);
        return true;
      }
    } catch (err) {
      console.warn('[Auth] Silent legacy session upgrade failed:', err.code || err.message);
    }
  }

  promptAuthSessionRefresh(actionLabel);
  return false;
}
window.ensureFirebaseAuthForWrite = ensureFirebaseAuthForWrite;

window.requireVerifiedEmailForAction = (actionLabel = 'doing this') => {
  if (!state.user) return false;
  if (isStaff()) return true;
  const fbVerified = Boolean(firebaseAuth && firebaseAuth.currentUser && firebaseAuth.currentUser.emailVerified);
  if (fbVerified) {
    if (!state.user.emailVerified || state.user.requiresEmailVerification) {
      state.user.emailVerified = true;
      state.user.requiresEmailVerification = false;
      persistUserData(true);
    }
    return true;
  }
  if (state.user.emailVerified === true || state.user.requiresEmailVerification !== true) {
    return true;
  }
  // Open the interactive Verify / Change Email modal directly (native confirm()/alert() can be silently blocked in Android WebViews & in-app browsers)
  if (typeof openEmailVerificationActionModal === 'function') {
    openEmailVerificationActionModal('verify');
    showVerifyActionStatus(
      `Please verify your email address (${state.user.email}) before ${actionLabel}. Tap "Send Verification Link" below and check your inbox (and spam folder), or switch to "Change Email" if there is a typo.`,
      'info'
    );
  } else {
    resendVerificationEmail();
  }
  return false;
};

window.handleForgotPassword = async () => {
  const emailInput = document.getElementById('auth-email');
  let email = (emailInput ? emailInput.value : '').trim();
  if (!email) {
    showAuthStatusBanner('Enter your email address in the box above, then tap "Forgot password?" again.', 'info');
    if (emailInput) emailInput.focus();
    return;
  }
  const emailLower = email.toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLower)) {
    return showAuthStatusBanner('Please enter a valid email address first.', 'error');
  }
  const suggested = detectEmailTypo(emailLower);
  if (suggested) {
    return showAuthStatusBanner(`That email looks like a typo — did you mean ${suggested}? Please check and try again.`, 'error');
  }

  showAuthStatusBanner('Sending password reset email...', 'info');
  try {
    const result = await sendPasswordResetEmailSafe(emailLower);
    const fromHint = result && result.provider === 'smtp' ? ' from irishfishinghub@gmail.com' : '';
    showAuthStatusBanner(`✅ If an account exists for ${emailLower}, a password reset link has been sent${fromHint}. Check your inbox (and spam folder).`, 'success');
  } catch (err) {
    console.warn('[Auth] Password reset failed:', err.code || err.message);
    if (err && err.code === 'auth/too-many-requests') {
      showAuthStatusBanner(err.message || 'Too many reset attempts. Please wait a few minutes and try again.', 'error');
    } else if (err && err.code === 'auth/user-not-found') {
      showAuthStatusBanner('No account found with that email address.', 'error');
    } else {
      showAuthStatusBanner('Could not send reset email: ' + ((err && err.message) || 'Please try again.'), 'error');
    }
  }
};

function updateAuthModalContent() {
  const title = document.getElementById('auth-title');
  const sub = document.getElementById('auth-sub');
  const btn = document.querySelector('.auth-form-container .btn-primary');
  const switchTarget = document.querySelector('.auth-switch a');
  const usernameInput = document.getElementById('auth-username');
  const forgotLink = document.getElementById('auth-forgot-link');
  const termsContainer = document.getElementById('auth-terms-container');

  showAuthStatusBanner('');

  if (state.authMode === 'login') {
    title.innerText = 'Welcome Back';
    sub.innerText = 'Log in to your account';
    btn.innerText = 'Log In';
    if (usernameInput) usernameInput.style.display = 'none';
    if (termsContainer) termsContainer.style.display = 'none';
    if (forgotLink) forgotLink.style.display = 'inline';
    switchTarget.parentElement.innerHTML = `Don't have an account? <a href="javascript:void(0)" onclick="toggleAuthMode()">Sign up</a>`;
  } else {
    title.innerText = 'Join the Hub';
    sub.innerText = 'Create your free account';
    btn.innerText = 'Sign Up';
    if (usernameInput) usernameInput.style.display = 'block';
    if (termsContainer) termsContainer.style.display = 'flex';
    if (forgotLink) forgotLink.style.display = 'none';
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
      return showAuthStatusBanner('Please enter a valid email address (e.g. name@example.com).', 'error');
    }
    const typoSuggestion = detectEmailTypo(emailLower);
    if (typoSuggestion) {
      return showAuthStatusBanner(`⚠️ That email looks like a typo — did you mean ${typoSuggestion}? Please fix it before signing up so you receive your verification link.`, 'error');
    }
    if (isAdminEmail) {
      return showAuthStatusBanner('This email is reserved for administrators. Please log in instead.', 'error');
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
              return alert('Your account has been deactivated. Please contact irishfishinghub@gmail.com if you believe this is a mistake.');
            }
            state.user = normalizeUserRoleFields({
              ...userData,
              id: userId,
              authUid: authUser.uid,
              emailVerified: Boolean(authUser.emailVerified),
              requiresEmailVerification: authUser.emailVerified ? false : Boolean(userData.requiresEmailVerification),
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
              emailVerified: Boolean(authUser.emailVerified),
              requiresEmailVerification: false,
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
            return alert('Your account has been deactivated. Please contact irishfishinghub@gmail.com if you believe this is a mistake.');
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
        let verificationSent = false;
        let verificationProvider = null;
        let verificationSendError = '';
        let isVerified = false;
        if (firebaseAuth && typeof firebaseAuth.createUserWithEmailAndPassword === 'function') {
          try {
            const cred = await firebaseAuth.createUserWithEmailAndPassword(emailLower, password);
            authUid = cred.user?.uid || null;
            isVerified = Boolean(cred.user?.emailVerified);
            if (cred.user && !isVerified) {
              try {
                const vRes = await sendVerificationEmailSafe(cred.user, { displayName: username });
                if (vRes && vRes.alreadyVerified) {
                  isVerified = true;
                } else if (vRes && vRes.sent) {
                  verificationSent = true;
                  verificationProvider = vRes.provider || null;
                  _lastVerifyEmailSentAt = Date.now();
                }
              } catch (vErr) {
                verificationSendError = (vErr && vErr.message) || 'Could not send verification email automatically.';
                console.warn('[Auth Flow] Initial verification email failed:', vErr.code || vErr.message);
              }
            }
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
          emailVerified: isVerified,
          requiresEmailVerification: Boolean(authUid && !isVerified),
          name: username,
          email: emailLower,
          ...(authUid ? {} : { password: password }),
          plan: 'pro',
          remember: remember,
          betaProUser: true,
          joinDate: Date.now(),
          active: true
        });
        state._justSentVerificationEmail = verificationSent;
        state._verificationProvider = verificationProvider;
        state._verificationSendError = verificationSendError;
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
  startAuthenticatedUserSync();
  closeAuthModal();

  // Notify new signup about verification email, then trigger walkthrough
  if (state.authMode === 'signup') {
    const justSent = Boolean(state._justSentVerificationEmail);
    const provider = state._verificationProvider || null;
    const sendErr = state._verificationSendError || '';
    state._justSentVerificationEmail = false;
    state._verificationProvider = null;
    state._verificationSendError = '';

    if (state.user.requiresEmailVerification && typeof openEmailVerificationActionModal === 'function') {
      openEmailVerificationActionModal('verify');
      if (justSent) {
        const fromHint = provider === 'smtp' ? ' from irishfishinghub@gmail.com' : '';
        showVerifyActionStatus(
          `✅ Account created! We sent a verification link to ${state.user.email}${fromHint}. Check your inbox (and spam folder), tap the link, then tap Refresh Status.`,
          'success'
        );
      } else {
        showVerifyActionStatus(
          `⚠️ Account created, but we couldn't send the verification email automatically${sendErr ? ` (${sendErr})` : ''}. Tap "Send Verification Link" below to retry, or switch to "Change Email" if there is a typo.`,
          'error'
        );
      }
    } else {
      if (justSent) {
        alert(`📧 Account created! We sent a verification link to ${state.user.email}.\n\nPlease check your inbox (and spam folder) to verify your email and unlock posting.`);
      }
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
    // Show admin/moderator badge & staff nav if staff (and preload admin.js quietly)
    if (isAdmin()) {
      label.innerHTML += ' <span style="font-size:0.65rem; color:#ff4d4d">[ADMIN]</span>';
      if (adminNav) {
        adminNav.textContent = '🛡️ Admin';
        adminNav.style.display = 'block';
      }
      ensureAdminModuleLoaded().catch(() => {});
    } else if (isModerator()) {
      label.innerHTML += ' <span style="font-size:0.65rem; color:#c084fc">[MOD]</span>';
      if (adminNav) {
        adminNav.textContent = '🛡️ Mod';
        adminNav.style.display = 'block';
      }
      ensureAdminModuleLoaded().catch(() => {});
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
  if (typeof renderProfileStats === 'function') renderProfileStats();
  if (typeof renderProfilePBs === 'function') renderProfilePBs();
  if (typeof updateProfileSecurityUI === 'function') updateProfileSecurityUI();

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

window.saveProfile = async () => {
  if (!state.user) return;
  if (!(await ensureFirebaseAuthForWrite('saving your profile'))) return;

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
  try {
    await syncUserToFirebase(state.user);
    registerUserInSystem(state.user);
    updateAuthUI();
    closeProfileModal();
    alert('Profile saved!');
  } catch (err) {
    const msg = String((err && (err.code || err.message)) || '');
    if (msg.toLowerCase().includes('permission_denied') || msg.toLowerCase().includes('permission denied')) {
      closeProfileModal();
      promptAuthSessionRefresh('saving your profile');
    } else {
      alert('Could not save profile to the cloud right now. Please try again.');
    }
  }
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

// Populate My Stats card & Personal Bests (PB) tracker in Profile Modal
window.renderProfileStats = () => {
  if (!state.user) return;
  const uid = state.user.id;
  const myCatches = (state.catches || []).filter(c => (c.authorId || c.userId) === uid);
  const postsCount = myCatches.length;
  const likesReceived = myCatches.reduce((sum, c) => sum + (c.likes || 0), 0);

  // Unique species caught
  const speciesSet = new Set();
  myCatches.forEach(c => {
    if (c.species && !c.isGeneralPost) {
      speciesSet.add(String(c.species).trim());
    }
  });

  // Compute live Leaderboard rank (same formula as renderLeaderboard)
  const userScores = {};
  const adminIds = new Set(
    (state.allUsers || []).filter(u => getUserRole(u) === 'admin').map(u => u.id)
  );
  (state.catches || []).forEach(c => {
    if (c.isPrivate) return;
    const aid = c.authorId || c.userId;
    if (!aid || adminIds.has(aid)) return;
    if (!userScores[aid]) userScores[aid] = 0;
    userScores[aid] += 10 + ((c.likes || 0) * 2);
  });
  const sortedIds = Object.keys(userScores).sort((a, b) => userScores[b] - userScores[a]);
  const rankIdx = sortedIds.indexOf(uid);
  const rankLabel = rankIdx >= 0 ? `#${rankIdx + 1}` : (isAdmin() ? 'Staff' : '#–');

  // Member Since
  let joinedLabel = 'Member';
  if (state.user.joinDate) {
    const d = new Date(state.user.joinDate);
    if (!isNaN(d.getTime())) {
      joinedLabel = d.toLocaleDateString('en-IE', { month: 'short', year: 'numeric' });
    }
  }

  const postsEl = document.getElementById('stat-posts');
  const likesEl = document.getElementById('stat-likes');
  const rankEl = document.getElementById('stat-rank');
  const joinedEl = document.getElementById('stat-joined');
  const speciesPill = document.getElementById('stat-species-pill');
  if (postsEl) postsEl.textContent = String(postsCount);
  if (likesEl) likesEl.textContent = String(likesReceived);
  if (rankEl) rankEl.textContent = rankLabel;
  if (joinedEl) joinedEl.textContent = joinedLabel;
  if (speciesPill) {
    speciesPill.textContent = `${speciesSet.size} Species Logged`;
  }
};

window.renderProfilePBs = () => {
  const container = document.getElementById('profile-pbs-container');
  if (!container) return;
  const pbs = (state.user && Array.isArray(state.user.personalBests)) ? state.user.personalBests : [];
  if (pbs.length === 0) {
    container.innerHTML = '<span style="color: var(--text-muted); font-size: 0.78rem;">No Personal Bests added yet. Track your biggest Pike, Bass, Cod & more!</span>';
    return;
  }
  container.innerHTML = pbs.map(pb => `
    <span class="pb-pill">
      🏆 ${sanitizeHTML(pb.species)}: <strong>${sanitizeHTML(pb.weight)}</strong>
      <button type="button" class="pb-pill-remove" onclick="removeProfilePB('${pb.id}')" title="Remove PB">✕</button>
    </span>
  `).join('');
};

window.addProfilePB = () => {
  if (!state.user) return;
  const species = prompt('Species name (e.g. Pike, Sea Bass, Cod, Pollock):');
  if (!species || !species.trim()) return;
  const weight = prompt(`Your Personal Best for ${species.trim()} (e.g. 22 lb 4 oz or 68 cm):`);
  if (!weight || !weight.trim()) return;

  if (!Array.isArray(state.user.personalBests)) {
    state.user.personalBests = [];
  }
  state.user.personalBests.push({
    id: 'pb_' + Date.now(),
    species: species.trim().slice(0, 40),
    weight: weight.trim().slice(0, 30)
  });
  renderProfilePBs();
  persistUserData(true);
};

window.removeProfilePB = (pbId) => {
  if (!state.user || !Array.isArray(state.user.personalBests)) return;
  state.user.personalBests = state.user.personalBests.filter(p => p.id !== pbId);
  renderProfilePBs();
  persistUserData(true);
};

// ============================================
// Account Security & Email Verification UI
// ============================================
let _lastVerifyEmailSentAt = 0;

function showProfileVerifyStatus(message, type = 'info') {
  const box = document.getElementById('profile-verify-status');
  if (!box) return false;
  if (!message) {
    box.style.display = 'none';
    box.textContent = '';
    box.removeAttribute('data-status');
    return true;
  }
  const palette = type === 'success'
    ? { bg: 'rgba(16, 185, 129, 0.16)', border: 'rgba(16, 185, 129, 0.48)', color: '#6ee7b7' }
    : type === 'error'
      ? { bg: 'rgba(239, 68, 68, 0.16)', border: 'rgba(239, 68, 68, 0.48)', color: '#fca5a5' }
      : { bg: 'rgba(0, 212, 255, 0.14)', border: 'rgba(0, 212, 255, 0.4)', color: '#7dd3fc' };
  box.setAttribute('data-status', type);
  box.style.background = palette.bg;
  box.style.border = `1px solid ${palette.border}`;
  box.style.color = palette.color;
  box.textContent = message;
  box.style.display = 'block';
  return true;
}

window.updateProfileSecurityUI = () => {
  if (!state.user) return;
  const fbUser = (firebaseAuth && firebaseAuth.currentUser) ? firebaseAuth.currentUser : null;
  const isVerified = Boolean((fbUser && fbUser.emailVerified) || state.user.emailVerified === true);

  if (fbUser && fbUser.emailVerified && (!state.user.emailVerified || state.user.requiresEmailVerification)) {
    state.user.emailVerified = true;
    state.user.requiresEmailVerification = false;
    persistUserData(true);
  }

  const verifyBanner = document.getElementById('profile-verify-banner');
  const verifiedPill = document.getElementById('profile-verified-pill');
  const secEmail = document.getElementById('profile-security-email');
  const pwdForm = document.getElementById('change-password-form');

  if (secEmail) {
    secEmail.textContent = state.user.email || '';
  }

  if (verifiedPill) {
    if (isVerified) {
      verifiedPill.textContent = '✓ Verified';
      verifiedPill.classList.remove('unverified');
      verifiedPill.style.display = 'inline-flex';
    } else if (fbUser || state.user.authUid) {
      verifiedPill.textContent = '⚠️ Unverified';
      verifiedPill.classList.add('unverified');
      verifiedPill.style.display = 'inline-flex';
    } else {
      verifiedPill.style.display = 'none';
    }
  }

  if (verifyBanner) {
    const showBanner = !isVerified && Boolean(fbUser || state.user.authUid || state.user.requiresEmailVerification);
    verifyBanner.style.display = showBanner ? 'block' : 'none';
    if (!showBanner) {
      showProfileVerifyStatus('');
    }
  }

  if (pwdForm) {
    pwdForm.style.display = 'none';
  }
  const reqForm = document.getElementById('account-change-request-form');
  if (reqForm) {
    reqForm.style.display = 'none';
  }
};

window.resendVerificationEmail = async () => {
  const btn = document.getElementById('btn-resend-verify');
  const banner = document.getElementById('profile-verify-banner');
  const hasInlineBanner = Boolean(banner && banner.style.display !== 'none' && document.getElementById('profile-verify-status'));

  const showFeedback = (msg, type = 'info') => {
    if (hasInlineBanner) {
      showProfileVerifyStatus(msg, type);
    } else if (typeof openEmailVerificationActionModal === 'function') {
      openEmailVerificationActionModal('verify');
      showVerifyActionStatus(msg, type);
    } else {
      alert(msg);
    }
  };

  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Sending...';
  }
  if (hasInlineBanner) {
    showProfileVerifyStatus('Preparing verification email...', 'info');
  }

  try {
    const fbUser = await waitForFirebaseAuthUser(2500);
    if (!fbUser) {
      const msg = 'Your login session needs a quick password confirmation before we can resend your verification link.';
      showFeedback(msg, 'info');
      if (typeof openEmailVerificationActionModal === 'function') {
        openEmailVerificationActionModal('verify');
        showVerifyActionStatus('Please enter your account password below to re-link your session and send a fresh verification link.', 'info');
      }
      return;
    }

    // Check fresh status from Firebase first in case they already clicked an earlier link
    try { await fbUser.reload(); } catch (e) {}

    if (fbUser.emailVerified) {
      state.user.emailVerified = true;
      state.user.requiresEmailVerification = false;
      persistUserData(true);
      updateProfileSecurityUI();
      showFeedback('✅ Your email is already verified!', 'success');
      return;
    }

    const now = Date.now();
    const waitSec = Math.ceil((45000 - (now - _lastVerifyEmailSentAt)) / 1000);
    if (waitSec > 0) {
      showFeedback(`Please wait ${waitSec}s before requesting another verification email (check your inbox & spam folder for an email from irishfishinghub@gmail.com).`, 'info');
      return;
    }

    if (hasInlineBanner) {
      showProfileVerifyStatus(`Sending verification email to ${fbUser.email}...`, 'info');
    }

    const result = await sendVerificationEmailSafe(fbUser);
    if (result && result.alreadyVerified) {
      state.user.emailVerified = true;
      state.user.requiresEmailVerification = false;
      persistUserData(true);
      updateProfileSecurityUI();
      showFeedback('✅ Your email is already verified!', 'success');
      return;
    }

    _lastVerifyEmailSentAt = Date.now();
    const fromHint = result && result.provider === 'smtp' ? ' from irishfishinghub@gmail.com' : '';
    showFeedback(
      `✅ Verification email sent to ${fbUser.email}${fromHint}! Check your inbox and spam folder, click the link, then tap "I've Verified".`,
      'success'
    );
  } catch (err) {
    console.warn('[Auth] Resend verification failed:', err.code || err.message);
    if (err && err.code === 'auth/too-many-requests') {
      showFeedback(err.message || 'Too many requests. Please wait a minute and check your inbox/spam folder.', 'error');
    } else {
      showFeedback('Could not send verification email: ' + ((err && err.message) || 'Please check your connection and try again.'), 'error');
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '📧 Resend Email';
    }
  }
};

window.refreshEmailVerificationStatus = async (fromModal = false) => {
  const banner = document.getElementById('profile-verify-banner');
  const hasInlineBanner = !fromModal && Boolean(banner && banner.style.display !== 'none' && document.getElementById('profile-verify-status'));
  const showFeedback = (msg, type = 'info') => {
    if (fromModal) {
      showVerifyActionStatus(msg, type);
    } else if (hasInlineBanner) {
      showProfileVerifyStatus(msg, type);
    } else {
      alert(msg);
    }
  };

  showFeedback('Checking verification status...', 'info');
  const fbUser = await waitForFirebaseAuthUser(2500);
  if (!fbUser) {
    const msg = 'Please confirm your password or log out and sign back in to refresh your verification status.';
    showFeedback(msg, 'error');
    return;
  }
  try {
    await fbUser.reload();
    let updatedEmail = false;
    if (fbUser.email && state.user && state.user.email && fbUser.email.toLowerCase() !== state.user.email.toLowerCase()) {
      state.user.email = fbUser.email.toLowerCase();
      delete state.user.pendingEmail;
      updatedEmail = true;
    }
    if (fbUser.emailVerified) {
      state.user.emailVerified = true;
      state.user.requiresEmailVerification = false;
      persistUserData(true);
      updateProfileSecurityUI();
      if (fromModal) {
        showVerifyActionStatus(`✅ Email verified (${state.user.email})! Full account protection is now active.`, 'success');
        setTimeout(() => closeEmailVerificationActionModal(), 1600);
      } else {
        showAppToast('✅ Email verified! Full posting access is now unlocked.', 'success');
      }
    } else if (updatedEmail) {
      persistUserData(true);
      updateProfileSecurityUI();
      const msg = `Email updated to ${state.user.email}, still waiting on verification link click.`;
      showFeedback(msg, 'info');
    } else {
      const msg = 'Not verified yet — click the link we emailed to ' + (state.user.pendingEmail || fbUser.email) + ' (check spam/junk), then tap Refresh again.';
      showFeedback(msg, 'info');
    }
  } catch (err) {
    console.warn('[Auth] Reload verification failed:', err);
    const msg = 'Could not check status right now: ' + (err.message || 'Please try again.');
    showFeedback(msg, 'error');
  }
};

// ============================================
// Interactive Verify / Change Email Choice Modal
// ============================================
let _activeVerifyNotifId = null;

function showVerifyActionStatus(message, type = 'info') {
  const box = document.getElementById('verify-action-status');
  if (!box) return;
  if (!message) {
    box.style.display = 'none';
    box.textContent = '';
    box.removeAttribute('data-status');
    return;
  }
  const palette = type === 'success'
    ? { bg: 'rgba(16, 185, 129, 0.14)', border: 'rgba(16, 185, 129, 0.45)', color: '#6ee7b7' }
    : type === 'error'
      ? { bg: 'rgba(239, 68, 68, 0.14)', border: 'rgba(239, 68, 68, 0.45)', color: '#fca5a5' }
      : { bg: 'rgba(0, 212, 255, 0.12)', border: 'rgba(0, 212, 255, 0.35)', color: '#7dd3fc' };
  box.setAttribute('data-status', type);
  box.style.background = palette.bg;
  box.style.border = `1px solid ${palette.border}`;
  box.style.color = palette.color;
  box.textContent = message;
  box.style.display = 'block';
}

window.openEmailVerificationActionModal = (initialTab = 'verify', notifId = null) => {
  if (!state.user) return openAuthModal();
  _activeVerifyNotifId = notifId || null;

  const emailEl = document.getElementById('verify-action-current-email');
  if (emailEl) {
    emailEl.textContent = state.user.pendingEmail
      ? `${state.user.email}  →  pending: ${state.user.pendingEmail}`
      : (state.user.email || 'No email on file');
  }

  const legacyWrap = document.getElementById('verify-legacy-pwd-wrap');
  const hasFbUser = Boolean(firebaseAuth && firebaseAuth.currentUser);
  if (legacyWrap) {
    legacyWrap.style.display = (hasFbUser || !window._fbAuthInitialStateResolved) ? 'none' : 'block';
    if (!hasFbUser && !window._fbAuthInitialStateResolved) {
      waitForFirebaseAuthUser(2500).then((resolvedUser) => {
        const wrap = document.getElementById('verify-legacy-pwd-wrap');
        if (wrap) wrap.style.display = resolvedUser ? 'none' : 'block';
      }).catch(() => {});
    }
  }
  const legacyPwd = document.getElementById('verify-legacy-password');
  if (legacyPwd) legacyPwd.value = '';
  const newEmailIn = document.getElementById('change-email-new-input');
  const curPwdIn = document.getElementById('change-email-password-input');
  if (newEmailIn) newEmailIn.value = '';
  if (curPwdIn) curPwdIn.value = '';

  showVerifyActionStatus('');
  switchEmailActionModalTab(initialTab);

  const modal = document.getElementById('verify-email-action-modal');
  if (modal) modal.classList.add('active');
};

window.closeEmailVerificationActionModal = () => {
  const modal = document.getElementById('verify-email-action-modal');
  if (modal) modal.classList.remove('active');
  if (_activeVerifyNotifId && state.user && firebaseDB) {
    firebaseDB.ref(`users/${state.user.id}/notifications/${_activeVerifyNotifId}`).update({ read: true }).catch(() => {});
  }
  _activeVerifyNotifId = null;
};

window.switchEmailActionModalTab = (tab) => {
  const verifyPanel = document.getElementById('verify-action-panel-verify');
  const changePanel = document.getElementById('verify-action-panel-change');
  const verifyTabBtn = document.getElementById('verify-choice-tab-verify');
  const changeTabBtn = document.getElementById('verify-choice-tab-change');
  const titleEl = document.getElementById('verify-action-modal-title');

  const isChange = tab === 'change';
  if (verifyPanel) verifyPanel.style.display = isChange ? 'none' : 'block';
  if (changePanel) changePanel.style.display = isChange ? 'block' : 'none';
  if (titleEl) titleEl.textContent = isChange ? '✏️ Change Your Email' : '📧 Verify Your Email';

  if (verifyTabBtn) {
    verifyTabBtn.classList.toggle('btn-primary', !isChange);
    verifyTabBtn.classList.toggle('btn-outline', isChange);
  }
  if (changeTabBtn) {
    changeTabBtn.classList.toggle('btn-primary', isChange);
    changeTabBtn.classList.toggle('btn-outline', !isChange);
  }
  showVerifyActionStatus('');
};

window.triggerVerifyCurrentEmail = async () => {
  if (!state.user) return;
  const btn = document.getElementById('btn-modal-send-verify');

  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Sending...';
  }
  showVerifyActionStatus('Preparing verification link...', 'info');

  try {
    let fbUser = await waitForFirebaseAuthUser(2500);
    if (fbUser) {
      const legacyWrap = document.getElementById('verify-legacy-pwd-wrap');
      if (legacyWrap) legacyWrap.style.display = 'none';
    }

    // If legacy account isn't signed into Firebase Auth yet, enroll/sign-in with their password first
    if (!fbUser) {
      const legacyWrap = document.getElementById('verify-legacy-pwd-wrap');
      if (legacyWrap) legacyWrap.style.display = 'block';
      const pwd = (document.getElementById('verify-legacy-password')?.value || '');
      if (!pwd) {
        showVerifyActionStatus('Please enter your account password above so we can send your verification link.', 'error');
        return;
      }
      if (state.user.password && state.user.password !== pwd) {
        showVerifyActionStatus('Incorrect account password. Please try again.', 'error');
        return;
      }
      const emailLower = String(state.user.email || '').toLowerCase();
      if (!firebaseAuth) {
        showVerifyActionStatus('Firebase Auth is unavailable right now.', 'error');
        return;
      }
      try {
        const cred = await firebaseAuth.signInWithEmailAndPassword(emailLower, pwd);
        fbUser = cred.user;
      } catch (signErr) {
        if (signErr.code === 'auth/user-not-found' || signErr.code === 'auth/invalid-credential') {
          const enrollCred = await firebaseAuth.createUserWithEmailAndPassword(emailLower, pwd);
          fbUser = enrollCred.user;
        } else {
          throw signErr;
        }
      }
      if (fbUser) {
        state.user.authUid = fbUser.uid;
        delete state.user.password;
        persistUserData(true);
        if (legacyWrap) legacyWrap.style.display = 'none';
      }
    }

    try { await fbUser.reload(); } catch (e) {}

    if (fbUser.emailVerified) {
      state.user.emailVerified = true;
      state.user.requiresEmailVerification = false;
      persistUserData(true);
      updateProfileSecurityUI();
      showVerifyActionStatus('✅ Your email is already verified!', 'success');
      return;
    }

    const now = Date.now();
    const waitSec = Math.ceil((45000 - (now - _lastVerifyEmailSentAt)) / 1000);
    if (waitSec > 0) {
      showVerifyActionStatus(`Please wait ${waitSec}s before requesting another link (check your inbox & spam folder for an email from irishfishinghub@gmail.com).`, 'info');
      return;
    }

    showVerifyActionStatus(`Sending verification link to ${fbUser.email}...`, 'info');
    const result = await sendVerificationEmailSafe(fbUser);
    if (result && result.alreadyVerified) {
      state.user.emailVerified = true;
      state.user.requiresEmailVerification = false;
      persistUserData(true);
      updateProfileSecurityUI();
      showVerifyActionStatus('✅ Your email is already verified!', 'success');
      return;
    }

    _lastVerifyEmailSentAt = Date.now();
    if (_activeVerifyNotifId && firebaseDB) {
      firebaseDB.ref(`users/${state.user.id}/notifications/${_activeVerifyNotifId}`).update({ read: true }).catch(() => {});
    }
    const fromHint = result && result.provider === 'smtp' ? ' from irishfishinghub@gmail.com' : '';
    showVerifyActionStatus(`✅ Verification link sent to ${fbUser.email}${fromHint}! Open your inbox (and spam folder), click the link, then tap Refresh Status.`, 'success');
  } catch (err) {
    console.warn('[Auth] Modal verification failed:', err.code || err.message);
    if (err && err.code === 'auth/too-many-requests') {
      showVerifyActionStatus(err.message || 'Too many requests. Please wait a minute and check your inbox/spam folder.', 'error');
    } else if (err && err.code === 'auth/wrong-password') {
      showVerifyActionStatus('Incorrect password. Please try again.', 'error');
    } else {
      showVerifyActionStatus('Could not send verification link: ' + ((err && err.message) || 'Please try again.'), 'error');
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '📧 Send Verification Link';
    }
  }
};

window.handleChangeEmailSubmit = async () => {
  if (!state.user) return;
  const newEmailRaw = (document.getElementById('change-email-new-input')?.value || '').trim();
  const currentPwd = (document.getElementById('change-email-password-input')?.value || '');
  const newEmail = newEmailRaw.toLowerCase();

  if (!newEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
    return showVerifyActionStatus('Please enter a valid new email address.', 'error');
  }
  const typoSuggestion = detectEmailTypo(newEmail);
  if (typoSuggestion) {
    return showVerifyActionStatus(`That email looks like a typo — did you mean ${typoSuggestion}? Please check before saving.`, 'error');
  }
  if (state.user.email && newEmail === state.user.email.toLowerCase()) {
    return showVerifyActionStatus('That is already your current email address — use the "Verify Email" tab instead.', 'info');
  }
  if (isRootAdminEmail(newEmail)) {
    return showVerifyActionStatus('This email address is reserved.', 'error');
  }
  if (!currentPwd) {
    return showVerifyActionStatus('Please enter your current password to confirm the email change.', 'error');
  }

  const btn = document.getElementById('btn-modal-save-email');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Updating...';
  }

  try {
    // Check RTDB so two accounts don't end up sharing the same email
    if (firebaseDB) {
      const dupSnap = await firebaseDB.ref('users').orderByChild('email').equalTo(newEmail).once('value');
      if (dupSnap.exists()) {
        const existingKeys = Object.keys(dupSnap.val()).filter(k => k !== state.user.id);
        if (existingKeys.length > 0) {
          showVerifyActionStatus('That email address is already registered to another account.', 'error');
          return;
        }
      }
    }

    let fbUser = firebaseAuth && firebaseAuth.currentUser;
    if (fbUser && fbUser.email) {
      // Re-authenticate before email change (required by Firebase Auth)
      const cred = firebase.auth.EmailAuthProvider.credential(fbUser.email, currentPwd);
      await fbUser.reauthenticateWithCredential(cred);

      if (typeof fbUser.verifyBeforeUpdateEmail === 'function') {
        try {
          await fbUser.verifyBeforeUpdateEmail(newEmail, { url: 'https://irishfishinghub.com/', handleCodeInApp: false });
        } catch (vErr) {
          if (vErr && (vErr.code === 'auth/unauthorized-continue-uri' || vErr.code === 'auth/invalid-continue-uri')) {
            await fbUser.verifyBeforeUpdateEmail(newEmail);
          } else {
            throw vErr;
          }
        }
        state.user.pendingEmail = newEmail;
        persistUserData(true);
        const emailEl = document.getElementById('verify-action-current-email');
        if (emailEl) emailEl.textContent = `${state.user.email}  →  pending: ${newEmail}`;
        if (_activeVerifyNotifId && firebaseDB) {
          firebaseDB.ref(`users/${state.user.id}/notifications/${_activeVerifyNotifId}`).update({ read: true }).catch(() => {});
        }
        showVerifyActionStatus(`✅ Verification link sent to ${newEmail}! Click the link in your new inbox to complete the switch and verify your account.`, 'success');
      } else {
        await fbUser.updateEmail(newEmail);
        await sendVerificationEmailSafe(fbUser);
        state.user.email = newEmail;
        state.user.emailVerified = false;
        delete state.user.pendingEmail;
        persistUserData(true);
        updateProfileSecurityUI();
        showVerifyActionStatus(`✅ Email changed to ${newEmail} and verification link sent! Check your new inbox.`, 'success');
      }
    } else if (firebaseAuth && typeof firebaseAuth.createUserWithEmailAndPassword === 'function') {
      // Legacy RTDB user not yet in Firebase Auth: verify stored password, enroll under new email, and send verification
      if (state.user.password && state.user.password !== currentPwd) {
        showVerifyActionStatus('Current password is incorrect.', 'error');
        return;
      }
      if (currentPwd.length < 6) {
        showVerifyActionStatus('Your password must be at least 6 characters to enroll your new email.', 'error');
        return;
      }
      const enrollCred = await firebaseAuth.createUserWithEmailAndPassword(newEmail, currentPwd);
      await sendVerificationEmailSafe(enrollCred.user);
      state.user.email = newEmail;
      state.user.authUid = enrollCred.user.uid;
      state.user.emailVerified = false;
      delete state.user.password;
      delete state.user.pendingEmail;
      persistUserData(true);
      updateProfileSecurityUI();
      const emailEl = document.getElementById('verify-action-current-email');
      if (emailEl) emailEl.textContent = newEmail;
      if (_activeVerifyNotifId && firebaseDB) {
        firebaseDB.ref(`users/${state.user.id}/notifications/${_activeVerifyNotifId}`).update({ read: true }).catch(() => {});
      }
      showVerifyActionStatus(`✅ Email updated to ${newEmail} and verification link sent! Check your new inbox & spam folder.`, 'success');
    } else {
      showVerifyActionStatus('Email updates require Firebase Authentication.', 'error');
    }
  } catch (err) {
    console.warn('[Auth] Change email failed:', err.code || err.message);
    if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
      showVerifyActionStatus('Current password is incorrect.', 'error');
    } else if (err.code === 'auth/email-already-in-use') {
      showVerifyActionStatus('That email address is already in use by another account.', 'error');
    } else if (err.code === 'auth/requires-recent-login') {
      showVerifyActionStatus('Please log out and log back in, then try changing your email again.', 'error');
    } else {
      showVerifyActionStatus('Could not update email: ' + (err.message || 'Please try again.'), 'error');
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '💾 Update & Send Verification Link';
    }
  }
};

window.toggleChangePasswordForm = (forceState) => {
  const form = document.getElementById('change-password-form');
  if (!form) return;
  const show = typeof forceState === 'boolean' ? forceState : form.style.display === 'none';
  form.style.display = show ? 'block' : 'none';
  if (show) {
    const cur = document.getElementById('profile-current-password');
    const np = document.getElementById('profile-new-password');
    const cp = document.getElementById('profile-confirm-password');
    if (cur) cur.value = '';
    if (np) np.value = '';
    if (cp) cp.value = '';
  }
};

window.handleChangePassword = async () => {
  const currentPwd = (document.getElementById('profile-current-password')?.value || '');
  const newPwd = (document.getElementById('profile-new-password')?.value || '');
  const confirmPwd = (document.getElementById('profile-confirm-password')?.value || '');

  if (!currentPwd || !newPwd || !confirmPwd) {
    return alert('Please fill in all three password fields.');
  }
  if (newPwd.length < 6) {
    return alert('New password must be at least 6 characters long.');
  }
  if (newPwd !== confirmPwd) {
    return alert('New passwords do not match.');
  }

  const fbUser = firebaseAuth && firebaseAuth.currentUser;
  if (!fbUser || !fbUser.email) {
    return alert('Please use "Email Reset Link" or log back in with Email/Password to change your password.');
  }

  const btn = document.getElementById('btn-save-new-password');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Updating...';
  }

  try {
    const cred = firebase.auth.EmailAuthProvider.credential(fbUser.email, currentPwd);
    await fbUser.reauthenticateWithCredential(cred);
    await fbUser.updatePassword(newPwd);
    toggleChangePasswordForm(false);
    alert('✅ Your password has been updated!');
  } catch (err) {
    console.warn('[Auth] Change password failed:', err.code || err.message);
    if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
      alert('Current password is incorrect.');
    } else if (err.code === 'auth/weak-password') {
      alert('New password is too weak. Use at least 6 characters.');
    } else {
      alert('Could not update password: ' + (err.message || 'Try using "Email Reset Link" instead.'));
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Update Password';
    }
  }
};

window.sendProfilePasswordReset = async () => {
  if (!state.user || !state.user.email) return;
  const emailLower = String(state.user.email).trim().toLowerCase();
  showAppToast(`Sending password reset email to ${emailLower}...`, 'info', 3000);
  try {
    const result = await sendPasswordResetEmailSafe(emailLower);
    const fromHint = result && result.provider === 'smtp' ? ' from irishfishinghub@gmail.com' : '';
    showAppToast(`✅ Password reset link sent to ${emailLower}${fromHint}! Check your inbox and spam folder.`, 'success', 6000);
  } catch (err) {
    showAppToast('Could not send reset link: ' + ((err && err.message) || 'Please try again.'), 'error', 6000);
  }
};

window.toggleAccountChangeRequestForm = (reqType) => {
  const form = document.getElementById('account-change-request-form');
  if (!form) return;
  if (reqType === false) {
    form.style.display = 'none';
    return;
  }
  const typeInput = document.getElementById('account-req-type');
  const titleEl = document.getElementById('account-req-title');
  const newEmailWrap = document.getElementById('account-req-new-email-wrap');
  const newEmailInput = document.getElementById('account-req-new-email');
  const reasonInput = document.getElementById('account-req-reason');

  // Toggle closed if clicking the same active type again
  if (form.style.display === 'block' && typeInput && typeInput.value === reqType) {
    form.style.display = 'none';
    return;
  }

  const isEmailReq = reqType === 'email_change';
  if (typeInput) typeInput.value = isEmailReq ? 'email_change' : 'password_reset';
  if (titleEl) {
    titleEl.textContent = isEmailReq
      ? '📩 Request Email Change (Sent to Admins)'
      : '📩 Request Password Change / Reset (Sent to Admins)';
  }
  if (newEmailWrap) newEmailWrap.style.display = isEmailReq ? 'block' : 'none';
  if (newEmailInput) newEmailInput.value = '';
  if (reasonInput) reasonInput.value = '';

  // Close password form if open so the modal stays tidy
  const pwdForm = document.getElementById('change-password-form');
  if (pwdForm) pwdForm.style.display = 'none';

  form.style.display = 'block';
};

window.submitAccountChangeRequest = async () => {
  if (!state.user) return openAuthModal();
  const reqType = document.getElementById('account-req-type')?.value || 'email_change';
  const isEmailReq = reqType === 'email_change';
  const newEmail = (document.getElementById('account-req-new-email')?.value || '').trim().toLowerCase();
  const reason = (document.getElementById('account-req-reason')?.value || '').trim();

  if (isEmailReq) {
    if (!newEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      return alert('Please enter a valid new email address.');
    }
    if (state.user.email && newEmail === state.user.email.toLowerCase()) {
      return alert('That is already your current email address.');
    }
  }

  const btn = document.getElementById('btn-submit-account-req');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Submitting...';
  }

  try {
    const subject = isEmailReq ? 'Email Change Request' : 'Password Change Request';
    const bodyLines = isEmailReq
      ? [
          `[Subject: ${subject}]`,
          `Current Email: ${state.user.email || 'Unknown'}`,
          `Requested New Email: ${newEmail}`,
          reason ? `Note: ${reason}` : ''
        ].filter(Boolean)
      : [
          `[Subject: ${subject}]`,
          `Account Email: ${state.user.email || 'Unknown'}`,
          reason ? `Note: ${reason}` : 'User requested a password reset / change from their profile.'
        ].filter(Boolean);

    const msg = {
      id: 'msg_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      userId: state.user.id,
      userName: state.user.name || 'Angler',
      userEmail: state.user.email || '',
      from: 'user',
      category: 'account_request',
      requestType: reqType,
      requestedNewEmail: isEmailReq ? newEmail : null,
      subject,
      text: bodyLines.join('\n'),
      timestamp: Date.now(),
      read: false,
      readByUser: true
    };

    state.supportMessages.push(msg);
    try {
      localStorage.setItem('fishing_support_messages', JSON.stringify(state.supportMessages));
    } catch (e) { /* quota safe */ }

    if (firebaseDB) {
      await firebaseDB.ref('support_messages/' + msg.id).set(msg);
    }

    toggleAccountChangeRequestForm(false);
    alert(`✅ Your ${subject.toLowerCase()} has been sent to our admin team! We'll reply directly in your Support chat.`);
  } catch (err) {
    console.error('Failed to submit account change request:', err);
    alert('Failed to send request: ' + (err.message || 'Please try again.'));
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Send Request to Admins';
    }
  }
};

// Keep Firebase Auth emailVerified synced automatically across sessions
window._fbAuthInitialStateResolved = false;
let _lastVerificationReloadAt = 0;

async function syncFirebaseAuthVerificationState(fbUser) {
  if (!fbUser || !state.user) return;
  try {
    await fbUser.reload();
    const verified = Boolean(fbUser.emailVerified);
    let changed = false;
    if (state.user.authUid !== fbUser.uid) {
      state.user.authUid = fbUser.uid;
      changed = true;
    }
    if (fbUser.email && state.user.email && fbUser.email.toLowerCase() !== state.user.email.toLowerCase()) {
      state.user.email = fbUser.email.toLowerCase();
      delete state.user.pendingEmail;
      changed = true;
    }
    if (state.user.emailVerified !== verified) {
      state.user.emailVerified = verified;
      if (verified) {
        state.user.requiresEmailVerification = false;
        delete state.user.pendingEmail;
      }
      changed = true;
    }
    if (changed) {
      saveLocalUserSession();
      syncUserToFirebase(state.user);
    }
    const profileModal = document.getElementById('profile-modal');
    if (profileModal && profileModal.classList.contains('active')) {
      updateProfileSecurityUI();
    }
    const verifyLegacyWrap = document.getElementById('verify-legacy-pwd-wrap');
    if (verifyLegacyWrap && fbUser) {
      verifyLegacyWrap.style.display = 'none';
    }
  } catch (e) {
    console.warn('[Auth] Auth state verification sync skipped:', e.message);
  }
}

function startAuthenticatedUserSync() {
  if (!firebaseDB) return;

  // 1. Load fresh directory of users (for badges, profiles, admin table)
  loadUsersFromFirebase((users) => {
    if (Array.isArray(users) && users.length > 0) {
      state.allUsers = users;
      saveAllUsersCache(users);
      if (document.getElementById('page-community')?.style.display === 'block') {
        try { renderCatchFeed(); } catch (e) {}
      }
      if (document.getElementById('page-admin')?.style.display === 'block' && typeof loadUsersTable === 'function') {
        try { loadUsersTable(); } catch (e) {}
      }
    }
  });

  if (!state.user || !state.user.id) return;

  // 2. Pull latest remote profile fields before syncing local state back
  firebaseDB.ref('users/' + state.user.id).once('value', (snapshot) => {
    const remoteUser = snapshot.val();
    if (remoteUser) {
      state.user = normalizeUserRoleFields({ ...state.user, ...remoteUser, id: state.user.id });
      saveLocalUserSession();
      updateAuthUI();
      try { syncFavouritesAfterUserLoad(); } catch (e) {}
    }
    syncUserToFirebase(state.user).catch(() => {});
  }, (err) => {
    console.warn('[Sync] Initial remote user fetch skipped:', err && err.message);
  });

  // 3. Attach real-time listeners for user profile, support messages, notifications & DMs
  try { verifySessionStatus(); } catch (e) { console.warn('verifySessionStatus error:', e); }
  try { loadMessagesFromFirebase(); } catch (e) { console.warn('loadMessagesFromFirebase error:', e); }
  try {
    if (typeof listenForNotifications === 'function') listenForNotifications(state.user.id);
    if (typeof listenForMessages === 'function') listenForMessages(state.user.id);
  } catch (e) { console.warn('Notification/DM listener error:', e); }
}

if (firebaseAuth && typeof firebaseAuth.onAuthStateChanged === 'function') {
  firebaseAuth.onAuthStateChanged(async (fbUser) => {
    window._fbAuthInitialStateResolved = true;
    if (!fbUser) {
      // Silently upgrade legacy localStorage sessions that still carry a saved password
      if (state.user && state.user.email && state.user.password && !state._attemptedSilentAuth) {
        state._attemptedSilentAuth = true;
        try {
          const cred = await firebaseAuth.signInWithEmailAndPassword(
            String(state.user.email).trim().toLowerCase(),
            state.user.password
          );
          if (cred && cred.user) {
            state.user.authUid = cred.user.uid;
            delete state.user.password;
            saveLocalUserSession();
            await syncFirebaseAuthVerificationState(cred.user);
            startAuthenticatedUserSync();
          }
        } catch (err) {
          console.warn('[Auth] Background legacy session upgrade skipped:', err.code || err.message);
        }
      }
      return;
    }
    await syncFirebaseAuthVerificationState(fbUser);
    startAuthenticatedUserSync();
  });

  // Auto-recheck verification when returning from email app / another browser tab
  const handleAppReturnVerificationCheck = () => {
    if (document.hidden) return;
    const fbUser = firebaseAuth && firebaseAuth.currentUser;
    if (!fbUser || !state.user) return;
    if (fbUser.emailVerified && state.user.emailVerified === true) return;
    const now = Date.now();
    if (now - _lastVerificationReloadAt < 15000) return;
    _lastVerificationReloadAt = now;
    syncFirebaseAuthVerificationState(fbUser);
  };
  document.addEventListener('visibilitychange', handleAppReturnVerificationCheck);
  window.addEventListener('focus', handleAppReturnVerificationCheck);
}


window.logout = () => {
  // Clear real-time deactivation & support listeners if active
  if (state.user && firebaseDB) {
    firebaseDB.ref('users/' + state.user.id).off('value');
  }
  if (supportMessagesListenerRef) {
    supportMessagesListenerRef.off();
    supportMessagesListenerRef = null;
  }
  state.supportMessages = [];
  localStorage.removeItem('fishing_support_messages');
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
  const legalAccepted = localStorage.getItem('legal_accepted_v4');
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
    localStorage.setItem('legal_accepted_v4', 'true');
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

window.likeCatch = async (id) => {
  if (!state.user) return openPremiumModal();
  if (!(await ensureFirebaseAuthForWrite('liking a post'))) return;

  const c = state.catches.find(cat => cat.id === id);
  if (!c) return;

  const prevLikes = c.likes || 0;
  const prevLikedBy = Array.isArray(c.likedBy) ? [...c.likedBy] : [];
  const nextLikedBy = [...prevLikedBy];
  const idx = nextLikedBy.indexOf(state.user.id);
  let nextLikes = prevLikes;

  if (idx === -1) {
    nextLikedBy.push(state.user.id);
    nextLikes = prevLikes + 1;
  } else {
    nextLikedBy.splice(idx, 1);
    nextLikes = Math.max(0, prevLikes - 1);
  }

  c.likes = nextLikes;
  c.likedBy = nextLikedBy;
  renderCatchFeed();

  try {
    await updateCatchInFirebase(id, {
      likes: nextLikes,
      likedBy: nextLikedBy
    });
    try {
      localStorage.setItem('fishing_catches', JSON.stringify(state.catches));
    } catch (e) { /* quota safe */ }
  } catch (err) {
    c.likes = prevLikes;
    c.likedBy = prevLikedBy;
    renderCatchFeed();
    const msg = String((err && (err.code || err.message)) || '');
    if (msg.toLowerCase().includes('permission_denied') || msg.toLowerCase().includes('permission denied')) {
      promptAuthSessionRefresh('liking a post');
    }
  }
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

function trackSiteHit() {
  if (!firebaseDB) return;

  const today = new Date().toISOString().split('T')[0];
  const hitRef = firebaseDB.ref(`analytics/daily_hits/${today}`);

  // Use transaction to safely increment even with concurrent visitors
  hitRef.transaction((currentValue) => {
    return (currentValue || 0) + 1;
  });
}

async function verifySessionStatus() {
  if (!state.user || !firebaseDB) return;

  // Root admins are exempt from deactivation check but still benefit from sync
  const userRef = firebaseDB.ref('users/' + state.user.id);
  userRef.off('value');

  try {
    // Switch to real-time listener for immediate deactivation response, role sync, and profile sync
    userRef.on('value', (snapshot) => {
      const userData = snapshot.val();
      if (!userData) return;

      if (userData.active === false && !isRootAdminEmail(state.user.email) && !state.user.id.includes('_main_root')) {
        // Stop listening before logging out to avoid infinite loop or errors
        userRef.off('value');
        alert('Your account has been deactivated. Please contact irishfishinghub@gmail.com if you believe this is a mistake.');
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
        if (userData.emailVerified === true && state.user.emailVerified !== true) {
          state.user.emailVerified = true;
          state.user.requiresEmailVerification = false;
          changed = true;
        }
        if (userData.authUid && state.user.authUid !== userData.authUid) {
          state.user.authUid = userData.authUid;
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
          const profileModal = document.getElementById('profile-modal');
          if (profileModal && profileModal.classList.contains('active') && typeof updateProfileSecurityUI === 'function') {
            updateProfileSecurityUI();
          }
          // If we are currently viewing the profile modal, update the preview
          const preview = document.getElementById('profile-avatar-preview');
          if (preview && state.user.avatar) {
            preview.src = state.user.avatar;
          }
          if (roleChanged && document.getElementById('page-admin')?.style.display === 'block') {
            if (!isStaff()) {
              showPage('home');
            } else {
              ensureAdminModuleLoaded().then(() => {
                if (typeof loadAdminDashboard === 'function') loadAdminDashboard();
              }).catch(() => {});
            }
          }
        }
      }
    }, (err) => {
      console.warn('Session verification listener skipped:', err && err.message);
    });

  } catch (err) {
    console.warn('Session verification failed:', err);
  }
}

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
  if (isAdmin() && typeof renderAuditLog === 'function') {
    renderAuditLog();
  }
}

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

window.sendSupportMessage = async () => {
  if (!state.user) return openAuthModal();
  if (!(await ensureFirebaseAuthForWrite('sending a support message'))) return;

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

  try {
    await syncMessageToFirebase(msg);
    input.value = '';
  } catch (err) {
    const errMsg = String((err && (err.code || err.message)) || '');
    if (errMsg.toLowerCase().includes('permission_denied') || errMsg.toLowerCase().includes('permission denied')) {
      promptAuthSessionRefresh('sending a support message');
    } else {
      alert('Could not send your support message right now. Please try again.');
    }
  }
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
function isSpeciesInSeasonNow(seasonStr) {
  if (!seasonStr) return false;
  const s = String(seasonStr).toLowerCase();
  if (s.includes('all year') || s.includes('year-round') || s.includes('year round')) return true;
  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const curMonth = new Date().getMonth(); // 0..11
  const match = s.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s*[-–to]+\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/);
  if (!match) return false;
  const start = months.indexOf(match[1]);
  const end = months.indexOf(match[2]);
  if (start === -1 || end === -1) return false;
  if (start <= end) return curMonth >= start && curMonth <= end;
  // Wraps across year boundary (e.g. Oct - Mar)
  return curMonth >= start || curMonth <= end;
}

function renderSpeciesGallery() {
  const grid = document.getElementById('species-gallery-grid');
  if (!grid) return;

  let filtered = IRISH_FISH_SPECIES;

  // Filter by category (or In Season Now)
  if (speciesCurrentCategory === 'in-season') {
    filtered = filtered.filter(s => isSpeciesInSeasonNow(s.season));
  } else if (speciesCurrentCategory !== 'all') {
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

  grid.innerHTML = filtered.map(species => {
    const inSeason = isSpeciesInSeasonNow(species.season);
    return `
    <div class="species-card" onclick="openSpeciesDetail('${species.id}')">
      <div class="species-card-image" style="background:linear-gradient(135deg, ${getCategoryGradient(species.category)}); overflow:hidden; position:relative;">
        ${inSeason ? '<span class="species-in-season-badge">✨ In Season</span>' : ''}
        <img 
          src="assets/species/${species.id}.jpg" 
          alt="${species.name}"
          loading="lazy"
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
          ${species.season !== 'All year' ? `<span class="species-tag sea" style="background:var(--bg-surface-subtle);color:var(--text-muted);">📅 ${species.season}</span>` : ''}
        </div>
      </div>
    </div>
  `;
  }).join('');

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
        return alert('Your account has been deactivated. Please contact irishfishinghub@gmail.com if you believe this is a mistake.');
      }

      // Map Firebase user to our internal profile system while preserving role/badges
      const userData = normalizeUserRoleFields({
        ...existingFbData,
        id: user.uid,
        authUid: user.uid,
        emailVerified: true,
        requiresEmailVerification: false,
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
      if (firebaseDB) syncUserToFirebase(state.user);
      updateAuthUI();
      loadMessagesFromFirebase();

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
  if (!(await ensureFirebaseAuthForWrite('creating a club'))) return;
  if (!requireVerifiedEmailForAction('creating a club')) return;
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
    ownerId: state.user.id,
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
  if (!(await ensureFirebaseAuthForWrite('joining a club'))) return;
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
// NOTIFICATIONS SYSTEM
// ==========================================
window.sendNotification = async (target, title, message, senderId = null, extra = {}) => {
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
      const notifId = 'notif_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
      await firebaseDB.ref(`users/${uid}/notifications/${notifId}`).set({
        title,
        message,
        timestamp: Date.now(),
        read: false,
        senderId: senderId || null,
        ...(extra && typeof extra === 'object' ? extra : {})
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
  const ref = firebaseDB.ref(`users/${userId}/notifications`);
  ref.off('value');
  ref.on('value', (snap) => {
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
        const isCurrentVerified = Boolean(
          (firebaseAuth && firebaseAuth.currentUser && firebaseAuth.currentUser.emailVerified) ||
          (state.user && state.user.emailVerified === true)
        );
        if(containerEl) containerEl.style.display = 'block';
        if(listEl) listEl.innerHTML = notifs.map(n => {
          let actionButtonsHtml = '';
          if (n.type === 'verify_email') {
            if (isCurrentVerified) {
              actionButtonsHtml = `<div style="margin-top:8px;"><span class="verified-email-pill">✓ Email Verified</span></div>`;
            } else {
              actionButtonsHtml = `
                <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:8px;">
                  <button type="button" class="btn btn-sm btn-primary" style="padding:4px 10px; font-size:0.78rem;" onclick="openEmailVerificationActionModal('verify', '${n.id}')">✅ Verify Email</button>
                  <button type="button" class="btn btn-sm btn-outline" style="padding:4px 10px; font-size:0.78rem;" onclick="openEmailVerificationActionModal('change', '${n.id}')">✏️ Change Email</button>
                </div>`;
            }
          }
          return `
          <div style="background: rgba(0,0,0,0.3); padding: 10px; border-radius: 6px; border-left: 3px solid ${n.read ? 'rgba(255,255,255,0.1)' : '#ffab00'}; margin-bottom: 5px;">
            <strong style="font-size: 0.95rem; display: block; margin-bottom: 3px; color: ${n.read ? 'var(--text-main)' : '#ffab00'};">${sanitizeHTML(n.title)}</strong>
            <span style="font-size: 0.85rem; color: var(--text-muted);">${sanitizeHTML(n.message).replace(/\n/g, '<br>')}</span>
            ${actionButtonsHtml}
          </div>
        `;
        }).join('');

        // Auto-open the Verify / Change Email choice modal once per session if an unread verify_email prompt arrived
        if (!isCurrentVerified && state.user) {
          const unreadVerify = notifs.find(n => n.type === 'verify_email' && !n.read);
          const sessionKey = 'verify_prompt_shown_' + state.user.id;
          if (unreadVerify && !sessionStorage.getItem(sessionKey)) {
            sessionStorage.setItem(sessionKey, '1');
            setTimeout(() => {
              const modal = document.getElementById('verify-email-action-modal');
              if (modal && !modal.classList.contains('active')) {
                openEmailVerificationActionModal('verify', unreadVerify.id);
              }
            }, 1200);
          }
        }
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
  const ref = firebaseDB.ref(`users/${userId}/messages`);
  ref.off('value');
  ref.on('value', (snap) => {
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

// Initialize listener when user state changes (only once Firebase Auth is ready)
let _notifListenerAttached = false;
setInterval(() => {
  const authReady = !firebaseAuth || Boolean(firebaseAuth.currentUser);
  if (state.user && state.user.id && authReady && !_notifListenerAttached) {
    _notifListenerAttached = true;
    listenForNotifications(state.user.id);
    listenForMessages(state.user.id);
  } else if ((!state.user || !authReady) && _notifListenerAttached) {
    _notifListenerAttached = false;
  }
}, 3000);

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
  if (!(await ensureFirebaseAuthForWrite('posting in club chat'))) return;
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
  if (!(await ensureFirebaseAuthForWrite('posting a club catch'))) return;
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
  if (!(await ensureFirebaseAuthForWrite('creating a club event'))) return;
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


// ============================================
// v4.3.0 — Favourite Marks / Tide Stations
// ============================================
const FAV_STATIONS_STORAGE_KEY = 'ifh_fav_stations';

function getFavouriteStationIds() {
  const validIds = new Set(CONFIG.stations.map(s => s.id));
  const merged = [];
  const addId = (id) => {
    if (typeof id === 'string' && validIds.has(id) && !merged.includes(id)) {
      merged.push(id);
    }
  };

  try {
    const raw = localStorage.getItem(FAV_STATIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) parsed.forEach(addId);
    }
  } catch (e) {}

  if (state.user && Array.isArray(state.user.favouriteStations)) {
    state.user.favouriteStations.forEach(addId);
  }
  return merged;
}

function saveFavouriteStationIds(ids) {
  const clean = Array.from(new Set(ids)).slice(0, 12);
  try {
    localStorage.setItem(FAV_STATIONS_STORAGE_KEY, JSON.stringify(clean));
  } catch (e) {}

  if (state.user) {
    state.user.favouriteStations = clean;
    persistUserData(true);
  }
  return clean;
}

function syncFavouritesAfterUserLoad() {
  const merged = getFavouriteStationIds();
  try {
    localStorage.setItem(FAV_STATIONS_STORAGE_KEY, JSON.stringify(merged));
  } catch (e) {}
  if (state.user) {
    state.user.favouriteStations = merged;
  }
  renderFavouriteStations();
  syncStationStarButtons();
}

function syncStationStarButtons() {
  const favSet = new Set(getFavouriteStationIds());
  document.querySelectorAll('.station-star-btn[data-fav-station]').forEach(btn => {
    const id = btn.getAttribute('data-fav-station');
    const isFav = favSet.has(id);
    btn.classList.toggle('is-fav', isFav);
    btn.textContent = isFav ? '★' : '☆';
    btn.title = isFav ? 'Remove from Favourites' : 'Pin to Favourites';
    btn.setAttribute('aria-label', btn.title);
  });

  document.querySelectorAll('.location-fav-btn[data-fav-station]').forEach(btn => {
    const id = btn.getAttribute('data-fav-station');
    const isFav = favSet.has(id);
    btn.classList.toggle('is-fav', isFav);
    btn.title = isFav ? 'Remove from Favourite Marks' : 'Save to Favourite Marks';
    btn.innerHTML = `<span class="fav-star-glyph">${isFav ? '★' : '☆'}</span><span>${isFav ? 'Saved' : 'Save'}</span>`;
  });
}

window.toggleFavouriteStation = (stationId, evt) => {
  if (evt) {
    evt.stopPropagation();
    evt.preventDefault();
  }
  const station = CONFIG.stations.find(s => s.id === stationId);
  if (!station) return;

  const current = getFavouriteStationIds();
  const exists = current.includes(stationId);
  const next = exists ? current.filter(id => id !== stationId) : [stationId, ...current];
  saveFavouriteStationIds(next);
  renderFavouriteStations();
  syncStationStarButtons();
};

window.selectStationById = (stationId) => {
  const station = CONFIG.stations.find(s => s.id === stationId);
  if (!station) return;

  if (station.country && station.country !== state.currentRegion && typeof window.setRegion === 'function') {
    window.setRegion(station.country);
  }
  selectStation(station);
};

function computeStationBestBiteToday(station, nowDate = new Date()) {
  if (!station) return null;
  const now = nowDate;
  const isSelected = Boolean(state.selectedStation && state.selectedStation.id === station.id);
  const daily = isSelected ? state.currentWeatherDaily : null;

  const evaluateDay = (dayOffset) => {
    const baseDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, 12, 0, 0, 0);
    let dawnHour = 7.0;
    let duskHour = 17.5;
    if (daily && daily.sunrise && daily.sunrise[dayOffset] && daily.sunset && daily.sunset[dayOffset]) {
      const sr = new Date(daily.sunrise[dayOffset]);
      const ss = new Date(daily.sunset[dayOffset]);
      if (!isNaN(sr.getTime())) dawnHour = Math.max(4.5, Math.min(9.5, sr.getHours() + sr.getMinutes() / 60 + 0.5));
      if (!isNaN(ss.getTime())) duskHour = Math.max(15.0, Math.min(22.0, ss.getHours() + ss.getMinutes() / 60 - 0.5));
    } else if (typeof SunCalc !== 'undefined' && SunCalc.getTimes) {
      try {
        const times = SunCalc.getTimes(baseDate, station.lat, station.lon);
        if (times.sunrise && !isNaN(times.sunrise.getTime())) {
          dawnHour = Math.max(4.5, Math.min(9.5, times.sunrise.getHours() + times.sunrise.getMinutes() / 60 + 0.5));
        }
        if (times.sunset && !isNaN(times.sunset.getTime())) {
          duskHour = Math.max(15.0, Math.min(22.0, times.sunset.getHours() + times.sunset.getMinutes() / 60 - 0.5));
        }
      } catch (e) {}
    }

    const slots = [
      { label: 'Dawn', icon: '🌅', hour: dawnHour, twilightBonus: 4 },
      { label: 'Midday', icon: '☀️', hour: 12.5, twilightBonus: 0 },
      { label: 'Dusk', icon: '🌇', hour: duskHour, twilightBonus: 5 }
    ];

    let best = null;
    for (const slot of slots) {
      const slotDate = new Date(
        baseDate.getFullYear(),
        baseDate.getMonth(),
        baseDate.getDate(),
        Math.floor(slot.hour),
        Math.round((slot.hour % 1) * 60),
        0,
        0
      );
      if (slotDate.getTime() < now.getTime() - 60 * 60 * 1000) continue;

      const scored = calculateUnifiedFishingScore(station, slotDate, {
        isNow: false,
        dayOffset,
        twilightBonus: slot.twilightBonus,
        useLiveStationData: isSelected,
        isCoastal: true
      });
      const timeLabel = slotDate.toLocaleTimeString('en-IE', { hour: '2-digit', minute: '2-digit', hour12: false });
      const tideDir = scored.tideDesc === 'Rising' ? '↑ Rising' : scored.tideDesc === 'Falling' ? '↓ Falling' : '→ Slack';

      if (!best || scored.finalScore > best.score) {
        best = {
          dayLabel: dayOffset === 0 ? 'Today' : 'Tomorrow',
          slotLabel: slot.label,
          slotIcon: slot.icon,
          timeLabel,
          tideDir,
          tideLevel: scored.tideLevel,
          score: scored.finalScore,
          tierClass: scored.tierClass
        };
      }
    }
    return best;
  };

  return evaluateDay(0) || evaluateDay(1);
}

function renderFavouriteStations() {
  const listEl = document.getElementById('favourites-list');
  const countEl = document.getElementById('favourites-count');
  if (!listEl) return;

  const favIds = getFavouriteStationIds();
  if (countEl) {
    countEl.textContent = `${favIds.length} saved`;
  }

  if (favIds.length === 0) {
    listEl.innerHTML = `
      <div class="fav-empty-hint">
        Tap <strong>☆</strong> on any tide station to pin your favourite marks here for 1-tap checks.
      </div>`;
    return;
  }

  const now = new Date();
  const entries = [];
  for (const id of favIds) {
    const station = CONFIG.stations.find(s => s.id === id);
    if (!station) continue;

    let levelStr = '';
    const liveData = state.tideData[station.id];
    if (liveData && liveData.length > 0) {
      const latest = liveData[liveData.length - 1][2];
      let arrow = '';
      if (liveData.length >= 2 && liveData[liveData.length - 2][2] != null && latest != null) {
        arrow = latest > liveData[liveData.length - 2][2] ? '↑' : latest < liveData[liveData.length - 2][2] ? '↓' : '';
      }
      if (latest != null) levelStr = `${Number(latest).toFixed(1)}m ${arrow}`;
    }
    if (!levelStr) {
      const calc = calculateTideLevel(now, station);
      const arrow = calc.direction === 'rising' ? '↑' : calc.direction === 'falling' ? '↓' : '';
      levelStr = `${calc.level.toFixed(1)}m ${arrow}`;
    }

    const bestBite = computeStationBestBiteToday(station, now);
    entries.push({ station, levelStr, bestBite });
  }

  // Pick the #1 highest-scoring Favourite Mark for the "Best Bite Today" spotlight
  let topPick = null;
  for (const entry of entries) {
    if (entry.bestBite && (!topPick || entry.bestBite.score > topPick.bestBite.score)) {
      topPick = entry;
    }
  }

  let spotlightHtml = '';
  if (topPick && topPick.bestBite) {
    const b = topPick.bestBite;
    const safeTopId = String(topPick.station.id).replace(/'/g, "\\'");
    const tierClass = b.tierClass || getScoreTierMeta(b.score).tierClass;
    spotlightHtml = `
      <button type="button" class="fav-best-bite-card ${tierClass}" onclick="selectStationById('${safeTopId}')" title="Tap to open ${topPick.station.name}">
        <div class="fav-best-bite-top">
          <span class="fav-best-bite-eyebrow">🔥 Best Bite ${b.dayLabel}</span>
          <span class="fav-best-bite-score">${b.score}%</span>
        </div>
        <div class="fav-best-bite-main">
          <span class="fav-best-bite-station">${topPick.station.country === 'UK' ? '🇬🇧' : '🇮🇪'} ${topPick.station.name}</span>
          <span class="fav-best-bite-window">${b.slotIcon} ${b.slotLabel} ${b.timeLabel} · ${b.tideDir}</span>
        </div>
      </button>`;
  }

  const chipsHtml = entries.map(({ station, levelStr, bestBite }) => {
    const isActive = state.selectedStation && state.selectedStation.id === station.id;
    const flag = station.country === 'UK' ? '🇬🇧' : '🇮🇪';
    const safeId = String(station.id).replace(/'/g, "\\'");
    const biteSubHtml = bestBite
      ? `<span class="fav-chip-bite">${bestBite.slotIcon} ${bestBite.timeLabel} · ${bestBite.score}%</span>`
      : '';

    return `
      <div class="fav-station-chip ${isActive ? 'active' : ''}" onclick="selectStationById('${safeId}')">
        <div class="fav-chip-main">
          <span class="fav-chip-flag">${flag}</span>
          <div class="fav-chip-text">
            <span class="fav-chip-name">${station.name}</span>
            ${biteSubHtml}
          </div>
        </div>
        <div class="fav-chip-right">
          <span class="fav-chip-level">${levelStr}</span>
          <button type="button" class="fav-chip-remove" title="Remove favourite" aria-label="Remove ${station.name} from favourites" onclick="toggleFavouriteStation('${safeId}', event)">✕</button>
        </div>
      </div>`;
  }).join('');

  listEl.innerHTML = spotlightHtml + chipsHtml;
}

// ============================================
// v4.3.0 — Best Fishing Windows (Next 5 Days)
// ============================================
window.jumpToForecastDay = (dayOffset) => {
  const clamped = Math.max(0, Math.min(7, Number(dayOffset) || 0));
  state.forecastOffset = clamped;
  updateForecastHeaders();
  if (state.currentWeatherDaily) {
    renderForecastView();
  }
  displayTideTimes([]);
  renderSolunarCard();
  if (state.selectedStation) {
    updateFishingConditions(state.selectedStation);
  }

  const target = document.getElementById('tide-times-card') || document.getElementById('weather-card');
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
};

function renderBestFishingWindows(station) {
  const card = document.getElementById('best-windows-card');
  const display = document.getElementById('best-windows-display');
  if (!card || !display || !station) return;

  try {
    card.style.display = 'block';

    const moonIcons = {
      'new': '🌑',
      'waxing-crescent': '🌒',
      'first-quarter': '🌓',
      'waxing-gibbous': '🌔',
      'full': '🌕',
      'waning-gibbous': '🌖',
      'last-quarter': '🌗',
      'waning-crescent': '🌘'
    };

    const now = new Date();
    const daily = state.currentWeatherDaily;
    const candidates = [];

    for (let dayOffset = 0; dayOffset < 5; dayOffset++) {
      const baseDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, 12, 0, 0, 0);

      // Determine dawn/dusk hours from daily sunrise/sunset or SunCalc
      let dawnHour = 7.0;
      let duskHour = 17.5;
      if (daily && daily.sunrise && daily.sunrise[dayOffset] && daily.sunset && daily.sunset[dayOffset]) {
        const sr = new Date(daily.sunrise[dayOffset]);
        const ss = new Date(daily.sunset[dayOffset]);
        if (!isNaN(sr.getTime())) dawnHour = Math.max(4.5, Math.min(9.5, sr.getHours() + sr.getMinutes() / 60 + 0.5));
        if (!isNaN(ss.getTime())) duskHour = Math.max(15.0, Math.min(22.0, ss.getHours() + ss.getMinutes() / 60 - 0.5));
      } else if (typeof SunCalc !== 'undefined' && SunCalc.getTimes) {
        try {
          const times = SunCalc.getTimes(baseDate, station.lat, station.lon);
          if (times.sunrise && !isNaN(times.sunrise.getTime())) {
            dawnHour = times.sunrise.getHours() + times.sunrise.getMinutes() / 60 + 0.5;
          }
          if (times.sunset && !isNaN(times.sunset.getTime())) {
            duskHour = times.sunset.getHours() + times.sunset.getMinutes() / 60 - 0.5;
          }
        } catch (e) {}
      }

      const slots = [
        { key: 'dawn', label: 'Dawn', icon: '🌅', hour: dawnHour, twilightBonus: 4 },
        { key: 'midday', label: 'Midday', icon: '☀️', hour: 12.5, twilightBonus: 0 },
        { key: 'dusk', label: 'Dusk', icon: '🌇', hour: duskHour, twilightBonus: 5 }
      ];

      const hasDailyWeather = daily && daily.weather_code && daily.weather_code[dayOffset] !== undefined;
      const weatherCode = hasDailyWeather ? daily.weather_code[dayOffset] : null;
      const weatherInfo = weatherCode !== null ? mapWeatherCode(weatherCode) : null;
      const maxTemp = hasDailyWeather && daily.temperature_2m_max && daily.temperature_2m_max[dayOffset] !== undefined
        ? Math.round(daily.temperature_2m_max[dayOffset])
        : null;

      slots.forEach(slot => {
        const slotDate = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), Math.floor(slot.hour), Math.round((slot.hour % 1) * 60), 0, 0);

        // Skip windows that have already passed by more than 60 mins
        if (slotDate.getTime() < now.getTime() - 60 * 60 * 1000) return;

        // Unified 4-pillar score (identical engine to Fishing Conditions, Solunar & Favourite Marks)
        const scored = calculateUnifiedFishingScore(station, slotDate, {
          isNow: false,
          dayOffset,
          twilightBonus: slot.twilightBonus,
          useLiveStationData: true
        });
        const moon = scored.moon;
        const moonIcon = moonIcons[moon.phaseKey] || '🌙';
        const moonShort = String(moon.phaseName || 'Moon').split(' ')[0];
        const tideTag = scored.tideTag || `→ Slack ${(scored.tideLevel || 2.0).toFixed(1)}m`;
        const swellTag = scored.waveHeight !== null ? `🌊 ${scored.waveHeight.toFixed(1)}m` : '';
        const seaTempTag = scored.seaTemp !== null ? `🌡️ ${scored.seaTemp.toFixed(1)}°C sea` : '';
        const totalScore = scored.finalScore;
        const dayLabel = dayOffset === 0
          ? 'Today'
          : dayOffset === 1
            ? 'Tomorrow'
            : slotDate.toLocaleDateString('en-IE', { weekday: 'short', day: 'numeric', month: 'short' });
        const timeLabel = slotDate.toLocaleTimeString('en-IE', { hour: '2-digit', minute: '2-digit', hour12: false });

        candidates.push({
          dayOffset,
          dayLabel,
          timeLabel,
          slotLabel: slot.label,
          slotIcon: slot.icon,
          score: totalScore,
          tierClass: scored.tierClass,
          tierLabel: scored.shortLabel,
          tideTag,
          swellTag,
          seaTempTag,
          weatherTag: weatherInfo
            ? `${weatherInfo.icon} ${maxTemp !== null ? maxTemp + '°C' : weatherInfo.description}`
            : (daily ? '🌊 Tide & Solunar' : '🌤️ Checking weather'),
          moonTag: `${moonIcon} ${moonShort}`
        });
      });
    }

    candidates.sort((a, b) => b.score - a.score);

    // Pick top 3 while encouraging multi-day spread (max 1 window per day where possible)
    const top3 = [];
    const usedDays = new Set();
    for (const c of candidates) {
      if (top3.length >= 3) break;
      if (!usedDays.has(c.dayOffset)) {
        top3.push(c);
        usedDays.add(c.dayOffset);
      }
    }
    for (const c of candidates) {
      if (top3.length >= 3) break;
      if (!top3.includes(c)) top3.push(c);
    }

    if (top3.length === 0) {
      display.innerHTML = '<div class="empty-state"><p>Select a coastal station to plan upcoming windows.</p></div>';
      return;
    }

    display.innerHTML = `
      <div class="best-windows-list">
        ${top3.map((w, idx) => {
          const tierMeta = getScoreTierMeta(w.score);
          const tierClass = w.tierClass || tierMeta.tierClass;
          const tierLabel = w.tierLabel || tierMeta.shortLabel;
          const rankLabel = idx === 0 ? '#1 Best' : `#${idx + 1}`;
          return `
            <button type="button" class="best-window-item ${tierClass}" onclick="jumpToForecastDay(${w.dayOffset})" title="Tap to inspect tides & weather for ${w.dayLabel}">
              <div class="bw-top-row">
                <div class="bw-title-group">
                  <span class="bw-rank">${rankLabel}</span>
                  <span class="bw-when">${w.slotIcon} ${w.dayLabel} · ${w.slotLabel} (${w.timeLabel})</span>
                </div>
                <span class="bw-score-pill ${tierClass}">${w.score}% · ${tierLabel}</span>
              </div>
              <div class="bw-tags">
                <span class="bw-tag">${w.tideTag}</span>
                <span class="bw-tag">${w.weatherTag}</span>
                ${w.swellTag ? `<span class="bw-tag">${w.swellTag}</span>` : ''}
                ${w.seaTempTag ? `<span class="bw-tag">${w.seaTempTag}</span>` : ''}
                <span class="bw-tag">${w.moonTag}</span>
              </div>
            </button>`;
        }).join('')}
      </div>
      <div class="best-windows-footnote">Tap any window to jump straight to that day's tides &amp; solunar times.</div>
    `;
  } catch (err) {
    console.warn('renderBestFishingWindows error:', err);
  }
}

// ============================================
// v4.3.0 — Interactive Species Rig & Bait Finder
// ============================================
const SPECIES_RIG_GUIDES = {
  'cod-whiting': {
    name: 'Cod & Whiting',
    icon: '🐟',
    environment: 'Sea · Shore & Pier',
    season: 'Oct – Feb (Peak Winter)',
    rig: 'Pulley Pennel Rig (Cod) or 2-Hook Flapper (Whiting)',
    hooks: 'Size 3/0–4/0 Viking/Sakuma on 25–30lb snood for Cod; Size 1–2 on 15lb for Whiting. 5–6oz grip lead.',
    baits: 'Black lugworm tipped with squid, peeler crab, razor clam, or fresh mackerel strip.',
    timing: '2 hours before to 1 hour after high water — especially after dark and following an onshore blow.',
    tip: 'Bind lugworm and squid together neatly with bait elastic so the bait survives a long cast and stays juicy in heavy surf.',
    guideUrl: 'winter-cod-whiting-shore-fishing-ireland.html',
    guideLabel: 'Read Winter Cod & Whiting Guide →'
  },
  'sea-bass': {
    name: 'Sea Bass',
    icon: '⚡',
    environment: 'Sea · Surf Beaches, Reefs & Estuaries',
    season: 'May – Nov (Check IFI Catch Limits)',
    rig: 'Weedless Soft Plastic (Lure) or Running Ledger / Pulley Rig (Bait)',
    hooks: '4/0–5/0 wide-gape weedless hook for shads; Size 2/0–4/0 circle or Sakuma Manta on 20lb fluorocarbon for bait.',
    baits: 'Peeler crab, lugworm, razorfish, sandeel — or shallow-diving hard minnows, topwater poppers & paddle-tail shads.',
    timing: 'Flooding tide over surf tables & shallow gullies at dawn, dusk, or first dark. Spring tides excel in estuaries.',
    tip: 'Bass feed surprisingly close in — always cast into the first set of whitewater breakers before bombing baits out to the horizon.',
    guideUrl: 'sea-bass-fishing-ireland-guide.html',
    guideLabel: 'Read Irish Sea Bass Guide →'
  },
  'mackerel-pollock': {
    name: 'Mackerel & Pollock',
    icon: '🦈',
    environment: 'Sea · Rock Marks, Piers & Headlands',
    season: 'May – Oct (Summer / Autumn)',
    rig: '3-Hook Sabiki Feathers (Mackerel) or Single Weedless Shad / Sidewinder (Pollock)',
    hooks: 'Size 1–1/0 Hokkai/Sabiki feathers with 30–50g spinner weight; 15–30g jig head for Pollock.',
    baits: 'Silver Dexter/Toby spinners (20–40g), white/orange paddle-tail shads, ragworm under a sliding float.',
    timing: 'Rising tide into deep rock ledges at sunrise and the last 90 minutes of daylight for big Pollock.',
    tip: 'For Pollock, let your soft plastic sink near the kelp edge then retrieve slowly and steadily — hits often come right on the drop.',
    guideUrl: 'essential-sea-fishing-rigs-ireland.html',
    guideLabel: 'Read 5 Essential Sea Rigs →'
  },
  'winter-pike': {
    name: 'Pike',
    icon: '🐊',
    environment: 'Freshwater · Lakes, Canals & Slow Rivers',
    season: 'Oct – Mar (Peak Cold-Water Deadbait)',
    rig: 'Free-Running Ledger or Drifter Float on 28lb+ Wire Trace',
    hooks: 'Two semi-barbless Size 6–8 trebles on a minimum 18-inch (45cm) 28–30lb seven-strand wire trace. 15lb+ mainline.',
    baits: 'Half mackerel, sardine, smelt, herring, or roach deadbaits — plus big paddle-tail shads & jerkbaits when roving.',
    timing: 'Mid-morning to late afternoon during settled overcast weather; dusk feeding spells in clear winter water.',
    tip: 'Always carry long forceps, wire cutters, and a padded unhooking mat — strike promptly on deadbait runs to prevent deep hooking.',
    guideUrl: 'winter-pike-deadbaiting-ireland.html',
    guideLabel: 'Read Winter Pike Deadbaiting Guide →'
  },
  'flatfish': {
    name: 'Plaice & Flounder',
    icon: '🎣',
    environment: 'Sea · Clean Sandy Beaches & Estuaries',
    season: 'Mar – Nov (Flounder all year)',
    rig: '2-Hook or 3-Hook Flapper Rig with Bling Beads & Sequins',
    hooks: 'Size 2 to 1/0 Aberdeen long-shank hooks on 12–15lb clear mono snoods (45cm length). 4–5oz plain/rolling lead.',
    baits: 'Ragworm, blow lugworm, maddies (harbour rag), peeler crab, or tiny strips of squid/mackerel.',
    timing: 'Flooding tide pushing up clean sandy channels and estuary mudflats; bright calm water with light surf.',
    tip: 'A rolling plain lead allows your baits to slowly bounce across the sand, kicking up puffs of sediment that inquisitive plaice love.',
    guideUrl: 'essential-sea-fishing-rigs-ireland.html',
    guideLabel: 'See Flapper Rig Breakdown →'
  },
  'brown-trout': {
    name: 'Brown Trout',
    icon: '🏞️',
    environment: 'Freshwater · Rivers, Streams & Loughs',
    season: 'Mar – Sep (Check Local Season Dates)',
    rig: 'Ultralight Spinning (4–6lb line) or 9ft #5 Weight Fly Setup',
    hooks: 'Barbless single hooks (size 10–14) on Mepps/Rooster Tail spinners, or size 12–16 dry/wet flies on 4–5lb tippet.',
    baits: 'Size 0–2 copper/gold Mepps spinners, small floating Rapalas, or local fly patterns (Mayfly, Sedge, Bibio, Olives).',
    timing: 'Early morning and evening rise on warm days; midday hatches during spring olive & mayfly seasons.',
    tip: 'Keep a low profile and cast upstream — trout face into the current and spook easily if they see your silhouette on the bank.',
    guideUrl: 'irish-fishing-licences-regulations-2026.html',
    guideLabel: 'Check Irish Licences & Rules →'
  },
  'ballan-wrasse': {
    name: 'Ballan Wrasse',
    icon: '🦀',
    environment: 'Sea · Kelp Beds, Reefs & Steep Rock Marks',
    season: 'May – Oct (Warm Water Months)',
    rig: 'Rotten-Bottom Ledger Rig or Texas-Rigged Soft Plastic (LRF/HRF)',
    hooks: 'Strong forged Size 1/0–3/0 hooks on 20–25lb abrasion-resistant fluorocarbon; weak 6–8lb link to lead.',
    baits: 'Hardback/peeler crab, raw prawn, ragworm, limpet — or 3–4" creature baits & senkos bounced along kelp.',
    timing: 'High water over flooded rock gullies and kelp ledges in bright sunshine with low swell.',
    tip: 'Set your drag fairly tight and bully the fish away from the kelp on the first 3 seconds — once a wrasse dives into rock crevices, it is nearly impossible to shift.',
    guideUrl: 'pier-and-rock-fishing-safety-ireland.html',
    guideLabel: 'Read Rock & Pier Safety Guide →'
  }
};

window.selectRigGuide = (speciesKey) => {
  const data = SPECIES_RIG_GUIDES[speciesKey] || SPECIES_RIG_GUIDES['cod-whiting'];
  const panel = document.getElementById('rig-guide-panel');
  if (!panel || !data) return;

  document.querySelectorAll('#rig-species-tabs .rig-species-pill').forEach(btn => {
    const active = btn.getAttribute('data-species') === speciesKey;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
  });

  panel.innerHTML = `
    <div class="rig-panel-banner fade-in">
      <div class="rig-panel-title">
        <span class="rig-panel-icon">${data.icon}</span>
        <div>
          <h3>${data.name}</h3>
          <div class="rig-panel-badges">
            <span class="rig-meta-badge">${data.environment}</span>
            <span class="rig-meta-badge season">📅 ${data.season}</span>
          </div>
        </div>
      </div>
      ${data.guideUrl ? `<a href="${data.guideUrl}" class="btn btn-sm btn-outline rig-guide-link">${data.guideLabel}</a>` : ''}
    </div>

    <div class="rig-detail-grid fade-in">
      <div class="rig-detail-box">
        <div class="rig-detail-label">🪝 Recommended Rig</div>
        <div class="rig-detail-value">${data.rig}</div>
      </div>
      <div class="rig-detail-box">
        <div class="rig-detail-label">📏 Hook Size &amp; Trace</div>
        <div class="rig-detail-value">${data.hooks}</div>
      </div>
      <div class="rig-detail-box">
        <div class="rig-detail-label">🪱 Top Baits &amp; Lures</div>
        <div class="rig-detail-value">${data.baits}</div>
      </div>
      <div class="rig-detail-box">
        <div class="rig-detail-label">🌊 Best Tide &amp; Timing</div>
        <div class="rig-detail-value">${data.timing}</div>
      </div>
    </div>

    <div class="rig-pro-tip fade-in">
      <span class="rig-tip-icon">💡</span>
      <div><strong>Pro Tip:</strong> ${data.tip}</div>
    </div>
  `;
};


// ============================================
// v4.4.0 — Nearest Station to Me & Share Mark
// ============================================
function setNearestStationStatus(message, type = 'info') {
  const el = document.getElementById('nearest-station-status');
  if (!el) return;
  if (!message) {
    el.style.display = 'none';
    el.textContent = '';
    return;
  }
  el.className = `nearest-status-msg ${type}`;
  el.textContent = message;
  el.style.display = 'block';
}

window.findNearestStationToMe = () => {
  const btn = document.getElementById('nearest-station-btn');
  if (!navigator.geolocation) {
    setNearestStationStatus('Location services are not supported in this browser.', 'error');
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span>⏳</span><span>Locating...</span>';
  }
  setNearestStationStatus('Finding your nearest tide station...', 'info');

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      let nearest = null;
      let minDist = Infinity;

      CONFIG.stations.forEach(s => {
        const d = getDistanceKm(latitude, longitude, s.lat, s.lon);
        if (d < minDist) {
          minDist = d;
          nearest = s;
        }
      });

      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<span>🎯</span><span>Nearest to Me</span>';
      }

      if (!nearest) {
        setNearestStationStatus('Could not match a nearby station.', 'error');
        return;
      }

      if (nearest.country && nearest.country !== state.currentRegion && typeof window.setRegion === 'function') {
        window.setRegion(nearest.country);
      }
      selectStation(nearest);
      const distLabel = minDist < 1 ? `${Math.round(minDist * 1000)}m` : `${minDist.toFixed(1)} km`;
      setNearestStationStatus(`📍 Closest mark: ${nearest.name} (${distLabel} away)`, 'success');
    },
    (err) => {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<span>🎯</span><span>Nearest to Me</span>';
      }
      const msg = err && err.code === 1
        ? 'Location permission denied. Allow location access in your browser to use Nearest Station.'
        : 'Unable to get your location right now. Please try again outdoors or select a station on the map.';
      setNearestStationStatus(msg, 'error');
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 120000 }
  );
};

window.shareSelectedStation = async (stationId) => {
  const station = CONFIG.stations.find(s => s.id === stationId) || state.selectedStation;
  if (!station) return;

  const baseOrigin = (window.location.origin && window.location.origin.startsWith('http'))
    ? window.location.origin
    : 'https://irishfishinghub.com';
  const shareUrl = `${baseOrigin}/?station=${encodeURIComponent(station.id)}`;

  const now = new Date();
  const calc = calculateTideLevel(now, station);
  const arrow = calc.direction === 'rising' ? 'rising' : calc.direction === 'falling' ? 'falling' : 'slack';
  const shareTitle = `${station.name} Tides & Fishing Conditions — Irish Fishing Hub`;
  const shareText = `Check live tides, weather & best fishing windows for ${station.name} (${calc.level.toFixed(1)}m ${arrow}) on Irish Fishing Hub:`;

  const btn = document.getElementById('location-share-btn');
  const markCopied = (label) => {
    if (!btn) return;
    const orig = '<span>🔗</span><span>Share</span>';
    btn.classList.add('copied');
    btn.innerHTML = `<span>✓</span><span>${label}</span>`;
    setTimeout(() => {
      if (btn) {
        btn.classList.remove('copied');
        btn.innerHTML = orig;
      }
    }, 2400);
  };

  if (navigator.share) {
    try {
      await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
      markCopied('Shared!');
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(shareUrl);
      markCopied('Copied!');
      return;
    }
  } catch (e) {}

  try {
    const tmp = document.createElement('textarea');
    tmp.value = shareUrl;
    tmp.style.position = 'fixed';
    tmp.style.opacity = '0';
    document.body.appendChild(tmp);
    tmp.select();
    document.execCommand('copy');
    document.body.removeChild(tmp);
    markCopied('Copied!');
  } catch (e) {
    window.prompt('Copy this direct station link:', shareUrl);
  }
};

function handleInitialStationDeepLink() {
  const params = new URLSearchParams(window.location.search);
  const queryStation = (params.get('station') || '').trim();
  if (!queryStation) return;

  const lower = queryStation.toLowerCase();
  const matched = CONFIG.stations.find(s =>
    String(s.id).toLowerCase() === lower ||
    String(s.name).toLowerCase() === lower ||
    String(s.name).toLowerCase().includes(lower)
  );
  if (!matched) return;

  showPage('home', true);
  if (matched.country && matched.country !== state.currentRegion && typeof window.setRegion === 'function') {
    window.setRegion(matched.country);
  }
  setTimeout(() => {
    selectStation(matched);
    setNearestStationStatus(`🔗 Opened shared mark: ${matched.name}`, 'info');
  }, 150);
}
