'use strict';

// 1. MAP DATA
const HOURS_LIMIT = 24;
const GRID_X = [100, 280, 460, 640];
const GRID_Y = [95, 230, 365];
const places = [
    { id: 'park', name: 'Parque Central', address: 'Av. Principal', node: [0, 0], risk: 'low', light: 'Alta', help: 'Farmacia del Parque', age: 2 },
    { id: 'library', name: 'Biblioteca', address: 'Av. Principal', node: [2, 0], risk: 'low', light: 'Alta', help: 'Farmacia del Parque', age: 5 },
    { id: 'station', name: 'Estación Norte', address: 'Av. Principal', node: [3, 0], risk: 'medium', light: 'Media', help: 'Sin puntos registrados', age: 28 },
    { id: 'market', name: 'Mercado del Parque', address: 'Av. del Parque', node: [1, 1], risk: 'medium', light: 'Media', help: 'Farmacia del Parque', age: 4 },
    { id: 'square', name: 'Plaza del Barrio', address: 'Calle Sur', node: [0, 2], risk: 'high', light: 'Baja', help: 'Sin puntos registrados', age: 7 },
    { id: 'center', name: 'Centro vecinal', address: 'Calle Sur', node: [3, 2], risk: 'unknown', light: 'Sin datos', help: 'Módulo de atención', age: null }
];
const riskLabels = { low: '✓ Riesgo bajo', medium: '! Riesgo medio', high: '⚠ Riesgo alto', unknown: '? Riesgo desconocido' };
const initialAlerts = [
    { id: 'a1', title: 'Iluminación deficiente', place: 'market', detail: 'Tramo con iluminación reducida junto al mercado.', age: 2, node: [1, 1] },
    { id: 'a2', title: 'Obstrucción de vía', place: 'square', detail: 'Paso peatonal parcialmente obstruido.', age: 4, node: [0, 2] },
    { id: 'a3', title: 'Aviso de seguridad', place: 'station', detail: '', age: 5, node: [3, 0] }
];
let alerts = initialAlerts.slice();
let selectedZone = null;
let destination = null;
let routes = [];
let selectedRoute = null;
let activeRoute = null;
let position = null;
let locationAllowed = false;
let routeStep = 0;
let totalDistance = 0;
let needsRecalculation = false;
let alertSequence = 0;
let blockedNode = null;
let routeRiskWarning = false;
const localAccounts = [];
let localAccount = null;
const SESSION_STARTED = Date.now();
let reportDraft = null;
let reports = [];
let errorReports = [];
let profile = { name: '', contact: '' };

// 2. COMMON HELPERS
function getElement(id) { return document.getElementById(id); }
function setText(id, value) { getElement(id).textContent = value; }
function setHidden(id, hidden) { getElement(id).toggleAttribute('hidden', hidden); }
function findPlace(id) { return places.find(place => place.id === id); }
function sameNode(a, b) { return a && b && a[0] === b[0] && a[1] === b[1]; }
function nodeDistance(a, b) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); }
function makeElement(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
}
function addOption(select, value, name) {
    const option = makeElement('option', name);
    option.value = value;
    select.append(option);
}
function formatDistance(value) { return value === null ? 'Sin datos' : value.toFixed(1).replace('.', ',') + ' km'; }
function formatTime(value) { return value === null ? 'Sin datos' : value + ' min'; }
function openDialog(id) {
    if (id === 'sosDialog') updateSos();
    const dialog = getElement(id);
    if (!dialog.open) dialog.showModal();
}
function goTo(id) { document.getElementById(id).scrollIntoView({ block: 'start' }); }
function dateLabel(hoursAgo) {
    if (hoursAgo === null) return 'Fecha no disponible';
    const date = new Date(SESSION_STARTED - hoursAgo * 3600000);
    return date.toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' });
}

