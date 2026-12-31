export type GuestCollection = "favorites" | "comparisons" | "recentlyViewed";
export function readGuestCollection(storage: Pick<Storage, "getItem">, collection: GuestCollection): string[];
export function writeGuestCollection(storage: Pick<Storage, "setItem">, collection: GuestCollection, ids: string[]): void;
export function guestCollectionKey(collection: GuestCollection): string;
