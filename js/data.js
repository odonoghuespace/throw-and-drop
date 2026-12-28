// Worlds, familiar objects and options. GM in m^3/s^2, radii in metres.
const G = 6.67430e-11;   // CODATA 2018: turns the masses in JPL's planet table into GM

// src: jplp = JPL SSD planetary physical parameters (mass, equatorial or mean radius); jpls = JPL planetary satellite
// physical parameters (GM, mean radius); sbdb = JPL Small-Body Database; iau = IAU 2015 nominal solar values.
// surface: rock (solid ground), gas (no surface: the 1-bar level is used), star (the visible surface)
function w(key, name, GM, Rkm, colour, group, src, rkind, surface = 'rock', parent = '') {
  return { key, name, GM, R: Rkm * 1000, colour, group, src, rkind, surface, parent };
}

export const WORLDS = [
  w('sun', 'Sun', 1.3271244e20, 695700, '#ffcc33', 'star', 'iau', 'nominal', 'star'),
  w('mercury', 'Mercury', G * 0.330103e24, 2440.53, '#a3a3a3', 'planet', 'jplp', 'equatorial'),
  w('venus', 'Venus', G * 4.86731e24, 6051.8, '#e8c547', 'planet', 'jplp', 'equatorial'),
  w('earth', 'Earth', G * 5.97217e24, 6378.1366, '#3399ff', 'planet', 'jplp', 'equatorial'),
  w('moon', 'Moon', 4902.800e9, 1737.4, '#dcdcdc', 'moon', 'jpls', 'mean', 'rock', 'Earth'),
  w('mars', 'Mars', G * 0.641691e24, 3396.19, '#e0453a', 'planet', 'jplp', 'equatorial'),
  w('phobos', 'Phobos', 0.0007087e9, 11.08, '#a08a76', 'moon', 'jpls', 'mean', 'rock', 'Mars'),
  w('deimos', 'Deimos', 0.0000962e9, 6.2, '#b9a68e', 'moon', 'jpls', 'mean', 'rock', 'Mars'),
  w('ceres', 'Ceres', 62.6284e9, 939.4 / 2, '#b8b0a6', 'small', 'sbdb', 'mean'),
  w('vesta', 'Vesta', 17.2882844e9, 522.77 / 2, '#c2b6a8', 'small', 'sbdb', 'mean'),
  w('jupiter', 'Jupiter', G * 1898.125e24, 71492, '#e2a86b', 'planet', 'jplp', 'equatorial', 'gas'),
  w('io', 'Io', 5959.91547e9, 1821.49, '#f2e35b', 'moon', 'jpls', 'mean', 'rock', 'Jupiter'),
  w('europa', 'Europa', 3202.71210e9, 1560.80, '#d6c29c', 'moon', 'jpls', 'mean', 'rock', 'Jupiter'),
  w('ganymede', 'Ganymede', 9887.83275e9, 2631.20, '#b3a898', 'moon', 'jpls', 'mean', 'rock', 'Jupiter'),
  w('callisto', 'Callisto', 7179.28340e9, 2410.30, '#8f8476', 'moon', 'jpls', 'mean', 'rock', 'Jupiter'),
  w('saturn', 'Saturn', G * 568.317e24, 60268, '#f0c75e', 'planet', 'jplp', 'equatorial', 'gas'),
  w('mimas', 'Mimas', 2.50349e9, 198.20, '#c8c8c8', 'moon', 'jpls', 'mean', 'rock', 'Saturn'),
  w('enceladus', 'Enceladus', 7.21037e9, 252.10, '#eaf6ff', 'moon', 'jpls', 'mean', 'rock', 'Saturn'),
  w('titan', 'Titan', 8978.13710e9, 2574.76, '#e8a64b', 'moon', 'jpls', 'mean', 'rock', 'Saturn'),
  w('uranus', 'Uranus', G * 86.8099e24, 25559, '#8fe3f0', 'planet', 'jplp', 'equatorial', 'gas'),
  w('miranda', 'Miranda', 4.3e9, 235.8, '#b5bcc4', 'moon', 'jpls', 'mean', 'rock', 'Uranus'),
  w('neptune', 'Neptune', G * 102.4092e24, 24764, '#6f7bff', 'planet', 'jplp', 'equatorial', 'gas'),
  w('triton', 'Triton', 1428.49546e9, 1352.60, '#e3c9c0', 'moon', 'jpls', 'mean', 'rock', 'Neptune'),
  w('pluto', 'Pluto', G * 13024.6e18, 1188.3, '#cbb59a', 'small', 'jplp', 'mean'),
  w('charon', 'Charon', 106.1e9, 606.0, '#9a9488', 'moon', 'jpls', 'mean', 'rock', 'Pluto'),
  w('bennu', 'Bennu', 4.8904, 0.48444 / 2, '#8a8580', 'small', 'sbdb', 'mean'),
];
export const BY_KEY = Object.fromEntries(WORLDS.map(x => [x.key, x]));

export const PRESETS = [
  { id: 'start', label: 'Planets, Moon and Pluto', keys: ['mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'] },
  { id: 'planets', label: 'Planets', keys: ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'] },
  { id: 'moons', label: 'Moons', keys: ['moon', 'phobos', 'deimos', 'io', 'europa', 'ganymede', 'callisto', 'mimas', 'enceladus', 'titan', 'miranda', 'triton', 'charon'] },
  { id: 'small', label: 'Small worlds', keys: ['phobos', 'deimos', 'ceres', 'vesta', 'mimas', 'enceladus', 'miranda', 'pluto', 'charon', 'bennu'] },
  { id: 'all', label: 'All 26', keys: WORLDS.map(x => x.key) },
];

export const GROUPS = [
  { id: 'star', label: 'Star' }, { id: 'planet', label: 'Planets' }, { id: 'moon', label: 'Moons' }, { id: 'small', label: 'Dwarf planets and asteroids' },
];

// Throw: familiar objects along the ground, x = distance of the object's left end from the throw (m).
// Placed so the ten starting throws (the planets, the Moon and Pluto at 72 km/h, 45 degrees, no air) clear them.
export const THROW_OBJECTS = [
  { shape: 'person', x: -1.0 }, { shape: 'car', x: 4 }, { shape: 'bus', x: 18 }, { shape: 'b737', x: 50 },
  { shape: 'pisa', x: 118 }, { shape: 'pyramid', x: 270 }, { shape: 'eiffel', x: 700 }, { shape: 'burj', x: 1600 },
  { shape: 'goldengate', x: 2400 },
];

// Drop heights (m) and the object each one is dropped from
export const DROP_HEIGHTS = [
  { h: 1.75, shape: 'person', label: 'Head height', short: '1.75 m' },
  { h: 10, shape: 'diving', label: 'Diving platform', short: '10 m' },
  { h: 56, shape: 'pisa', label: 'Leaning Tower of Pisa', short: '56 m', def: true },
  { h: 96, shape: 'bigben', label: 'Big Ben', short: '96 m' },
  { h: 138.5, shape: 'pyramid', label: 'Great Pyramid', short: '139 m' },
  { h: 330, shape: 'eiffel', label: 'Eiffel Tower', short: '330 m' },
  { h: 828, shape: 'burj', label: 'Burj Khalifa', short: '828 m' },
];
