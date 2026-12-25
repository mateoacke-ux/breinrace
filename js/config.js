// Verbinding. Laat dit zo staan, tenzij je eigen servers gebruikt.
window.BR_CONFIG = {
  peer: {},                                   // leeg = gratis PeerJS-server (telefoon <-> tv rechtstreeks)
  mqtt: ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'], // reserve als rechtstreeks niet lukt
  speed: 1                                    // 1 = normaal tempo
};