document.querySelectorAll('[data-dialog]').forEach(control => {
    control.addEventListener('click', event => {
        event.preventDefault();
        openDialog(control.dataset.dialog);
        const menu = control.closest('details');
        if (menu) menu.open = false;
    });
});
document.querySelectorAll('[data-close]').forEach(control => {
    control.addEventListener('click', () => control.closest('dialog').close());
});
document.querySelectorAll('.mobile-links a').forEach(link => {
    link.addEventListener('click', () => getElement('home').querySelector('.mobile-menu').open = false);
});
document.querySelectorAll('[data-priority]').forEach(link => {
    link.addEventListener('click', () => {
        getElement('routePriority').value = link.dataset.priority;
        if (routes.length) renderRoutes();
    });
});

// 3. MAP AND LOCATION (US-06, US-16, US-17, US-19, US-20, US-40, US-56)
function renderMapPoints() {
    const layer = getElement('mapPoints');
    layer.replaceChildren();
    const links = getElement('placeLinks');
    links.replaceChildren();
    places.forEach((place, index) => {
        const button = makeElement('button', String(index + 1), 'map-point');
        button.type = 'button';
        button.title = place.name;
        button.setAttribute('aria-label', place.name);
        button.style.left = GRID_X[place.node[0]] / 740 * 100 + '%';
        button.style.top = GRID_Y[place.node[1]] / 460 * 100 + '%';
        button.dataset.zone = place.id;
        button.addEventListener('click', () => selectZone(place.id));
        layer.append(button);
        const link = makeElement('button', (index + 1) + '. ' + place.name, 'place-link');
        link.type = 'button';
        link.dataset.zone = place.id;
        link.addEventListener('click', () => selectZone(place.id));
        links.append(link);
    });
}
function selectZone(id) {
    selectedZone = findPlace(id);
    if (!selectedZone) return;
    document.querySelectorAll('[data-zone]').forEach(button => {
        const selected = button.dataset.zone === id;
        button.classList.toggle('selected-point', selected);
        button.setAttribute('aria-pressed', String(selected));
    });
    setText('zoneName', selectedZone.name + ' · ' + selectedZone.address);
    setText('zoneInfo', riskLabels[selectedZone.risk] + ' · Iluminación: ' + selectedZone.light + ' · Apoyo: ' + selectedZone.help + '.');
    const age = selectedZone.age;
    const freshness = age === null ? 'Vigencia desconocida.' : age > HOURS_LIMIT ? 'Información desactualizada (más de 24 h).' : 'Dentro del periodo de vigencia (24 h).';
    setText('zoneUpdated', dateLabel(age) + ' · ' + freshness);
    setHidden('zoneActions', false);
    setText('helpInfo', selectedZone.help === 'Sin puntos registrados' ? 'No hay puntos de apoyo registrados en esta zona.' : 'Punto registrado: ' + selectedZone.help + ' · ' + selectedZone.address + '. Disponibilidad no verificada.');
}
function updateLayers() {
    document.querySelectorAll('[data-layer]').forEach(input => {
        setHidden(input.dataset.layer, !input.checked);
    });
    setHidden('heatNote', getElement('heatLayer').hasAttribute('hidden'));
    renderHeat();
    if (!getElement('helpLayer').hasAttribute('hidden') && selectedZone) selectZone(selectedZone.id);
    if (getElement('helpLayer').hasAttribute('hidden')) setText('helpInfo', 'Activa Puntos de apoyo para consultar los lugares registrados.');
}
function renderHeat() {
    const layer = getElement('heatLayer');
    layer.replaceChildren();
    const counts = new Map();
    alerts.filter(alert => alert.age <= HOURS_LIMIT).forEach(alert => {
        const key = alert.node.join(',');
        counts.set(key, (counts.get(key) || 0) + 1);
    });
    counts.forEach((count, key) => {
        const node = key.split(',').map(Number);
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', GRID_X[node[0]]);
        circle.setAttribute('cy', GRID_Y[node[1]]);
        circle.setAttribute('r', 45 + count * 17);
        circle.setAttribute('fill', 'url(#heatGradient)');
        layer.append(circle);
    });
    setText('heatNote', counts.size ? 'Mapa de calor: concentración de reportes de las últimas 24 h, no probabilidad de delito.' : 'No hay registros suficientes para construir el mapa de calor.');
}
function showPosition() {
    const layer = getElement('positionLayer');
    setHidden('positionLayer', !position);
    if (!position) { setText('locationStatus', 'Posición no disponible. Puedes explorar el mapa y elegir un origen manual.'); return; }
    layer.setAttribute('transform', 'translate(' + GRID_X[position[0]] + ' ' + GRID_Y[position[1]] + ')');
    setText('locationStatus', 'Posición de ejemplo en el mapa. No se utiliza el GPS del dispositivo.');
}
document.querySelectorAll('[data-layer]').forEach(input => input.addEventListener('change', updateLayers));
getElement('locateMe').addEventListener('click', () => {
    if (!locationAllowed) { openDialog('profileDialog'); setText('profileStatus', 'Activa la posición de ejemplo para mostrarla en el mapa.'); return; }
    position = activeRoute ? position || activeRoute.nodes[routeStep] : [0, 0];
    showPosition();
    if (!activeRoute) setOrigin('park');
});
getElement('setOrigin').addEventListener('click', () => { if (selectedZone) { setOrigin(selectedZone.id); goTo('route-planner'); } });
getElement('setDestination').addEventListener('click', () => { if (selectedZone) { chooseDestination(selectedZone.id); goTo('route-planner'); } });
getElement('zoneError').addEventListener('click', () => { if (selectedZone) getElement('errorZone').value = selectedZone.id; openDialog('errorDialog'); });

