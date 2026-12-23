const { createPetroprixCollector } = require('./collector');
const { fetchStations } = require('./fetch');
const { normalizeStation } = require('./normalize');

module.exports = { createPetroprixCollector, fetchStations, normalizeStation };
