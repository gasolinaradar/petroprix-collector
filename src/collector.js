const { fetchStations } = require('./fetch');

function createPetroprixCollector(options = {}) {
  return {
    name: 'petroprix',
    country: 'ES',
    async fetch(context = {}) {
      const reportProgress =
        typeof context?.reportProgress === 'function' ? context.reportProgress : () => {};
      return fetchStations(options, { reportProgress });
    },
  };
}

module.exports = { createPetroprixCollector };