// 4. ROUTE PLANNING (US-07, US-08, US-09, US-10)
function resetRoutes() {
    routes = [];
    selectedRoute = null;
    setHidden('routeResults', true);
    setHidden('comparisonPanel', true);
    getElement('compareRoutes').setAttribute('aria-expanded', 'false');
    getElement('startRoute').disabled = true;
    setText('routeStatus', '');
    if (!activeRoute) drawRoutes([]);
}
function setOrigin(id) {
    if (activeRoute) { setText('routeStatus', 'Finaliza el recorrido antes de cambiar el origen.'); return; }
    getElement('originSelect').value = id;
    resetRoutes();
}
function chooseDestination(id) {
    if (activeRoute) { setText('routeStatus', 'Finaliza el recorrido antes de cambiar el destino.'); return; }
    destination = findPlace(id);
    if (!destination) return;
    getElement('destinationSearch').value = destination.name;
    setText('destinationStatus', destination.name + ' · ' + destination.address);
    setHidden('destinationResults', true);
    resetRoutes();
}
function searchDestinations() {
    destination = null;
    resetRoutes();
    const query = getElement('destinationSearch').value.trim().toLowerCase();
    const results = getElement('destinationResults');
    results.replaceChildren();
    setHidden('destinationResults', !query);
    if (!query) { setText('destinationStatus', 'Selecciona un resultado o un punto en el mapa.'); return; }
    const matches = places.filter(place => (place.name + ' ' + place.address).toLowerCase().includes(query));
    if (!matches.length) { setText('destinationStatus', 'No se encontraron lugares para esa búsqueda.'); return; }
    setText('destinationStatus', matches.length + ' resultado(s). Selecciona un lugar.');
    matches.forEach(place => {
        const button = makeElement('button', place.name + ' · ' + place.address);
        button.type = 'button';
        button.addEventListener('click', () => chooseDestination(place.id));
        results.append(button);
    });
}
function moveTo(nodes, target) {
    const current = nodes[nodes.length - 1].slice();
    while (current[0] !== target[0]) { current[0] += Math.sign(target[0] - current[0]); nodes.push(current.slice()); }
    while (current[1] !== target[1]) { current[1] += Math.sign(target[1] - current[1]); nodes.push(current.slice()); }
}
function makePath(origin, end, corridor) {
    const nodes = [origin.slice()];
    if (origin[0] !== end[0]) {
        moveTo(nodes, [origin[0], corridor]);
        moveTo(nodes, [end[0], corridor]);
    } else {
        moveTo(nodes, [corridor, origin[1]]);
        moveTo(nodes, [corridor, end[1]]);
    }
    moveTo(nodes, end);
    return nodes;
}
function segmentRisk(a, b) {
    const row = Math.max(a[1], b[1]);
    if ((a[0] === 3 || b[0] === 3) && row === 2) return null;
    if (a[1] === b[1]) return row === 0 ? 1 : row === 1 ? 2 : 3;
    return Math.max(a[0], b[0]) === 0 ? 1 : row === 2 ? 3 : 2;
}
function describeRoute(nodes, index) {
    let distance = 0;
    let risk = 0;
    let lit = 0;
    let known = true;
    for (let i = 1; i < nodes.length; i++) {
        const a = nodes[i - 1];
        const b = nodes[i];
        distance += a[0] === b[0] ? .24 : .32;
        const level = segmentRisk(a, b);
        if (level === null) known = false;
        else { risk += level; if (level === 1) lit++; }
    }
    const count = nodes.length - 1;
    const score = known ? risk / count : null;
    const light = known ? Math.round(lit / count * 100) : null;
    const support = nodes.some(node => sameNode(node, [1, 1])) ? 1 : 0;
    const second = nodes.some(node => sameNode(node, [3, 1])) ? 1 : 0;
    return { id: String(index + 1), name: 'Ruta ' + String.fromCharCode(65 + index), nodes, distance, time: Math.max(1, Math.round(distance * 13)), score, risk: score === null ? 'unknown' : score < 1.7 ? 'low' : score < 2.4 ? 'medium' : 'high', light, support: support + second };
}
function buildRoutes(origin, end) {
    if (sameNode(origin, end)) return [];
    const count = origin[0] !== end[0] ? GRID_Y.length : GRID_X.length;
    const candidates = [];
    for (let i = 0; i < count; i++) {
        const nodes = makePath(origin, end, i);
        if (!candidates.some(path => JSON.stringify(path) === JSON.stringify(nodes))) candidates.push(nodes);
    }
    return candidates.slice(0, 3).map(describeRoute);
}
getElement('destinationSearch').addEventListener('input', searchDestinations);
getElement('originSelect').addEventListener('change', resetRoutes);
getElement('routeForm').addEventListener('submit', event => {
    event.preventDefault();
    if (activeRoute) { setText('routeStatus', 'Finaliza el recorrido actual antes de planificar otro.'); return; }
    const origin = findPlace(getElement('originSelect').value);
    if (!origin || !destination) { setText('routeStatus', 'Selecciona el origen y un destino de la lista.'); return; }
    if (origin.id === destination.id) { setText('routeStatus', 'El origen y el destino deben ser diferentes.'); return; }
    routes = buildRoutes(origin.node, destination.node);
    selectedRoute = null;
    if (!routes.length) { setText('routeStatus', 'No hay alternativas para estos puntos.'); return; }
    setText('routeStatus', routes.length + ' alternativas encontradas.');
    setHidden('routeResults', false);
    setHidden('routeSummary', true);
    getElement('startRoute').disabled = true;
    renderRoutes();
});

