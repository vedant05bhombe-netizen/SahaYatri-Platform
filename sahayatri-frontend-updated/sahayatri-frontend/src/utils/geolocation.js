/**
 * Wraps navigator.geolocation.getCurrentPosition in a Promise.
 * Resolves to { latitude, longitude } or null if unavailable/denied.
 */
export const getCurrentCoords = (timeout = 8000) =>
  new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () => resolve(null),
      { timeout, enableHighAccuracy: true }
    );
  });
