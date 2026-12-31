// Things you might want to change.

// The rules adjust themselves to however many of these seats are taken.
// Start alone and pretend players fill in, so you can see how a game works.
export const PRETEND_PLAYERS = ["Bot Rita", "Bot Tim", "Bot Bob"];
export const MAX_PLAYERS = 6;
export const SIPS_PER_GLASS = 10; // how many sips empty a glass on screen
export const MAX_SIPS_PER_ROUND = 5; // no single round can ever hand out more than this
export const WATER_EVERY = 12; // rounds between water rounds (or score rounds, without drinks)

// Phones try two ways to reach the host at once and use whichever answers first.
// 1. Through a public message relay, which works on any network, mobile data
//    included. More than one is listed in case one is down.
export const RELAYS = ["wss://iot.coreflux.cloud/mqtt", "wss://public:public@public.cloud.shiftr.io", "wss://broker.emqx.io:8084/mqtt"];
// 2. Directly, phone to phone, introduced by a PeerJS broker. Mostly same Wi-Fi.
// An empty object uses the free public broker at 0.peerjs.com.
// To use your own: { host: "broker.example.com", port: 443, path: "/", secure: true }
export const PEER_OPTIONS = {};