// 5. COMPARISON AND ROUTE DETAILS (US-11 TO US-15, US-18)
function getBestRoute(priority) {
    const key = priority === 'risk' ? 'score' : priority;
    const comparable = routes.filter(route => route[key] !== null);
    return comparable.slice().sort((a, b) => a[key] - b[key])[0];
}
function routeMetrics(route) {
    return formatTime(route.time) + ' · ' + formatDistance(route.distance) + ' · Iluminación: ' + (route.light === null ? 'sin datos suficientes' : route.light + '% de tramos con nivel alto') + ' · ' + route.support + ' punto(s) de apoyo.';
}
function drawRoutes(list) {
    const layer = getElement('routeLayer');
    layer.replaceChildren();
    const ordered = list.slice().sort((a, b) => Number(a === selectedRoute || a === activeRoute) - Number(b === selectedRoute || b === activeRoute));
    ordered.forEach(route => {
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
        line.setAttribute('points', route.nodes.map(node => GRID_X[node[0]] + ',' + GRID_Y[node[1]]).join(' '));
        line.setAttribute('stroke', route === selectedRoute || route === activeRoute ? '#2563eb' : '#94a3b8');
        line.setAttribute('stroke-width', route === selectedRoute || route === activeRoute ? '8' : '4');
        line.setAttribute('stroke-opacity', '0.9');
        layer.append(line);
    });
}
function renderRoutes() {
    const list = getElement('routeList');
    list.replaceChildren();
    const safest = getBestRoute('risk');
    const preferred = getBestRoute(getElement('routePriority').value);
    routes.forEach(route => {
        const card = makeElement('article', undefined, 'route-card');
        if (route === selectedRoute) card.classList.add('selected-route');
        card.append(makeElement('h4', route.name + (route === preferred ? ' · Recomendada' : '')));
        card.append(makeElement('span', riskLabels[route.risk], 'risk-tag ' + route.risk));
        card.append(makeElement('p', routeMetrics(route)));
        if (route === safest) card.append(makeElement('p', 'Menor riesgo estimado entre alternativas con información suficiente. Se consideran los tramos y la iluminación.', 'small-text'));
        const button = makeElement('button', route === selectedRoute ? 'Seleccionada' : 'Elegir ruta', 'action-button secondary-button');
        button.type = 'button';
        button.setAttribute('aria-pressed', String(route === selectedRoute));
        button.disabled = Boolean(activeRoute);
        button.addEventListener('click', () => { if (activeRoute) return; selectedRoute = route; getElement('startRoute').disabled = false; renderRoutes(); });
        card.append(button);
        list.append(card);
    });
    if (!safest && routes.length) setText('routeStatus', 'No hay información suficiente para recomendar por seguridad.');
    if (!activeRoute) drawRoutes(routes);
    if (!getElement('comparisonPanel').hidden) renderComparison();
}
function renderComparison() {
    const head = makeElement('tr');
    head.append(makeElement('th', 'Indicador'));
    routes.forEach(route => head.append(makeElement('th', route.name)));
    getElement('comparisonHead').replaceChildren(head);
    const body = getElement('comparisonBody');
    body.replaceChildren();
    const indicators = [ ['Riesgo', route => riskLabels[route.risk]], ['Tiempo', route => formatTime(route.time)], ['Distancia', route => formatDistance(route.distance)], ['Iluminación', route => route.light === null ? 'Sin datos suficientes' : route.light + '%'], ['Puntos de apoyo', route => route.support] ];
    indicators.forEach(([label, value]) => {
        const row = makeElement('tr');
        row.append(makeElement('th', label));
        routes.forEach(route => row.append(makeElement('td', value(route))));
        body.append(row);
    });
}
getElement('routePriority').addEventListener('change', () => { if (routes.length) renderRoutes(); });
getElement('compareRoutes').addEventListener('click', () => { renderComparison(); setHidden('comparisonPanel', false); getElement('compareRoutes').setAttribute('aria-expanded', 'true'); goTo('comparisonPanel'); });
getElement('closeComparison').addEventListener('click', () => { setHidden('comparisonPanel', true); getElement('compareRoutes').setAttribute('aria-expanded', 'false'); });

