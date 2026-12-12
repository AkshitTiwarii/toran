// Dates checked against published calendars where the sun and moon rule lands a day off.
// Holi 2026: the full moon falls across two evenings and the bonfire is lit on March 3, so the colours are on March 4.
// Lunar New Year 2027 and 2030: the new moon falls within minutes of midnight in Beijing, and the official
// calendar puts the new year on February 6, 2027 and February 3, 2030. The Lantern Festival follows fourteen days later.
export const FIXES = {
  holi: { 2026: '0304' },
  lunar: { 2027: '0206', 2030: '0203' },
  lantern: { 2027: '0220', 2030: '0217' },
};
