import { getRandomValues } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const root = join(import.meta.dirname, "..");
export const decksDir = join(root, "decks");
export const schemaPath = join(root, "schema", "deck.schema.json");

export type Colour = "black" | "white";

export const colours: readonly Colour[] = ["black", "white"];

export interface CardImage {
  file: string;
  alt: string;
}

export interface Card {
  id: string;
  text?: string;
  image?: CardImage;
  pick?: 1 | 2 | 3;
  draw?: 0 | 1 | 2;
  retired?: true;
}

export interface Deck {
  id: string;
  name: string;
  type: "base" | "expansion";
  black: Card[];
  white: Card[];
}

export interface DeckFile {
  name: string;
  json: unknown;
  error?: string;
}

const idAlphabet = "0123456789abcdefghjkmnpqrstvwxyz";

export function generateId(taken: Set<string>): string {
  for (;;) {
    const id = Array.from(getRandomValues(new Uint8Array(8)), (byte) => idAlphabet[byte % idAlphabet.length]).join("");
    if (!taken.has(id)) {
      taken.add(id);
      return id;
    }
  }
}

export function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8"));
}

export function readDeckFiles(): DeckFile[] {
  const names = existsSync(decksDir)
    ? readdirSync(decksDir).filter((name) => name.endsWith(".json")).sort()
    : [];
  return names.map((name) => {
    try {
      return { name, json: readJson(join(decksDir, name)) };
    } catch (error) {
      return { name, json: undefined, error: (error as Error).message };
    }
  });
}

export function cardIdsIn(json: unknown): string[] {
  return colours.flatMap((colour) => {
    const cards = (json as Partial<Record<Colour, unknown>> | undefined)?.[colour];
    return Array.isArray(cards)
      ? cards.flatMap((card) => typeof card?.id === "string" ? [card.id] : [])
      : [];
  });
}
