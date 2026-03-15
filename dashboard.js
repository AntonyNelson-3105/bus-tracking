// ============================================
//  BUSTRACK — Authority Dashboard Logic
// ============================================

// ── MOCK DATA SIMULATION ──────────────────────
// Reusing city and route structure from app.js but focused on dashboard metrics
const MEERUT_CENTER = [28.9845, 77.7064];
const ROUTE_COLORS = { R1: '#F7941D', R2: '#3B82F6', R3: '#22C55E' };

// Mock Fleet generated dynamically
const FLEET_DATA = [];
const TOTAL_BUSES = 24;

const ROUTES = [
    { id: 'R1', name: 'Cantonment – Pallavpuram', color: ROUTE_COLORS.R1, active: 8 },
    { id: 'R2', name: 'Modipuram – Sadar Bazar', color: ROUTE_COLORS.R2, active: 10 },
    { id: 'R3', name: 'Mangal Pandey – Partapur', color: ROUTE_COLORS.R3, active: 6 }
];

// Generate random buses
function generateFleet() {
    for (let i = 1; i <= TOTAL_BUSES; i++) {
        const routeIdx = Math.floor(Math.random() * ROUTES.length);
        const route = ROUTES[routeIdx];

        // Status: 0=On Time, 1=Delayed, 2=Offline
        const statusRand = Math.random();
        let status = 0;
        if (statusRand > 0.85) status = 1;
        if (statusRand > 0.95) status = 2;

        const lat = MEERUT_CENTER[0] + (Math.random() - 0.5) * 0.08;
        const lng = MEERUT_CENTER[1] + (Math.random() - 0.5) * 0.08;

        const pax = status === 2 ? 0 : Math.floor(Math.random() * 45) + 5;
        const delayMins = status === 1 ? Math.floor(Math.random() * 15) + 5 : 0;

        FLEET_DATA.push({
            id: `1${i.toString().padStart(2, '0')}`,
            routeId: route.id,
            routeName: route.name,
            routeColor: route.color,
            status: status,
            lat: lat,
            lng: lng,
            pax: pax,
            speed: status === 2 ? 0 : Math.floor(Math.random() * 30) + 15,
            delayMins: delayMins
        });
    }
}

let map;
let busMarkers = {};
let simInterval;
let passengerChartInstance, onTimeChartInstance, donutChartInstance;

// ── INITIALIZATION ────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    generateFleet();
    initClock();
    initMap();
    initCharts();
    updateDashboard();

    // Setup Filters
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            renderFleetGrid(e.target.dataset.filter);
        });
    });

    // Start simulation loop (Updates every 5 seconds for dashboard)
    simInterval = setInterval(() => {
        simulateFleetMovement();
        updateDashboard();
    }, 5000);
});

// ── LIVE CLOCK ────────────────────────────────
function initClock() {
    const clockEl = document.getElementById('liveClock');
    setInterval(() => {
        const now = new Date();
        clockEl.textContent = now.toLocaleTimeString('en-IN', { hour12: false });
    }, 1000);
}

// ── MAP RENDERING ─────────────────────────────
function initMap() {
    map = L.map('dashMap').setView(MEERUT_CENTER, 12);

    // Dark tiles for dashboard
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap &copy; CARTO'
    }).addTo(map);
}

function updateMap() {
    FLEET_DATA.forEach(bus => {
        if (!busMarkers[bus.id]) {
            const bdColor = bus.status === 0 ? '#22C55E' : bus.status === 1 ? '#F59E0B' : '#EF4444';
            const icon = L.divIcon({
                className: 'dash-bus-marker',
                html: `<div style="width:24px;height:24px;background:var(--surface);border:2px solid ${bus.routeColor};border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:10px;box-shadow:0 0 10px rgba(0,0,0,0.5)"><div style="position:absolute;top:-3px;right:-3px;width:8px;height:8px;border-radius:50%;background:${bdColor};border:1.5px solid var(--surface)"></div>🚌</div>`,
                iconSize: [24, 24], iconAnchor: [12, 12]
            });
            busMarkers[bus.id] = L.marker([bus.lat, bus.lng], { icon }).addTo(map)
                .bindTooltip(`<b>Bus ${bus.id}</b><br>Route ${bus.routeId}`);
        } else {
            // Move marker smoothly
            busMarkers[bus.id].setLatLng([bus.lat, bus.lng]);
            const bdColor = bus.status === 0 ? '#22C55E' : bus.status === 1 ? '#F59E0B' : '#EF4444';
            busMarkers[bus.id].setIcon(L.divIcon({
                className: 'dash-bus-marker',
                html: `<div style="width:24px;height:24px;background:var(--surface);border:2px solid ${bus.routeColor};border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:10px;box-shadow:0 0 10px rgba(0,0,0,0.5)"><div style="position:absolute;top:-3px;right:-3px;width:8px;height:8px;border-radius:50%;background:${bdColor};border:1.5px solid var(--surface)"></div>🚌</div>`,
                iconSize: [24, 24], iconAnchor: [12, 12]
            }));
        }
    });
}

