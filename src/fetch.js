const axios = require('axios');
const { normalizeRecords } = require('./normalize');
const { retry } = require('./retry');

const DEFAULT_URL = 'https://hzd98p8bnb.execute-api.eu-west-1.amazonaws.com/api/gasstations';
const DEFAULT_TIMEOUT_MS = 30000;
const DEFAULT_RETRIES = 2;
const DEFAULT_USER_AGENT =
  'GasolinaRadar-collector (+https://github.com/gasolinaradar/petroprix-collector)';

function resolveLogger(option) {
  return option && typeof option.info === 'function' ? option : console;
}

function resolveHttpClient(option) {
  return option && typeof option.get === 'function' ? option : axios;
}

function resolvePositiveInt(option, fallback) {
  const parsed = Number.parseInt(typeof option === 'function' ? option() : option, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function isRetryable(error) {
  const status = error?.response?.status;
  return !(status >= 400 && status < 500 && status !== 429);
}

function buildHeaders(options, userAgent) {
  const headers = { 'User-Agent': userAgent };
  if (options.authorization) headers.Authorization = options.authorization;
  if (options.apiKey) headers['x-api-key'] = options.apiKey;
  return headers;
}

async function fetchStations(options = {}, { reportProgress = () => {} } = {}) {
  const logger = resolveLogger(options.logger);
  const httpClient = resolveHttpClient(options.httpClient);
  const url = typeof options.url === 'string' && options.url ? options.url : DEFAULT_URL;
  const timeout = resolvePositiveInt(options.timeoutMs, DEFAULT_TIMEOUT_MS);
  const retries = resolvePositiveInt(options.retries, DEFAULT_RETRIES);
  const userAgent =
    typeof options.userAgent === 'string' && options.userAgent ? options.userAgent : DEFAULT_USER_AGENT;

  reportProgress(5, { stage: 'downloading' });

  const response = await retry(
    () =>
      httpClient.get(url, { timeout, headers: buildHeaders(options, userAgent), responseType: 'json' }),
    { retries, logger, shouldRetry: isRetryable },
  );

  reportProgress(70, { stage: 'normalizing' });

  const records = response?.data?.msg?.gasstations;
  if (response?.data?.cod !== 200 || !Array.isArray(records)) {
    throw new Error('Petroprix collector received an unexpected response');
  }

  const stations = normalizeRecords(records);
  if (stations.length === 0) {
    throw new Error('Petroprix collector found no stations');
  }

  logger.info('Fetched Petroprix stations', {
    recordCount: records.length,
    stationCount: stations.length,
  });
  reportProgress(100, { stage: 'completed', stationCount: stations.length });
  return stations;
}

module.exports = { fetchStations, DEFAULT_URL };