// 6. NAVIGATION (US-41, US-42, US-43, US-50, US-58)
function updateNavigation() {
    if (!activeRoute) return;
    const progress = Math.round(routeStep / (activeRoute.nodes.length - 1) * 100);
    getElement('routeProgress').value = progress;
    setText('navigationTitle', activeRoute.name + ' hacia ' + destination.name);
    setText('navigationStatus', progress === 100 ? 'Llegaste al destino del recorrido de ejemplo.' : 'Tramo ' + (routeStep + 1) + ' de ' + (activeRoute.nodes.length - 1) + ' · ' + progress + '% recorrido.');
    setText('navigationMetrics', 'Restante: ' + formatDistance(activeRoute.distance * (1 - progress / 100)) + ' · ' + formatTime(Math.round(activeRoute.time * (1 - progress / 100))) + '.');
    getElement('advanceRoute').disabled = progress === 100 || needsRecalculation;
    getElement('recalculateRoute').disabled = !needsRecalculation;
    setHidden('continueRoute', !routeRiskWarning);
    drawRoutes([activeRoute]);
    showPosition();
}
getElement('startRoute').addEventListener('click', () => {
    if (!selectedRoute || activeRoute) return;
    activeRoute = selectedRoute;
    routeStep = 0;
    totalDistance = 0;
    needsRecalculation = false;
    blockedNode = null;
    routeRiskWarning = false;
    position = activeRoute.nodes[0];
    setText('navigationWarning', '');
    setHidden('navigationPanel', false);
    setHidden('routeSummary', true);
    getElement('startRoute').disabled = true;
    getElement('originSelect').disabled = true;
    getElement('destinationSearch').disabled = true;
    renderRoutes();
    updateNavigation();
    renderAlerts();
    goTo('navigationPanel');
});
getElement('advanceRoute').addEventListener('click', () => {
    if (!activeRoute || needsRecalculation || routeStep >= activeRoute.nodes.length - 1) return;
    const old = activeRoute.nodes[routeStep];
    routeStep++;
    position = activeRoute.nodes[routeStep];
    totalDistance += old[0] === position[0] ? .24 : .32;
    updateNavigation();
    if (routeStep === 1 && !sameNode(position, destination.node)) refreshAlerts();
    renderAlerts();
});
getElement('showPositionOptions').addEventListener('click', () => { setHidden('positionOptions', !getElement('positionOptions').hidden); });
getElement('updatePosition').addEventListener('click', () => {
    if (!activeRoute) return;
    routeRiskWarning = false;
    const place = findPlace(getElement('positionSelect').value);
    if (!place) return;
    position = place.node;
    const index = activeRoute.nodes.findIndex(node => sameNode(node, position));
    if (index === -1) { needsRecalculation = true; setText('navigationWarning', 'Te alejaste de la ruta prevista. Puedes recalcular desde tu posición.'); }
    else { routeStep = index; needsRecalculation = false; setText('navigationWarning', 'Posición actualizada sobre el recorrido.'); }
    updateNavigation();
    renderAlerts();
});
getElement('recalculateRoute').addEventListener('click', () => {
    if (!activeRoute || !position || !needsRecalculation) return;
    const options = buildRoutes(position, destination.node);
    if (!options.length) { setText('navigationWarning', 'No hay una alternativa desde esta posición. Puedes finalizar o revisar tu ubicación.'); return; }
    const different = options.filter(route => JSON.stringify(route.nodes) !== JSON.stringify(activeRoute.nodes.slice(routeStep)) && (!blockedNode || !route.nodes.slice(1).some(node => sameNode(node, blockedNode))));
    if (!different.length) { setText('navigationWarning', 'No hay una alternativa distinta disponible.'); return; }
    activeRoute = different.sort((a, b) => (a.score ?? 99) - (b.score ?? 99))[0];
    selectedRoute = activeRoute;
    routeStep = 0;
    needsRecalculation = false;
    blockedNode = null;
    routeRiskWarning = false;
    setText('navigationWarning', 'Ruta recalculada desde tu posición. Revisa los nuevos indicadores.');
    updateNavigation();
});
getElement('continueRoute').addEventListener('click', () => {
    if (!activeRoute || !routeRiskWarning) return;
    needsRecalculation = false;
    blockedNode = null;
    routeRiskWarning = false;
    setText('navigationWarning', 'Se conserva la ruta elegida. Revisa la información disponible.');
    updateNavigation();
});
getElement('finishRoute').addEventListener('click', () => { if (activeRoute) openDialog('finishDialog'); });
getElement('confirmFinish').addEventListener('click', () => {
    if (!activeRoute) return;
    setText('routeSummary', 'Recorrido finalizado hacia ' + destination.name + ' · Distancia recorrida: ' + formatDistance(totalDistance) + '. Seguimiento detenido.');
    setHidden('routeSummary', false);
    activeRoute = null;
    position = null;
    needsRecalculation = false;
    setHidden('navigationPanel', true);
    setHidden('positionOptions', true);
    getElement('originSelect').disabled = false;
    getElement('destinationSearch').disabled = false;
    getElement('finishDialog').close();
    resetRoutes();
    showPosition();
    renderAlerts();
    goTo('routeSummary');
});