// ── CHARTS ────────────────────────────────────
function initCharts() {
    Chart.defaults.color = '#B0B3C1';
    Chart.defaults.font.family = "'Noto Sans', 'Inter', sans-serif";

    // Passenger Volume (Bar)
    const ctx1 = document.getElementById('passengerChart').getContext('2d');
    passengerChartInstance = new Chart(ctx1, {
        type: 'bar',
        data: {
            labels: ['06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00'],
            datasets: [{
                label: 'Passengers Today',
                data: [120, 450, 320, 210, 280, 520, 600, 310],
                backgroundColor: '#F7941D',
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { grid: { color: 'rgba(255,255,255,0.05)' }, beginAtZero: true },
                x: { grid: { display: false } }
            }
        }
    });

    // On-Time Adherence (Line)
    const ctx2 = document.getElementById('onTimeChart').getContext('2d');
    onTimeChartInstance = new Chart(ctx2, {
        type: 'line',
        data: {
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            datasets: [{
                label: 'On-Time %',
                data: [92, 94, 89, 91, 88, 95, 96],
                borderColor: '#22C55E',
                backgroundColor: 'rgba(34, 197, 94, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { grid: { color: 'rgba(255,255,255,0.05)' }, min: 80, max: 100 },
                x: { grid: { display: false } }
            }
        }
    });

    // Route Donut
    const ctx3 = document.getElementById('routeDonut').getContext('2d');
    donutChartInstance = new Chart(ctx3, {
        type: 'doughnut',
        data: {
            labels: ROUTES.map(r => r.id),
            datasets: [{
                data: ROUTES.map(r => r.active),
                backgroundColor: ROUTES.map(r => r.color),
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '75%',
            plugins: { legend: { display: false } }
        }
    });
}

function updateCharts() {
    // Randomly fluctuate the last passenger data point slightly
    const d = passengerChartInstance.data.datasets[0].data;
    d[d.length - 1] += Math.floor(Math.random() * 11) - 5;
    passengerChartInstance.update();
}

// ── LOGIC UPDATES ─────────────────────────────
function simulateFleetMovement() {
    FLEET_DATA.forEach(bus => {
        if (bus.status === 2) return; // offline

        // Random walk
        bus.lat += (Math.random() - 0.5) * 0.002;
        bus.lng += (Math.random() - 0.5) * 0.002;

        // Fluctuating passengers
        bus.pax += Math.floor(Math.random() * 5) - 2;
        if (bus.pax < 0) bus.pax = 0;
        if (bus.pax > 55) bus.pax = 55;

        // Occasional status change (rare)
        if (Math.random() < 0.02) {
            bus.status = bus.status === 0 ? 1 : 0;
            bus.delayMins = bus.status === 1 ? Math.floor(Math.random() * 10) + 5 : 0;
            // Generate alert if delayed
            if (bus.status === 1) generateMockAlert(bus);
        }
    });
}

function generateMockAlert(bus) {
    const list = document.getElementById('alertsList');
    const reasons = ['Heavy Traffic', 'Minor Route Deviation', 'Engine Issue Reported', 'Passenger Incident'];
    const reason = reasons[Math.floor(Math.random() * reasons.length)];
    const time = new Date().toLocaleTimeString('en-IN', { hour12: false, hour: '2-digit', minute: '2-digit' });

    const html = `
        <div class="alert-item" style="border-left-color: var(--warning); animation: fadeIn 0.5s ease;">
            <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
                <span class="badge badge-warning">Bus ${bus.id}</span>
                <span style="font-size:0.75rem; color:var(--text-muted);">${time}</span>
            </div>
            <div style="font-size:0.85rem; font-weight:600;">${reason}</div>
            <div style="font-size:0.75rem; color:var(--text-secondary);">Route ${bus.routeId} · Delay: ${bus.delayMins} min</div>
        </div>
    `;
    
    list.insertAdjacentHTML('afterbegin', html);
    if (list.children.length > 5) list.removeChild(list.lastChild);
}

function updateDashboard() {
    // Recalculate KPIs
    const total = FLEET_DATA.length;
    const offline = FLEET_DATA.filter(b => b.status === 2).length;
    const delayed = FLEET_DATA.filter(b => b.status === 1).length;
    const active = total - offline;
    const onTimePercentage = active > 0 ? Math.round(((active - delayed) / active) * 100) : 0;
    const totalPax = FLEET_DATA.reduce((sum, b) => sum + b.pax, 0);

    document.getElementById('kpiTotalBuses').textContent = active;
    document.getElementById('kpiOnTime').textContent = `${onTimePercentage}%`;
    document.getElementById('kpiDelayed').textContent = delayed;
    document.getElementById('kpiOffline').textContent = offline;
    document.getElementById('kpiPassengers').textContent = totalPax;

    updateMap();
    renderRouteTable();
    renderFleetGrid(document.querySelector('.filter-btn.active').dataset.filter);
    updateCharts();
}

function renderRouteTable() {
    const tbody = document.getElementById('routeTableBody');
    let html = '';

    ROUTES.forEach(route => {
        const routeBuses = FLEET_DATA.filter(b => b.routeId === route.id);
        const onTime = routeBuses.filter(b => b.status === 0).length;
        const delayed = routeBuses.filter(b => b.status === 1).length;
        const totalPax = routeBuses.reduce((sum, b) => sum + b.pax, 0);
        
        let avgDelay = 0;
        if (delayed > 0) {
            avgDelay = Math.round(routeBuses.filter(b => b.status === 1).reduce((sum, b) => sum + b.delayMins, 0) / delayed);
        }

        const adherence = routeBuses.length > 0 ? Math.round((onTime / routeBuses.filter(b=>b.status !== 2).length) * 100) || 0 : 0;
        const barColor = adherence > 85 ? '#22C55E' : adherence > 70 ? '#F59E0B' : '#EF4444';

        html += `
            <tr>
                <td><span class="badge" style="background:${route.color}; color:white;">${route.id}</span></td>
                <td>${route.name}</td>
                <td style="text-align:center">${routeBuses.length}</td>
                <td style="text-align:center;color:var(--success)">${onTime}</td>
                <td style="text-align:center;color:${delayed > 0 ? 'var(--warning)' : 'var(--text-secondary)'}">${delayed}</td>
                <td style="text-align:center;">${avgDelay > 0 ? `+${avgDelay}m` : '-'}</td>
                <td style="text-align:center;font-weight:700;">${totalPax}</td>
                <td>
                    <div style="display:flex;align-items:center;gap:8px;">
                        <span style="font-size:0.8rem;width:30px">${adherence}%</span>
                        <div style="flex:1;height:6px;background:var(--surface-3);border-radius:3px;overflow:hidden;">
                            <div style="height:100%;width:${adherence}%;background:${barColor};"></div>
                        </div>
                    </div>
                </td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
}

function renderFleetGrid(filter = 'all') {
    const grid = document.getElementById('fleetGrid');
    let html = '';

    const filtered = FLEET_DATA.filter(bus => {
        if (filter === 'all') return true;
        if (filter === 'on-time') return bus.status === 0;
        if (filter === 'delayed') return bus.status === 1;
        if (filter === 'offline') return bus.status === 2;
        return true;
    });

    filtered.forEach(bus => {
        const isOffline = bus.status === 2;
        const isDelayed = bus.status === 1;
        
        const statusColor = isOffline ? 'var(--danger)' : isDelayed ? 'var(--warning)' : 'var(--success)';
        const statusText = isOffline ? 'Offline' : isDelayed ? `Delayed (+${bus.delayMins}m)` : 'On Time';
        
        html += `
            <div class="fleet-card ${isOffline ? 'fleet-offline' : ''}" style="border-top: 3px solid ${bus.routeColor}">
                <div class="fleet-card-top">
                    <div style="display:flex;gap:12px;align-items:center;">
                        <div class="fleet-bus-icon" style="background:${bus.routeColor}22; color:${bus.routeColor}">🚌</div>
                        <div>
                            <div class="fleet-bus-id">Bus ${bus.id}</div>
                            <div style="font-size:0.75rem; color:var(--text-secondary);">Route ${bus.routeId}</div>
                        </div>
                    </div>
                    <div style="text-align:right;">
                        <div style="display:flex;align-items:center;gap:4px;justify-content:flex-end;">
                            <span class="live-dot" style="width:6px;height:6px;background:${statusColor}; ${isOffline ? 'animation:none;opacity:0.5' : ''}"></span>
                            <span style="font-size:0.75rem;color:${statusColor};font-weight:600;">${statusText}</span>
                        </div>
                        <div style="font-size:0.7rem;color:var(--text-muted);margin-top:2px;">${bus.speed} km/h</div>
                    </div>
                </div>
                <div>
                    <div class="fleet-detail-row">
                        <span>Passenger Load</span>
                        <span>${bus.pax} / 50</span>
                    </div>
                    <div class="fleet-detail-row" style="margin-bottom:0;">
                        <span>Last Ping</span>
                        <span>Just now</span>
                    </div>
                </div>
            </div>
        `;
});

grid.innerHTML = html || '<div style="padding:20px;color:var(--text-muted);grid-column:1/-1;">No vehicles match this filter.</div>';
}
