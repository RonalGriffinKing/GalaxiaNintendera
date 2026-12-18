import { validateManifest } from './contract.js'

export function createAppRegistry(inputs) {
  const accepted = new Map()
  const duplicates = new Set()
  const issues = []

  for (const input of inputs) {
    const manifest = validateManifest(input)
    if (!manifest) {
      issues.push({ code: 'invalid-manifest', id: typeof input?.id === 'string' ? input.id : null })
      continue
    }
    // A valid base path is derived from its id, so duplicates also collide on the route.
    if (accepted.has(manifest.id) || duplicates.has(manifest.id)) {
      if (!duplicates.has(manifest.id)) issues.push({ code: 'duplicate-id-and-route', id: manifest.id })
      duplicates.add(manifest.id)
      accepted.delete(manifest.id)
      continue
    }
    accepted.set(manifest.id, manifest)
  }

  return Object.freeze({
    list: Object.freeze([...accepted.values()]),
    get: id => accepted.get(id),
    issues: Object.freeze(issues)
  })
}