// 7. ALERTS (US-21, US-22, US-23, US-24)
function renderAlerts() {
    const list = getElement('alertList');
    list.replaceChildren();
    renderHeat();
    const nearby = getElement('nearbyOnly').checked;
    const reference = position || (selectedZone && selectedZone.node) || [0, 0];
    const visible = alerts.filter(alert => !nearby || nodeDistance(alert.node, reference) <= 1);
    if (!visible.length) list.append(makeElement('p', 'No hay alertas recientes para esta zona.', 'small-text'));
    visible.forEach(alert => {
        const card = makeElement('details', undefined, 'alert-card');
        const place = findPlace(alert.place);
        card.append(makeElement('summary', alert.title + ' · ' + (place ? place.name : 'Tramo del recorrido')));
        card.append(makeElement('p', alert.detail || 'El detalle de este aviso ya no está disponible.'));
        card.append(makeElement('p', dateLabel(alert.age), 'small-text'));
        list.append(card);
    });
}
function refreshAlerts() {
    alertSequence++;
    if (alertSequence % 3 === 0) { alerts = []; setText('alertStatus', 'No hay nuevos avisos.'); renderAlerts(); return; }
    alerts = initialAlerts.slice();
    if (activeRoute) {
        const node = activeRoute.nodes[Math.min(routeStep + 1, activeRoute.nodes.length - 1)];
        const target = alertSequence % 2 ? node : [0, 2];
        const alert = { id: 'new-' + alertSequence, title: 'Nuevo aviso de iluminación', detail: 'Se registró un aviso de iluminación reducida en este tramo.', age: 0, node: target };
        alerts.unshift(alert);
        const near = nodeDistance(target, position) <= 1;
        const onRoute = activeRoute.nodes.slice(routeStep).some(point => sameNode(point, target));
        if (near) setText('alertStatus', 'Nuevo aviso cercano a tu posición: iluminación reducida.');
        else setText('alertStatus', 'No se detectaron avisos nuevos cerca de tu posición.');
        if (onRoute) { routeRiskWarning = true; blockedNode = sameNode(target, destination.node) ? null : target; needsRecalculation = true; setText('navigationWarning', 'Un aviso nuevo afecta tu ruta. Puedes revisar una alternativa; no se cambiará sin tu decisión.'); updateNavigation(); }
    } else setText('alertStatus', 'Lista de alertas actualizada.');
    renderAlerts();
}
getElement('nearbyOnly').addEventListener('change', renderAlerts);
getElement('refreshAlerts').addEventListener('click', refreshAlerts);

