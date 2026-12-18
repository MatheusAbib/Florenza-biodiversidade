import Dexie, { type Table } from 'dexie'
import type { BotanicalProfile } from '../types/botanical'

class BotanicalDatabase extends Dexie {
  profiles!: Table<BotanicalProfile, string>

  constructor() {
    super('dama-da-noite-botanical')

    this.version(1).stores({
      profiles: 'scientificName, updatedAt'
    })
  }
}

const database = new BotanicalDatabase()
const cacheDuration = 7 * 24 * 60 * 60 * 1000

export async function getCachedProfile(name: string) {
  try {
    const profile = await database.profiles.get(name)

    if (profile && Date.now() - profile.updatedAt < cacheDuration) {
      return profile
    }
  } catch {
    return undefined
  }

  return undefined
}

export async function cacheProfile(profile: BotanicalProfile) {
  try {
    await database.profiles.put(profile)
  } catch {
    return
  }
}