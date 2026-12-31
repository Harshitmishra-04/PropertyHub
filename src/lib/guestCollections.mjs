const guestKeys = Object.freeze({
  favorites: "ph:guest:favorites",
  comparisons: "ph:guest:comparisons",
  recentlyViewed: "ph:guest:recentlyViewed",
});

export function readGuestCollection(storage, collection) {
  const raw = storage.getItem(guestKeys[collection]);
  if (!raw) return [];
  try {
    const ids = JSON.parse(raw);
    return Array.isArray(ids) && ids.every((id) => typeof id === "string") ? ids : [];
  } catch {
    return [];
  }
}

export function writeGuestCollection(storage, collection, ids) {
  if (!ids.every((id) => typeof id === "string")) throw new TypeError("Guest collection IDs must be strings");
  storage.setItem(guestKeys[collection], JSON.stringify([...new Set(ids)]));
}

export function guestCollectionKey(collection) {
  return guestKeys[collection];
}