// 8. REPORTS (US-26, US-27, US-57)
function renderReports() {
    const list = getElement('reportHistory');
    list.replaceChildren();
    if (!reports.length && !errorReports.length) list.append(makeElement('li', 'Aún no hay registros.'));
    reports.forEach(report => list.append(makeElement('li', report.code + ' · ' + report.type + ' · ' + report.place + ' · ' + report.description)));
    errorReports.forEach(report => list.append(makeElement('li', report.code + ' · Aviso de ' + report.type + ' · ' + report.place + ' · Pendiente de revisión')));
}
getElement('reportForm').addEventListener('submit', event => {
    event.preventDefault();
    const description = getElement('incidentDescription').value.trim();
    const place = findPlace(getElement('incidentLocation').value);
    if (!place || !getElement('incidentType').value || description.length < 10) { setText('reportStatus', 'Completa el tipo, ubicación y una descripción de al menos 10 caracteres.'); return; }
    reportDraft = { type: getElement('incidentType').value, place: place.name, description };
    setText('reportPreview', reportDraft.type + ' · ' + reportDraft.place + ' — ' + reportDraft.description);
    setHidden('reportForm', true);
    setHidden('reportReview', false);
    setText('reportStatus', 'Borrador listo para revisar.');
});
getElement('editReport').addEventListener('click', () => { setHidden('reportForm', false); setHidden('reportReview', true); setText('reportStatus', 'Puedes corregir tu borrador.'); });
getElement('sendReport').addEventListener('click', () => {
    if (!reportDraft) return;
    const code = 'SR-' + String(reports.length + 1).padStart(3, '0');
    reports.push({ ...reportDraft, code });
    reportDraft = null;
    setHidden('reportReview', true);
    setHidden('newReport', false);
    setText('reportStatus', 'Reporte registrado en esta visita · ' + code + '. No se ha publicado en un servidor.');
    renderReports();
});
getElement('newReport').addEventListener('click', () => { getElement('reportForm').reset(); setHidden('reportForm', false); setHidden('newReport', true); setText('reportStatus', ''); });
getElement('errorForm').addEventListener('submit', event => {
    event.preventDefault();
    const place = findPlace(getElement('errorZone').value);
    const type = getElement('errorType').value;
    const description = getElement('errorDescription').value.trim();
    if (!place || !type || description.length < 10) { setText('errorStatus', 'Completa la zona, tipo y descripción.'); return; }
    const code = 'AV-' + String(errorReports.length + 1).padStart(3, '0');
    errorReports.push({ place: place.name, type, description, code });
    setText('errorStatus', 'Aviso registrado localmente · ' + code + '. Pendiente de revisión. La clasificación no cambia.');
    getElement('errorForm').reset();
    renderReports();
});

