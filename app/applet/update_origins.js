const fs = require('fs');
let code = fs.readFileSync('src/horizonte/data/originPerks.ts', 'utf8');

const lfStart = code.indexOf('export const LIFEFORM_ORIGIN_CHOICES');
const sp1Start = code.indexOf('export const SPECIES_STAGE1_CHOICES');
const facStart = code.indexOf('export const FACTION_ORIGIN_CHOICES');

let lfPart = code.substring(lfStart, sp1Start);
lfPart = lfPart.replace(/nextNodeId: 'open_3'/g, "nextNodeId: 'open_2'");

let sp1Part = code.substring(sp1Start, facStart);
sp1Part = sp1Part.replace(/nextNodeId: 'open_2'/g, "nextNodeId: 'open_3'");

let facPart = code.substring(facStart);
facPart = facPart.replace(/effects: \{([^}]+)\}\s*\}/g, "effects: {$1},\n        nextNodeId: 'open_4'\n      }");

code = code.substring(0, lfStart) + lfPart + sp1Part + facPart;
fs.writeFileSync('src/horizonte/data/originPerks.ts', code, 'utf8');
console.log('Successfully updated originPerks.ts');
