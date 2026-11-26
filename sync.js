/* Live family sync through Supabase (table public.kv: key, value, updated_at).
   Exposes the same small db API the page already uses (doc().set, doc().onSnapshot,
   collection().onSnapshot), so the page code doesn't need to know where data lives. */
(function () {
  var URL = 'https://cerzdnvvwipwrdzvyqxx.supabase.co';
  var KEY = 'sb_publishable_m64naiGcd4zLVVWU_41I8Q_o_Gmenud';
  var sb = null, chan = null, listeners = [];

  function client() {
    if (!sb && window.supabase && window.supabase.createClient) sb = window.supabase.createClient(URL, KEY);
    return sb;
  }
  function live() {
    if (chan) return;
    chan = client().channel('kv-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'kv' }, function (p) {
        var row = p.new;
        if (!row || !row.key) return;
        listeners.forEach(function (l) { if (l.match(row.key)) l.update(row); });
      })
      .subscribe();
  }
  function snap(id, value) {
    return { id: id, exists: value !== undefined && value !== null, data: function () { return value; }, metadata: { fromCache: false } };
  }

  var db = {
    doc: function (path) {
      var id = path.split('/').pop();
      return {
        set: async function (obj) {
          var r = await client().from('kv').upsert({ key: path, value: obj, updated_at: new Date().toISOString() });
          if (r.error) throw r.error;
        },
        onSnapshot: function (cb, onErr) {
          client().from('kv').select('value').eq('key', path).maybeSingle().then(function (r) {
            if (r.error) { if (onErr) onErr(r.error); return; }
            cb(snap(id, r.data ? r.data.value : null));
          });
          listeners.push({ match: function (k) { return k === path; }, update: function (row) { cb(snap(id, row.value)); } });
          live();
          return function () {};
        }
      };
    },
    collection: function (name) {
      var pre = name + '/';
      return {
        onSnapshot: function (cb, onErr) {
          var cache = {};
          function emit() {
            var docs = Object.keys(cache).map(function (id) { return snap(id, cache[id]); });
            cb({ empty: docs.length === 0, docs: docs, metadata: { fromCache: false } });
          }
          client().from('kv').select('key,value').like('key', pre + '%').then(function (r) {
            if (r.error) { if (onErr) onErr(r.error); return; }
            r.data.forEach(function (row) { cache[row.key.slice(pre.length)] = row.value; });
            emit();
          });
          listeners.push({ match: function (k) { return k.indexOf(pre) === 0; }, update: function (row) { cache[row.key.slice(pre.length)] = row.value; emit(); } });
          live();
          return function () {};
        }
      };
    }
  };

  window.claude = {
    use: async function (name) {
      if (!client()) return null;
      if (name === 'db') return db;
      if (name === 'user') return { can: async function () { return true; } };
      return null;
    }
  };
})();
