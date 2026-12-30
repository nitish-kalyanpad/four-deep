// Things you might want to change.

// The rules adjust themselves to however many of these seats are taken.
// Start alone and pretend players fill in, so you can see how a game works.
export const PRETEND_PLAYERS = ["Bot Rita", "Bot Tim", "Bot Bob"];
export const MAX_PLAYERS = 6;
export const SIPS_PER_GLASS = 10; // how many sips empty a glass on screen
export const MAX_SIPS_PER_ROUND = 5; // no single round can ever hand out more than this
export const WATER_EVERY = 12; // rounds between water rounds (or score rounds, without drinks)

// Phones find each other through a PeerJS broker, then talk directly.
// An empty object uses the free public broker at 0.peerjs.com.
// To use your own: { host: "broker.example.com", port: 443, path: "/", secure: true }
export const PEER_OPTIONS = {};
