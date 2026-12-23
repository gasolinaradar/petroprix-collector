const { test } = require('node:test');
const assert = require('node:assert');
const { createPetroprixCollector } = require('../src');

const silentLogger = { info() {}, warn() {}, error() {} };

const records = [
  {
    gId: 1,
    nombre: 'Martos',
    direccion: 'C/ Linares 11',
    cp: '23600',
    localidad: 'Martos',
    provincia: 'Jaén',
    lat: 37.7095665,
    lon: -3.96912,
    p_diesel: '1.499',
    p_gasolina: '1.389',
    p_adblue: '0.0',
    tel: 953900009,
    url_web: '/petroprix-martos',
    ideess_ministerio: '12792',
    privada: '0',
    fecha_u: '2026-12-20T09:34:46Z',
    user: 'internal-user',
    pass: 'internal-pass',
    ip: '10.0.0.1',
    total_efectivo: 1000,
  },
  { gId: 2, nombre: 'Privada', lat: 40, lon: -3, privada: '1', p_diesel: '1.5' },
  { gId: 3, nombre: 'Sin coordenadas', privada: '0' },
  { gId: 4, nombre: 'Adblue', lat: 41, lon: 2, privada: '0', p_adblue: '1.2', p_diesel: '0', ideess_ministerio: '0' },
];

function createClient() {
  return { get: async () => ({ data: { cod: 200, msg: { gasstations: records, info_petroprix: {} } } }) };
}

test('normalizes public stations and drops private ones', async () => {
  const stations = await createPetroprixCollector({ httpClient: createClient(), logger: silentLogger }).fetch();

  assert.equal(stations.length, 2);
  const [first, second] = stations;

  assert.equal(first.source, 'petroprix');
  assert.equal(first.country, 'ES');
  assert.equal(first.sourceStationId, '1');
  assert.equal(first.name, 'Petroprix Martos');
  assert.equal(first.miterdStationId, '12792');
  assert.equal(first.website, 'https://petroprix.com/petroprix-martos');
  assert.deepEqual(first.prices, { gasolina95e5: 1.389, gasoleoa: 1.499 });
  assert.deepEqual(first.location.coordinates, [-3.96912, 37.7095665]);
  assert.equal(first.lastUpdated.toISOString(), '2026-12-20T09:34:46.000Z');

  assert.deepEqual(second.services, ['adblue']);
  assert.equal(second.prices, undefined);
  assert.equal(second.miterdStationId, undefined);
});

test('never copies internal fields of the upstream payload', async () => {
  const stations = await createPetroprixCollector({ httpClient: createClient(), logger: silentLogger }).fetch();
  const serialized = JSON.stringify(stations);
  for (const secret of ['internal-user', 'internal-pass', '10.0.0.1', 'total_efectivo']) {
    assert.equal(serialized.includes(secret), false);
  }
});

test('rejects an unexpected response', async () => {
  const httpClient = { get: async () => ({ data: { message: 'Forbidden' } }) };
  await assert.rejects(createPetroprixCollector({ httpClient, logger: silentLogger, retries: 1 }).fetch());
});

test('sends the configured headers and exposes the collector contract', async () => {
  let sent;
  const httpClient = {
    get: async (_url, config) => {
      sent = config.headers;
      return { data: { cod: 200, msg: { gasstations: records } } };
    },
  };
  const collector = createPetroprixCollector({
    httpClient,
    logger: silentLogger,
    authorization: 'token-a',
    apiKey: 'key-b',
  });
  assert.equal(collector.name, 'petroprix');
  assert.equal(collector.country, 'ES');
  await collector.fetch();
  assert.equal(sent.Authorization, 'token-a');
  assert.equal(sent['x-api-key'], 'key-b');
});
