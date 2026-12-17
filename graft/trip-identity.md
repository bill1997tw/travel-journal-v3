# trip-identity.js

- normalizeId · function · L12-L14 — function normalizeId(value)
- getCloudTripId · function · L16-L18 — function getCloudTripId(trip)
- getClientTripUuid · function · L20-L22 — function getClientTripUuid(trip)
- isCloudBackedTrip · function · L24-L26 — function isCloudBackedTrip(trip)
- createClientTripUuid · function · L28-L36 — function createClientTripUuid(randomUuid)
- ensureClientTripUuid · function · L38-L48 — function ensureClientTripUuid(trip, options = {})
- findLocalTripsByCloudId · function · L50-L54 — function findLocalTripsByCloudId(trips, cloudTripId)
- findLocalTripByCloudId · function · L56-L58 — function findLocalTripByCloudId(trips, cloudTripId)
- ensureSingleLocalWorkingCopy · function · L60-L72 — function ensureSingleLocalWorkingCopy(trips, cloudTripId)
- diagnoseDuplicateCloudTrips · function · L74-L129 — function diagnoseDuplicateCloudTrips(trips, options = {})
- promotionSourceKey · function · L131-L134 — function promotionSourceKey(trip, options = {})
