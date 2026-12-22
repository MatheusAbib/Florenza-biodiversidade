import { resolvePlantNames } from '../botanical/plantNames'
import Dexie, { type Table } from 'dexie'
import type { Discovery } from '../types/discovery'

type StoredPhotograph = {
  bytes: ArrayBuffer
  mimeType: string
}

type StoredDiscovery = Omit<Discovery, 'photograph' | 'additionalPhotographs'> & {
  photograph: Blob | StoredPhotograph
  additionalPhotographs?: (Blob | StoredPhotograph)[]
}

async function encodePhotograph(blob: Blob): Promise<StoredPhotograph> {
  return {
    bytes: await blob.arrayBuffer(),
    mimeType: blob.type || 'image/jpeg'
  }
}

function decodePhotograph(photo: Blob | StoredPhotograph): Blob {
  return photo instanceof Blob
    ? photo
    : new Blob([photo.bytes], { type: photo.mimeType })
}

function decodeDiscovery(discovery: StoredDiscovery): Discovery {
  return {
    ...discovery,
    photograph: decodePhotograph(discovery.photograph),
    additionalPhotographs: discovery.additionalPhotographs?.map(decodePhotograph)
  }
}

class DiscoveriesDatabase extends Dexie {
  discoveries!: Table<StoredDiscovery, string>

  constructor() {
    super('dama-da-noite-discoveries')

    this.version(1).stores({
      discoveries: 'id, scientificName, createdAt, updatedAt, favorite'
    })
  }
}

export const discoveriesDatabase = new DiscoveriesDatabase()

export async function saveDiscovery(
  discovery: Discovery
): Promise<string> {
  const names = resolvePlantNames(
    discovery.scientificName,
    discovery.commonName ? [discovery.commonName] : []
  )

  const photograph = await encodePhotograph(discovery.photograph)
  const additionalPhotographs = discovery.additionalPhotographs
    ? await Promise.all(discovery.additionalPhotographs.map(encodePhotograph))
    : undefined

  return discoveriesDatabase.discoveries.put({
    ...discovery,
    commonName: names.commonName,
    photograph,
    additionalPhotographs
  })
}

export async function getDiscoveries(): Promise<Discovery[]> {
  const discoveries = await discoveriesDatabase.discoveries
    .orderBy('createdAt')
    .reverse()
    .toArray()

  const corrected = discoveries.map(decodeDiscovery).map(discovery => ({
    ...discovery,
    commonName: resolvePlantNames(
      discovery.scientificName,
      discovery.commonName ? [discovery.commonName] : []
    ).commonName
  }))

  const changes = corrected.filter(
    (discovery, index) =>
      discovery.commonName !== discoveries[index]?.commonName
  )

  if (changes.length) {
    await discoveriesDatabase.transaction(
      'rw',
      discoveriesDatabase.discoveries,
      async () => {
        for (const discovery of changes) {
          await discoveriesDatabase.discoveries.update(
            discovery.id,
            { commonName: discovery.commonName }
          )
        }
      }
    )
  }

  return corrected
}

export async function getDiscovery(
  id: string
): Promise<Discovery | undefined> {
  const discovery = await discoveriesDatabase.discoveries.get(id)

  if (!discovery) return undefined

  return {
    ...decodeDiscovery(discovery),
    commonName: resolvePlantNames(
      discovery.scientificName,
      discovery.commonName ? [discovery.commonName] : []
    ).commonName
  }
}

export async function deleteDiscovery(id: string): Promise<void> {
  await discoveriesDatabase.discoveries.delete(id)
}

export async function toggleDiscoveryFavorite(
  id: string
): Promise<void> {
  await discoveriesDatabase.transaction(
    'rw',
    discoveriesDatabase.discoveries,
    async () => {
      const discovery = await discoveriesDatabase.discoveries.get(id)

      if (!discovery) return

      await discoveriesDatabase.discoveries.update(id, {
        favorite: !discovery.favorite,
        updatedAt: Date.now()
      })
    }
  )
}

export async function updateDiscoveryNotes(
  id: string,
  notes: string
): Promise<void> {
  await discoveriesDatabase.discoveries.update(id, {
    notes: notes.trim(),
    updatedAt: Date.now()
  })
}