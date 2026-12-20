// Where multiplayer connects. Change `server` to your Render address once it is deployed.
// When the game is opened from a computer on your own network (to try it on a phone),
// the server is looked for on that same computer.
const HOME_NETWORK = /^(127\.|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/;
const CONFIG = {
  server: HOME_NETWORK.test(location.hostname) ? `http://${location.hostname}:8080` : 'http://localhost:8080',
  // STUN finds a direct route between players. Add a TURN server here for strict networks.
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};
