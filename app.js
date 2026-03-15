// ============================================
//  BUSTRACK — Main Commuter Logic
// ============================================

// ── MOCK DATA SIMULATION ──────────────────────
const CITIES = {
    meerut: { center: [28.9845, 77.7064], zoom: 13, name: 'Meerut' },
    mathura: { center: [27.4924, 77.6737], zoom: 13, name: 'Mathura' },
    nagpur: { center: [21.1458, 79.0882], zoom: 13, name: 'Nagpur' },
};

const ROUTE_COLORS = { R1: '#F7941D', R2: '#3B82F6', R3: '#22C55E' };

// We store route coords to draw lines. 
// For simulation simplicity, buses will linearly interpolate between these points.
const ROUTES = {
    meerut: {
        R1: {
            name: 'Meerut Cantonment – Pallavpuram',
            color: ROUTE_COLORS.R1,
            stops: [
                { name: 'Meerut Cantonment', lat: 28.9712, lng: 77.6921, dist: 0 },
                { name: 'Begum Bridge', lat: 28.9767, lng: 77.7003, dist: 1.2 },
                { name: 'Ghanta Ghar', lat: 28.9845, lng: 77.7064, dist: 2.5 },
                { name: 'Kutchery', lat: 28.9901, lng: 77.7143, dist: 3.8 },
                { name: 'Modipuram Crossing', lat: 28.9965, lng: 77.7189, dist: 5.1 },
                { name: 'Pallavpuram', lat: 29.0034, lng: 77.7241, dist: 6.4 }
            ],
            buses: [
                { id: '101', progress: 0.2, direction: 1, speed: 0.04, crowding: 1 }, // 1 = low
                { id: '102', progress: 0.8, direction: -1, speed: 0.035, crowding: 3 }, // 3 = high
            ]
        },
        R2: {
            name: 'Modipuram – Sadar Bazar',
            color: ROUTE_COLORS.R2,
            stops: [
                { name: 'Modipuram', lat: 29.0320, lng: 77.7280, dist: 0 },
                { name: 'Roorkee Road', lat: 29.0178, lng: 77.7195, dist: 1.8 },
                { name: 'Abu Lane', lat: 29.0012, lng: 77.7100, dist: 4.2 },
                { name: 'Begum Bridge', lat: 28.9900, lng: 77.7050, dist: 5.6 },
                { name: 'Sadar Bazar', lat: 28.9820, lng: 77.6980, dist: 6.9 }
            ],
            buses: [
                { id: '103', progress: 0.5, direction: 1, speed: 0.03, crowding: 2 },
                { id: '104', progress: 0.1, direction: 1, speed: 0.045, crowding: 1 },
            ]
        },
        R3: {
            name: 'Mangal Pandey Nagar – Partapur',
            color: ROUTE_COLORS.R3,
            stops: [
                { name: 'Mangal Pandey Nagar', lat: 28.9620, lng: 77.6800, dist: 0 },
                { name: 'CCS University', lat: 28.9700, lng: 77.6870, dist: 1.4 },
                { name: 'Medical College', lat: 28.9780, lng: 77.6950, dist: 2.8 },
                { name: 'Delhi Road', lat: 28.9865, lng: 77.7060, dist: 4.3 },
                { name: 'Partapur', lat: 28.9950, lng: 77.7200, dist: 6.1 }
            ],
            buses: [
                { id: '105', progress: 0.7, direction: -1, speed: 0.025, crowding: 3 }
            ]
        }
    },
    mathura: {
        R1: {
            name: 'Mathura Junction – Prem Mandir',
            color: ROUTE_COLORS.R1,
            stops: [
                { name: 'Mathura Junction', lat: 27.4924, lng: 77.6737, dist: 0 },
                { name: 'Bus Stand', lat: 27.4980, lng: 77.6810, dist: 1.1 },
                { name: 'Krishna Nagar', lat: 27.5100, lng: 77.6880, dist: 2.8 },
                { name: 'Bhuteshwar', lat: 27.5220, lng: 77.6950, dist: 4.5 },
                { name: 'Prem Mandir', lat: 27.5450, lng: 77.7020, dist: 7.2 }
            ],
            buses: [
                { id: 'M-01', progress: 0.3, direction: 1, speed: 0.038, crowding: 2 },
                { id: 'M-02', progress: 0.9, direction: -1, speed: 0.04, crowding: 1 }
            ]
        }
    },
    nagpur: {
        R1: {
            name: 'Sitabuldi – Hingna',
            color: ROUTE_COLORS.R1,
            stops: [
                { name: 'Sitabuldi', lat: 21.1458, lng: 79.0882, dist: 0 },
                { name: 'Dharampeth', lat: 21.1400, lng: 79.0700, dist: 2.1 },
                { name: 'Subhash Nagar', lat: 21.1300, lng: 79.0500, dist: 4.8 },
                { name: 'Hingna T-Point', lat: 21.1150, lng: 79.0100, dist: 9.5 }
            ],
            buses: [
                { id: 'N-01', progress: 0.6, direction: 1, speed: 0.05, crowding: 1 }
            ]
        }
    }
};

