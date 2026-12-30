// Things you might want to change.

export const MAX_PLAYERS = 6; // built for four, with room for two latecomers
export const MIN_PLAYERS = 2;
export const SIPS_PER_GLASS = 10; // how many sips empty a glass on screen
export const MAX_SIPS_PER_ROUND = 5; // no single round can ever hand out more than this
export const WATER_EVERY = 12; // rounds between water rounds

// Phones find each other through a PeerJS broker, then talk directly.
// An empty object uses the free public broker at 0.peerjs.com.
// To use your own: { host: "broker.example.com", port: 443, path: "/", secure: true }
export const PEER_OPTIONS = {};
