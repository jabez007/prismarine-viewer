const AdmZip = require('adm-zip')
const { createHash } = require('crypto')
const fs = require('fs-extra')
const path = require('path')
const { promisify } = require('util')
const downloadClient = promisify(require('minecraft-wrap').downloadClient)

// minecraft-assets 1.19.0 has no 26.3 entry. Read the vanilla resource pack
// from the release client and expose the same layout to the atlas and viewer.
async function clientAssets (directory) {
  const jar = path.resolve(__dirname, '../../versions/26.3/26.3.jar')
  if (!fs.existsSync(jar)) await downloadClient('26.3', jar)
  const bytes = fs.readFileSync(jar)
  if (createHash('sha1').update(bytes).digest('hex') !== 'e877b6a07acd633fb3bb475002175cec036e7b87') {
    throw new Error(`Invalid Java 26.3 client at ${jar}. Remove it and rerun prepare.`)
  }

  const blocksStates = {}
  const blocksModels = {}
  const itemModels = {}
  const items = []
  const folders = { block: 'blocks', item: 'items', entity: 'entity' }
  for (const entry of new AdmZip(bytes).getEntries()) {
    const file = entry.entryName.replace(/^assets\/minecraft\//, '')
    const model = /^(blockstates|models\/block|models\/item|items)\/([^/]+)\.json$/.exec(file)
    if (model) {
      const [, kind, name] = model
      const json = JSON.parse(entry.getData())
      if (kind === 'blockstates') blocksStates[name] = json
      if (kind === 'models/block') blocksModels[name] = json
      if (kind === 'models/item') itemModels[name] = json
      if (kind === 'items' && typeof json.model.model === 'string') items.push({ name, model: json.model.model })
    }
    const texture = /^textures\/(block|item|entity)\/([a-z0-9_/]+\.png(?:\.mcmeta)?)$/.exec(file)
    if (texture) fs.outputFileSync(path.join(directory, folders[texture[1]], texture[2]), entry.getData())
  }

  // Dropped items use a single sprite. Prefer the item's base layer or
  // a block texture declared by the model (e.g. planks for stairs).
  const itemTextures = items.map(({ name, model }) => {
    const [type, id] = model.replace(/^minecraft:/, '').split('/')
    const textures = (type === 'block' ? blocksModels : itemModels)[id]?.textures || {}
    const sprite = Object.values(textures).map(t => t.sprite || t).find(t => !t.startsWith('#'))
    const texture = sprite?.replace(/^minecraft:/, '').replace(/^item\//, 'items/')
    return { name, texture }
  })
  fs.writeJsonSync(path.join(directory, 'items_textures.json'), itemTextures)
  return { directory, blocksStates, blocksModels }
}

module.exports = { clientAssets }