let currentCity = 'meerut';
let map;
let busMarkers = {};
let routeLines = {};
let stopMarkers = [];
let simInterval;

// ── INITIALIZATION ────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    initMap();
    renderSidebar();
    startSimulation();

    // Search listener
    document.getElementById('sidebarSearch').addEventListener('input', (e) => {
        renderSidebar(e.target.value.toLowerCase());
    });
});

// ── MAP RENDERING ─────────────────────────────
function initMap() {
    map = L.map('mainMap', { zoomControl: false }).setView(CITIES[currentCity].center, CITIES[currentCity].zoom);

    // Dark mode tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '© OpenStreetMap'
    }).addTo(map);

    // Custom Zoom Control
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    document.getElementById('locateBtn').addEventListener('click', () => {
        map.setView(CITIES[currentCity].center, CITIES[currentCity].zoom);
    });
    document.getElementById('fitBtn').addEventListener('click', () => {
        if (Object.values(routeLines).length > 0) {
            const group = new L.featureGroup(Object.values(routeLines));
            map.fitBounds(group.getBounds(), { padding: [30, 30] });
        }
    });

    drawCityRoutes();
}

function drawCityRoutes() {
    // Clear old
    Object.values(routeLines).forEach(l => map.removeLayer(l));
    stopMarkers.forEach(m => map.removeLayer(m));
    Object.values(busMarkers).forEach(m => map.removeLayer(m));
    routeLines = {};
    stopMarkers = [];
    busMarkers = {};

    const cityData = ROUTES[currentCity];

    Object.entries(cityData).forEach(([rId, route]) => {
        const latlngs = route.stops.map(s => [s.lat, s.lng]);

        // Draw Line
        routeLines[rId] = L.polyline(latlngs, {
            color: route.color,
            weight: 4,
            opacity: 0.6,
            dashArray: '10, 8'
        }).addTo(map);

        // Draw Stops
        route.stops.forEach(stop => {
            const icon = L.divIcon({
                className: 'custom-stop-icon',
                html: `<div style="width:10px;height:10px;background:white;border:2px solid ${route.color};border-radius:50%;box-shadow:0 0 5px rgba(0,0,0,0.5)"></div>`,
                iconSize: [14, 14], iconAnchor: [7, 7]
            });
            stopMarkers.push(L.marker([stop.lat, stop.lng], { icon }).addTo(map).bindPopup(stop.name));
        });
    });

    updateBuses();
}

// ── SIMULATION ENGINE ─────────────────────────
function startSimulation() {
    if (simInterval) clearInterval(simInterval);

    // Updates every 10s as per PSTL02 low-bw spec (simulated faster for demo via 1.5s steps)
    simInterval = setInterval(() => {
        simulateMovement();
        updateBuses();
        renderSidebar(document.getElementById('sidebarSearch').value.toLowerCase());

        // Update bottom sheet if open
        const sheetBusId = document.getElementById('sheetBusNum').textContent;
        if (document.getElementById('bottomSheet').classList.contains('open')) {
            const busInfo = findBusInfo(sheetBusId);
            if (busInfo) renderBottomSheetContent(busInfo.bus, busInfo.routeId, busInfo.route);
        }
    }, 2500);
}

function simulateMovement() {
    const cityData = ROUTES[currentCity];
    Object.values(cityData).forEach(route => {
        route.buses.forEach(bus => {
            bus.progress += (bus.speed * bus.direction);
            if (bus.progress >= 1) { bus.progress = 1; bus.direction = -1; }
            if (bus.progress <= 0) { bus.progress = 0; bus.direction = 1; }

            // Randomly change crowding rarely
            if (Math.random() < 0.05) {
                bus.crowding = Math.floor(Math.random() * 3) + 1;
            }
        });
    });
}

