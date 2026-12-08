/* Lê a ligação ao Supabase do js/config.js, aceite em vários formatos
   (o deste site ou o mesmo ficheiro copiado da app). */
(function () {
  var C = window.WP_CONFIG || window.APP_CONFIG || window.CONFIG || window.SUPABASE_CONFIG || {};
  function primeiro() { for (var i = 0; i < arguments.length; i++) { var v = arguments[i]; if (typeof v === 'string' && v.trim()) return v.trim(); } return ''; }
  var url = primeiro(C.supabaseUrl, C.SUPABASE_URL, C.supabase_url, C.url, C.URL, window.SUPABASE_URL, window.supabaseUrl);
  var key = primeiro(C.supabaseAnonKey, C.SUPABASE_ANON_KEY, C.supabaseKey, C.SUPABASE_KEY, C.anonKey, C.anon_key, C.key, C.KEY, window.SUPABASE_ANON_KEY, window.SUPABASE_KEY, window.supabaseAnonKey, window.supabaseKey);
  url = url.replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
  window.WP_CONFIG = { supabaseUrl: url, supabaseAnonKey: key, _configCarregado: !!(window.WP_CONFIG || window.APP_CONFIG || window.CONFIG || window.SUPABASE_CONFIG || window.SUPABASE_URL || window.supabaseUrl) };
})();
