// Sin API_KEY acá a propósito: el backend expone las lecturas
// (GET /reports/nearby, GET /reports/:id, el socket de suscripción) sin
// auth precisamente para que el sitio no tenga que incrustar en el bundle
// del navegador una key que también autoriza crear reportes y votar.
export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export const GOOGLE_MAPS_API_KEY: string =
  import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '';
