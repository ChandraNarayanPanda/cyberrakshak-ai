import { normalizeIndicator, sameIndicator } from '../engine/indicator'
import { currentOwner } from './auth'
import { readData, updateData, type WatchCategory, type WatchItem, type WatchType } from './storage'

const MAX_ITEMS = 300

export function listWatchlist(): WatchItem[] {
  const owner = currentOwner()
  return readData().watchlist.filter((w) => w.owner === owner).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function addToWatchlist(input: { type: WatchType; category: WatchCategory; value: string; note: string }): WatchItem {
  const value = normalizeIndicator(input.type, input.value)
  if (!value) throw new Error('That does not look like a valid link, phone number, UPI ID or email address.')
  const mine = listWatchlist()
  if (mine.some((w) => w.type === input.type && w.value === value)) throw new Error('This is already on your watchlist.')
  if (mine.length >= MAX_ITEMS) throw new Error('Your watchlist is full. Please remove something first.')
  const item: WatchItem = {
    id: crypto.randomUUID(),
    owner: currentOwner(),
    type: input.type,
    category: input.category,
    value,
    note: input.note.trim().slice(0, 500),
    createdAt: new Date().toISOString(),
  }
  updateData((d) => {
    d.watchlist.push(item)
  })
  return item
}

export function removeFromWatchlist(id: string): void {
  const owner = currentOwner()
  updateData((d) => {
    d.watchlist = d.watchlist.filter((w) => !(w.id === id && w.owner === owner))
  })
}

export const findInWatchlist = (type: WatchType, value: string): WatchItem | null =>
  listWatchlist().find((w) => w.type === type && sameIndicator(type, w.value, value)) ?? null
