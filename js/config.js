// Where multiplayer connects: the server on Render. When the game is served from your own
// computer or home network (for testing), a server on that same computer is used instead.
const LOCAL = /^(localhost$|127\.|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/;
const CONFIG = {
  server: LOCAL.test(location.hostname) ? `http://${location.hostname}:8080` : 'https://kravix-server.onrender.com',
  // STUN finds a direct route between players. Add a TURN server here for strict networks.
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};