// 9. PROFILE AND SOS (US-51; SUPPORT US-39, US-52, US-53)
function updateSos() {
    setText('sosRecipients', profile.contact ? 'Contacto elegido: ' + profile.contact + ' (alias ficticio).' : 'No hay contactos elegidos. Puedes configurar uno en tu perfil.');
    setText('sosPosition', position ? 'Información prevista: posición de ejemplo en el mapa.' : 'No hay una posición disponible para compartir.');
    setText('sosResult', '');
    getElement('confirmSos').disabled = false;
}
getElement('confirmSos').addEventListener('click', () => {
    setText('sosResult', 'Llamada al 105: acción de demostración, no realizada. Aviso: ' + (profile.contact && position ? 'preparado para el contacto de ejemplo; no enviado.' : 'no preparado, falta contacto o posición.') + ' No se contactó con nadie.');
    getElement('confirmSos').disabled = true;
});
getElement('accountForm').addEventListener('submit', event => {
    event.preventDefault();
    const alias = getElement('accountAlias').value.trim();
    const code = getElement('accountCode').value;
    const action = getElement('accountAction').value;
    const account = localAccounts.find(item => item.alias.toLowerCase() === alias.toLowerCase());
    if (!alias || code.length < 4) { setText('accountStatus', 'Completa el alias y el código.'); return; }
    if (action === 'register') {
        if (account) { setText('accountStatus', 'Ese alias ya existe en esta visita.'); return; }
        localAccounts.push({ alias, code });
        setText('accountStatus', 'Perfil creado. Ya puedes iniciar sesión.');
        getElement('accountAction').value = 'login';
    } else if (action === 'recover') {
        // Local fixture only; no email delivery or remote account recovery.
        if (account) account.code = code;
        setText('accountStatus', 'Solicitud procesada localmente. No se envía correo.');
        getElement('accountAction').value = 'login';
    } else {
        if (!account || account.code !== code) { setText('accountStatus', 'Alias o código incorrecto.'); return; }
        localAccount = account;
        profile.name = account.alias;
        getElement('profileName').value = profile.name;
        setText('accountStatus', 'Sesión local iniciada.');
    }
    getElement('accountCode').value = '';
});
getElement('profileForm').addEventListener('submit', event => {
    event.preventDefault();
    profile.name = getElement('profileName').value.trim();
    profile.contact = getElement('contactName').value.trim();
    locationAllowed = getElement('allowLocation').checked;
    if (!locationAllowed && !activeRoute) { position = null; showPosition(); }
    setText('profileStatus', 'Perfil local actualizado.');
});
getElement('clearProfile').addEventListener('click', () => {
    profile = { name: '', contact: '' };
    localAccount = null;
    getElement('accountForm').reset();
    setText('accountStatus', 'Sesión local cerrada.');
    locationAllowed = false;
    getElement('profileForm').reset();
    if (!activeRoute) { position = null; showPosition(); }
    setText('profileStatus', 'Perfil local cerrado.');
});

// 10. INITIALIZATION
places.forEach(place => {
    ['originSelect', 'incidentLocation', 'errorZone', 'positionSelect'].forEach(id => addOption(getElement(id), place.id, place.name + ' · ' + place.address));
});
renderMapPoints();
updateLayers();
renderAlerts();
renderReports();
