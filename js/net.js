// Verbindung zwischen zwei Geräten für das Duell.
// Standard: WebRTC-Datenkanal über PeerJS (der öffentliche PeerJS-Server
// vermittelt nur den Verbindungsaufbau, die Spieldaten laufen direkt).
// Zum Testen in zwei Tabs desselben Browsers: BroadcastChannel (?net=local).
const PREFIX = 'asl-simplelife-duel-';
const peerIdFor = (room) => PREFIX + room.replace(/[^A-Z0-9]/g, '');

let peerLib = null;
function loadPeer() {
  if (peerLib) return peerLib;
  peerLib = new Promise((resolve, reject) => {
    if (window.peerjs && window.peerjs.Peer) { resolve(window.peerjs.Peer); return; }
    const s = document.createElement('script');
    s.src = new URL('../vendor/peerjs/peerjs.min.js', import.meta.url).href;
    s.onload = () => {
      const P = (window.peerjs && window.peerjs.Peer) || window.Peer;
      if (P) resolve(P); else reject(new Error('PeerJS nicht gefunden'));
    };
    s.onerror = () => { peerLib = null; reject(new Error('PeerJS konnte nicht geladen werden')); };
    document.head.appendChild(s);
  });
  return peerLib;
}

// status: 'connecting' | 'waiting' (Gastgeber wartet) | 'connected' | 'offline'
export class Link {
  constructor({ room, role, onMessage, onStatus, local = false }) {
    this.room = room;
    this.role = role; // 'host' | 'guest'
    this.onMessage = onMessage;
    this.onStatus = onStatus;
    this.local = local;
    this.status = 'connecting';
    this.closed = false;
    this.conn = null;
    this.peer = null;
    this.timer = null;
  }

  setStatus(st, info) {
    if (this.status === st && !info) return;
    this.status = st;
    if (this.onStatus) this.onStatus(st, info);
  }

  get connected() { return this.status === 'connected'; }

  start() {
    if (this.local) this.startLocal(); else this.startPeer();
    this.onVis = () => { if (document.visibilityState === 'visible' && !this.connected) this.restart(); };
    document.addEventListener('visibilitychange', this.onVis);
  }

  send(msg) {
    if (this.closed) return false;
    if (this.local) {
      if (!this.bc) return false;
      this.bc.postMessage({ from: this.role, m: msg });
      return this.connected;
    }
    if (!this.conn || !this.conn.open) return false;
    try { this.conn.send(JSON.stringify(msg)); return true; } catch { return false; }
  }

  close() {
    this.closed = true;
    clearTimeout(this.timer);
    clearInterval(this.ping);
    document.removeEventListener('visibilitychange', this.onVis);
    if (this.bc) { this.bc.close(); this.bc = null; }
    try { if (this.conn) this.conn.close(); } catch { /* egal */ }
    try { if (this.peer) this.peer.destroy(); } catch { /* egal */ }
  }

  restart() {
    if (this.closed) return;
    clearTimeout(this.timer);
    if (this.local) return;
    try { if (this.conn) this.conn.close(); } catch { /* egal */ }
    try { if (this.peer) this.peer.destroy(); } catch { /* egal */ }
    this.conn = null;
    this.peer = null;
    this.startPeer();
  }

  retry(ms = 4000) {
    if (this.closed) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.restart(), ms);
  }

  // ------------------------------------------------------------ PeerJS
  async startPeer() {
    this.setStatus('connecting');
    let Peer;
    try { Peer = await loadPeer(); } catch (e) { this.setStatus('offline', e.message); this.retry(8000); return; }
    if (this.closed) return;
    const peer = this.role === 'host' ? new Peer(peerIdFor(this.room), { debug: 0 }) : new Peer({ debug: 0 });
    this.peer = peer;
    peer.on('open', () => {
      if (this.role === 'host') this.setStatus('waiting');
      else this.connectToHost();
    });
    peer.on('connection', (conn) => {
      // Gastgeber: neue Verbindung ersetzt eine alte (z. B. nach Neuladen des Gastes)
      if (this.role !== 'host') { conn.close(); return; }
      if (this.conn && this.conn !== conn) { try { this.conn.close(); } catch { /* egal */ } }
      this.attach(conn);
    });
    peer.on('disconnected', () => { if (!this.closed && !peer.destroyed) { try { peer.reconnect(); } catch { this.retry(); } } });
    peer.on('error', (err) => {
      const type = err && err.type;
      if (type === 'unavailable-id') { this.setStatus('connecting', 'Raum ist noch belegt – neuer Versuch …'); this.retry(5000); return; }
      if (type === 'peer-unavailable') { this.setStatus('connecting', 'Gastgeber noch nicht erreichbar – neuer Versuch …'); this.retry(4000); return; }
      this.setStatus('offline', type || String(err));
      this.retry(5000);
    });
  }

  connectToHost() {
    const conn = this.peer.connect(peerIdFor(this.room), { reliable: true, serialization: 'raw' });
    this.attach(conn);
  }

  attach(conn) {
    this.conn = conn;
    conn.on('open', () => { if (this.conn === conn) this.setStatus('connected'); });
    conn.on('data', (data) => {
      if (this.conn !== conn) return;
      let msg = data;
      if (typeof data === 'string') { try { msg = JSON.parse(data); } catch { return; } }
      this.onMessage(msg);
    });
    const lost = () => {
      if (this.conn !== conn || this.closed) return;
      this.conn = null;
      if (this.role === 'host') this.setStatus(this.peer && !this.peer.destroyed ? 'waiting' : 'offline');
      else { this.setStatus('offline'); this.retry(3000); }
    };
    conn.on('close', lost);
    conn.on('error', lost);
  }

  // ------------------------------------------------------------ BroadcastChannel (Test)
  startLocal() {
    this.bc = new BroadcastChannel(peerIdFor(this.room));
    let last = 0;
    this.bc.onmessage = (e) => {
      const { from, m } = e.data || {};
      if (!m || from === this.role) return;
      last = Date.now();
      if (!this.connected) this.setStatus('connected');
      if (m.t === '_ping') return;
      this.onMessage(m);
    };
    this.setStatus(this.role === 'host' ? 'waiting' : 'connecting');
    const ping = () => {
      if (!this.bc) return;
      this.bc.postMessage({ from: this.role, m: { t: '_ping' } });
      if (this.connected && Date.now() - last > 5000) this.setStatus(this.role === 'host' ? 'waiting' : 'offline');
    };
    ping();
    this.ping = setInterval(ping, 1500);
  }
}
