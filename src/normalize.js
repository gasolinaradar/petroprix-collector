const FUEL_PRICE_FIELDS = {
  p_gasolina: 'gasolina95e5',
  p_diesel: 'gasoleoa',
};

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function parsePrice(value) {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function normalizePrices(record) {
  const prices = {};
  for (const [field, key] of Object.entries(FUEL_PRICE_FIELDS)) {
    const price = parsePrice(record[field]);
    if (price !== null) prices[key] = price;
  }
  return Object.keys(prices).length > 0 ? prices : undefined;
}

function normalizeServices(record) {
  return parsePrice(record.p_adblue) !== null ? ['adblue'] : undefined;
}

function normalizeStation(record) {
  const lat = Number(record?.lat);
  const lon = Number(record?.lon);
  if (record?.gId === undefined || record.privada === '1') return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  const updatedAt = Date.parse(record.fecha_u);
  const ministryId = text(String(record.ideess_ministerio ?? ''));

  return {
    source: 'petroprix',
    country: 'ES',
    sourceStationId: String(record.gId),
    name: `Petroprix ${text(record.nombre)}`.trim(),
    address: text(record.direccion),
    municipality: text(record.localidad),
    province: text(record.provincia),
    postalCode: text(record.cp) || undefined,
    phone: record.tel ? String(record.tel) : undefined,
    website: text(record.url_web) ? `https://petroprix.com${text(record.url_web)}` : undefined,
    miterdStationId: ministryId && ministryId !== '0' ? ministryId : undefined,
    services: normalizeServices(record),
    location: { type: 'Point', coordinates: [lon, lat] },
    prices: normalizePrices(record),
    lastUpdated: Number.isFinite(updatedAt) ? new Date(updatedAt) : new Date(),
  };
}

function normalizeRecords(records) {
  const stations = [];
  for (const record of Array.isArray(records) ? records : []) {
    const station = normalizeStation(record);
    if (station) stations.push(station);
  }
  return stations;
}

module.exports = { normalizeStation, normalizeRecords };
