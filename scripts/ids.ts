import { cardIdsIn, generateId, readDeckFiles } from "./catalog.ts";

const count = Number(process.argv[2] ?? "1");
const taken = new Set(readDeckFiles().flatMap((file) => cardIdsIn(file.json)));

for (let i = 0; i < count; i++) {
  console.log(generateId(taken));
}