// Calculate lat/lng based on linear interpolation along route stops
function getBusPosition(route, progress) {
    const totalDist = route.stops[route.stops.length - 1].dist;
    const targetDist = progress * totalDist;

    for (let i = 0; i < route.stops.length - 1; i++) {
        const s1 = route.stops[i];
        const s2 = route.stops[i + 1];
        if (targetDist >= s1.dist && targetDist <= s2.dist) {
            const segRatio = (targetDist - s1.dist) / (s2.dist - s1.dist);
            const lat = s1.lat + (s2.lat - s1.lat) * segRatio;
            const lng = s1.lng + (s2.lng - s1.lng) * segRatio;
            return { lat, lng, nextStop: s2, prevStop: s1, segRatio };
        }
    }
    return { lat: route.stops[0].lat, lng: route.stops[0].lng, nextStop: route.stops[1], prevStop: route.stops[0], segRatio: 0 };
}

function updateBuses() {
    const cityData = ROUTES[currentCity];

    Object.entries(cityData).forEach(([rId, route]) => {
        route.buses.forEach(bus => {
            const pos = getBusPosition(route, bus.progress);

            const bdColor = bus.crowding === 1 ? '#22C55E' : bus.crowding === 2 ? '#F59E0B' : '#EF4444';

            if (!busMarkers[bus.id]) {
                const icon = L.divIcon({
                    className: 'bus-marker-wrapper',
                    html: `<div id="marker-${bus.id}" style="width:32px;height:32px;background:var(--surface);border:2px solid ${route.color};border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 4px 12px rgba(0,0,0,0.4);transition:all 0.3s relative"><div style="position:absolute;top:-4px;right:-4px;width:10px;height:10px;border-radius:50%;background:${bdColor};border:2px solid var(--surface)"></div>🚌</div>`,
                    iconSize: [32, 32], iconAnchor: [16, 16]
                });
                busMarkers[bus.id] = L.marker([pos.lat, pos.lng], { icon, zIndexOffset: 1000 }).addTo(map)
                    .on('click', () => openBottomSheet(bus, rId, route));
            } else {
                busMarkers[bus.id].setLatLng([pos.lat, pos.lng]);
                // Update crowding dot
                const markerEl = document.getElementById(`marker-${bus.id}`);
                if (markerEl) {
                    const isSelected = document.getElementById('bottomSheet').classList.contains('open') && document.getElementById('sheetBusNum').textContent === bus.id;
                    markerEl.style.boxShadow = isSelected ? `0 0 0 4px ${route.color}44, 0 4px 12px rgba(0,0,0,0.6)` : '0 4px 12px rgba(0,0,0,0.4)';
                    markerEl.style.transform = isSelected ? 'scale(1.15)' : 'scale(1)';
                    markerEl.children[0].style.background = bdColor;
                }
            }
        });
    });
}

// ── SIDEBAR LOGIC ─────────────────────────────
function renderSidebar(searchQuery = '') {
    const data = ROUTES[currentCity];

    // Render Buses
    const busList = document.getElementById('busList');
    let busesHtml = '';

    // Render Routes
    const routeList = document.getElementById('routeList');
    let routesHtml = '';

    Object.entries(data).forEach(([rId, route]) => {
        // Check route search
        const routeMatch = rId.toLowerCase().includes(searchQuery) || route.name.toLowerCase().includes(searchQuery);

        if (routeMatch || searchQuery === '') {
            routesHtml += `
        <div class="route-card">
          <div class="route-card-header">
            <span class="route-num" style="color:${route.color}">${rId}</span>
            <span class="badge badge-primary" style="background:${route.color}22;color:${route.color};border-color:${route.color}44">${route.buses.length} buses</span>
          </div>
          <div class="route-stops-preview">
            <span class="route-dot" style="background:${route.color}"></span>
            <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100px">${route.stops[0].name}</span>
            <span class="route-line"></span>
            <span class="route-dot" style="background:${route.color}"></span>
            <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100px">${route.stops[route.stops.length - 1].name}</span>
          </div>
          <div class="route-meta">
            <span>📍 ${route.stops.length} stops</span>
            <span>⏱ ~${Math.round(route.stops[route.stops.length - 1].dist * 4)} min</span>
          </div>
        </div>
      `;
        }

        // Check bus search
        route.buses.forEach(bus => {
            const pos = getBusPosition(route, bus.progress);

            // Calculate simple ETA to next stop (based on dist)
            const distToNext = (bus.direction === 1)
                ? pos.nextStop.dist - (bus.progress * route.stops[route.stops.length - 1].dist)
                : (bus.progress * route.stops[route.stops.length - 1].dist) - pos.prevStop.dist;

            const etaMin = Math.max(1, Math.round(distToNext * 4)); // fake calc: 4 min per unit
            const nextStopName = bus.direction === 1 ? pos.nextStop.name : pos.prevStop.name;

            const busMatch = bus.id.toLowerCase().includes(searchQuery) || nextStopName.toLowerCase().includes(searchQuery);

            if (busMatch || routeMatch || searchQuery === '') {
                const crowdObj = getCrowdingUi(bus.crowding);
                const selClass = (document.getElementById('bottomSheet').classList.contains('open') && document.getElementById('sheetBusNum').textContent === bus.id) ? 'selected' : '';

                busesHtml += `
          <div class="bus-card ${selClass}" onclick="triggerBusClick('${bus.id}')" style="border-left: 3px solid ${route.color}">
            <div class="bus-card-top">
              <div style="display:flex;align-items:center">
                <span class="bus-num-badge" style="background:${route.color}">${bus.id}</span>
                <span class="bus-route-name">${route.stops[0].name.split(' ')[0]} ⇄ ${route.stops[route.stops.length - 1].name.split(' ')[0]}</span>
              </div>
              <div style="text-align:right">
                <span class="eta-time">${etaMin} min</span>
                <span class="eta-label">Next stop</span>
              </div>
            </div>
            <div class="bus-card-bottom">
              <div>
                <div class="crowding-bar">${crowdObj.bars}</div>
                <div class="crowding-label">${crowdObj.text}</div>
              </div>
              <div class="bus-stops-mini">Near ${nextStopName}</div>
            </div>
          </div>
        `;
            }
        });
    });

    busList.innerHTML = busesHtml || '<div style="padding:20px;text-align:center;color:var(--text-muted)">No buses found.</div>';
    routeList.innerHTML = routesHtml || '<div style="padding:20px;text-align:center;color:var(--text-muted)">No routes found.</div>';

    // Also update low bw list if active
    if (isLowBw) renderLowBwList();
}

