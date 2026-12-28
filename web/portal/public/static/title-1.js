// Shows the system name remembered from the last visit while the portal loads.
// It runs before anything is drawn. Browsers keep files here for a year, so
// give this one a new number when it changes. The key and shape are those of
// src/stores/system-config-store.ts.
try {
  const saved = JSON.parse(localStorage.getItem('system-config-storage'))
  const name = saved?.state?.config?.systemName
  if (name) document.title = name
} catch {
  // Nothing usable is stored: the title in the page stays.
}
