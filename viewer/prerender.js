const path = require('path')
const { makeTextureAtlas } = require('./lib/atlas')
const { prepareBlocksStates } = require('./lib/modelsBuilder')
const mcAssets = require('minecraft-assets')
const getChunk = require('./lib/chunk')
const fs = require('fs-extra')

const supportedVersions = require('./lib/version').supportedVersions

const publicPath = path.resolve(__dirname, '../public')
fs.ensureDirSync(publicPath)

// Keep the fork build-only. The browser and Node workers both need these
// three tables, but installed viewers don't need a second full minecraft-data.
fs.writeJsonSync(path.join(publicPath, 'registry-26.3.json'), {
  blocks: require('@wp2508/minecraft-data/minecraft-data/data/pc/26.3/blocks.json'),
  blockCollisionShapes: require('@wp2508/minecraft-data/minecraft-data/data/pc/26.3/blockCollisionShapes.json'),
  biomes: require('@wp2508/minecraft-data/minecraft-data/data/pc/26.3/biomes.json')
})

// World bounds come from prismarine-chunk, which is a build-time dependency here.
// Emitting them lets the browser fetch the answer instead of bundling
// prismarine-chunk (and all of minecraft-data behind it) into index.js.
fs.writeFileSync(path.resolve(publicPath, 'worldBounds.json'), JSON.stringify(
  Object.fromEntries(supportedVersions.map(version => {
    const chunk = new (getChunk(version))()
    return [version, { minY: chunk.minY ?? 0, worldHeight: chunk.worldHeight ?? 256 }]
  }))
))

const texturesPath = path.resolve(__dirname, '../public/textures')
const blockStatesPath = path.resolve(__dirname, '../public/blocksStates')
fs.ensureDirSync(texturesPath)
fs.ensureDirSync(blockStatesPath)

for (const version of supportedVersions) {
  const directory = path.join(texturesPath, version)
  const texture = path.join(texturesPath, version + '.png')
  const states = path.join(blockStatesPath, version + '.json')
  // The old 26.3 client extraction lacked the package's block state index.
  const index = path.join(directory, 'blocks_states.json')
  if (!process.argv.includes('-f') && [texture, states, index].every(file => fs.existsSync(file))) continue

  const assets = mcAssets(version)
  const atlas = makeTextureAtlas(assets)
  const blocksStates = prepareBlocksStates(assets, atlas)
  fs.copySync(assets.directory, directory)
  fs.writeJsonSync(states, blocksStates)
  fs.writeFileSync(texture, atlas.image)
  console.log('Generated textures/' + version + '.png')
}