// ── BOTTOM SHEET UI ───────────────────────────
function openBottomSheet(bus, routeId, route) {
    const sheet = document.getElementById('bottomSheet');
    const overlay = document.getElementById('sheetOverlay');

    document.getElementById('sheetBusNum').textContent = bus.id;
    document.getElementById('sheetBusNum').style.background = route.color;
    document.getElementById('sheetBusRoute').textContent = `Route ${routeId}: ${route.name}`;

    renderBottomSheetContent(bus, routeId, route);

    sheet.classList.add('open');
    overlay.classList.add('open');

    // Pan map
    const pos = getBusPosition(route, bus.progress);
    map.setView([pos.lat, pos.lng], 15);
    updateBuses(); // redraw selected state
}

function renderBottomSheetContent(bus, routeId, route) {
    const crowdObj = getCrowdingUi(bus.crowding);
    document.getElementById('sheetCrowdingBadge').innerHTML = `
    <div style="display:flex;align-items:center;gap:6px">
      <div class="crowding-bar" style="transform:scale(0.85);transform-origin:left">${crowdObj.bars}</div>
      <span style="font-size:0.75rem;color:${crowdObj.color};font-weight:600">${crowdObj.text}</span>
    </div>
  `;

    const timelineHtml = route.stops.map((stop, i) => {
        const totalDist = route.stops[route.stops.length - 1].dist;
        const busDist = bus.progress * totalDist;

        // Determine status relative to direction
        let statusClass = '';
        let etaHtml = '';

        if (bus.direction === 1) {
            if (stop.dist < busDist - 0.2) statusClass = 'passed';
            else if (stop.dist >= busDist - 0.2 && stop.dist <= busDist + 0.2) statusClass = 'current';
        } else {
            if (stop.dist > busDist + 0.2) statusClass = 'passed';
            else if (stop.dist <= busDist + 0.2 && stop.dist >= busDist - 0.2) statusClass = 'current';
        }

        // Calculate precise ETA
        let distDiff = Math.abs(stop.dist - busDist);
        if (statusClass === 'passed') {
            etaHtml = `<span style="font-size:0.75rem;color:var(--text-muted)">Passed</span>`;
        } else if (statusClass === 'current') {
            etaHtml = `<span class="stop-eta-badge">Arrived</span>`;
        } else {
            const etaMin = Math.max(1, Math.round(distDiff * 4));
            etaHtml = `<span class="stop-eta-badge">${etaMin} min</span>`;
        }

        return `
      <div class="stop-item ${statusClass}">
        <div>
          <div class="stop-name" style="${statusClass === 'current' ? 'color:var(--primary);font-weight:700' : statusClass === 'passed' ? 'color:var(--text-muted)' : ''}">${stop.name}</div>
        </div>
        <div>${etaHtml}</div>
      </div>
    `;
    }).join('');

    document.getElementById('sheetStopsList').innerHTML = bus.direction === -1 ? timelineHtml.split('</div></div>').reverse().join('</div></div>') + '</div></div>' : timelineHtml; // crude reverse for UI
}

