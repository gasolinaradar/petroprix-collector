# @gasolinaradar/petroprix-collector

Petroprix stations in Spain with gasoline and diesel prices, read from the list that petroprix.com publishes for its own public locator map. The response includes the Ministry station id (`miterdStationId`), which allows an exact match with MITERD.

```js
const { createPetroprixCollector } = require('@gasolinaradar/petroprix-collector');
const stations = await createPetroprixCollector({ logger, authorization, apiKey }).fetch({ reportProgress });
```

Options: `authorization` and `apiKey` (the values the public locator page sends), `url`, `timeoutMs`, `retries`, `userAgent`, `httpClient`, `logger`.

Only public station fields are copied. See LEGAL.md.