function closeSheet() {
    document.getElementById('bottomSheet').classList.remove('open');
    document.getElementById('sheetOverlay').classList.remove('open');
    updateBuses();
}

document.getElementById('closeSheet').addEventListener('click', closeSheet);
document.getElementById('sheetOverlay').addEventListener('click', closeSheet);

// ── UTILS & INTERACTIONS ──────────────────────
function switchTab(tabId) {
    document.querySelectorAll('.sidebar-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
    document.getElementById(`${tabId}Tab`).classList.add('active');
}

function switchCity(cityId) {
    currentCity = cityId;
    document.querySelectorAll('.city-pill').forEach(p => p.classList.remove('active'));
    document.querySelector(`[data-city="${cityId}"]`).classList.add('active');

    closeSheet();
    document.getElementById('sidebarSearch').value = '';

    map.setView(CITIES[cityId].center, CITIES[cityId].zoom);
    drawCityRoutes();
    renderSidebar();
}

function getCrowdingUi(level) {
    if (level === 1) return { color: '#22C55E', text: 'Seats available', bars: '<div class="crowding-segment filled-low"></div><div class="crowding-segment filled-low"></div><div class="crowding-segment filled-low"></div><div class="crowding-segment"></div><div class="crowding-segment"></div>' };
    if (level === 2) return { color: '#F59E0B', text: 'Standing space', bars: '<div class="crowding-segment filled-med"></div><div class="crowding-segment filled-med"></div><div class="crowding-segment filled-med"></div><div class="crowding-segment filled-med"></div><div class="crowding-segment"></div>' };
    return { color: '#EF4444', text: 'Very crowded', bars: '<div class="crowding-segment filled-high"></div><div class="crowding-segment filled-high"></div><div class="crowding-segment filled-high"></div><div class="crowding-segment filled-high"></div><div class="crowding-segment filled-high"></div>' };
}

function findBusInfo(busId) {
    for (const [rId, route] of Object.entries(ROUTES[currentCity])) {
        const bus = route.buses.find(b => b.id === busId);
        if (bus) return { bus, routeId: rId, route };
    }
    return null;
}

function triggerBusClick(busId) {
    const info = findBusInfo(busId);
    if (info) openBottomSheet(info.bus, info.routeId, info.route);
}

// ── LOW BANDWIDTH MODE ────────────────────────
let isLowBw = false;
function toggleLowBandwidth() {
    isLowBw = !isLowBw;
    const overlay = document.getElementById('lowBwOverlay');
    const btn = document.getElementById('bwToggle');

    if (isLowBw) {
        overlay.classList.add('visible');
        btn.classList.add('active');
        btn.querySelector('span:last-child').textContent = 'Low-BW Mode';
        renderLowBwList();
    } else {
        overlay.classList.remove('visible');
        btn.classList.remove('active');
        btn.querySelector('span:last-child').textContent = 'Full Mode';
    }
}

function renderLowBwList() {
    const container = document.getElementById('lowBwList');
    let html = '';

    Object.values(ROUTES[currentCity]).forEach(route => {
        route.buses.forEach(bus => {
            const pos = getBusPosition(route, bus.progress);
            const nextStopName = bus.direction === 1 ? pos.nextStop.name : pos.prevStop.name;
            const distToNext = (bus.direction === 1) ? pos.nextStop.dist - (bus.progress * route.stops[route.stops.length - 1].dist) : (bus.progress * route.stops[route.stops.length - 1].dist) - pos.prevStop.dist;
            const etaMin = Math.max(1, Math.round(distToNext * 4));

            html += `
        <div class="lowbw-bus-item" style="border-color:${route.color}">
          <div>
            <span style="font-weight:700">${bus.id}</span> <span style="font-size:0.8rem;color:var(--text-secondary)">· Route ${route.name.split('–')[0]}</span>
            <div style="font-size:0.85rem;margin-top:4px">Next: <strong>${nextStopName}</strong></div>
          </div>
          <div style="text-align:right">
            <div style="font-size:1.1rem;font-weight:800;color:var(--success)">${etaMin}m</div>
            <div style="font-size:0.7rem;color:var(--text-muted)">${bus.crowding === 1 ? 'Seats' : bus.crowding === 2 ? 'Standing' : 'Full'}</div>
          </div>
        </div>
      `;
        });
    });

    container.innerHTML = html;
}
