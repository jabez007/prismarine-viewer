const Chunks = require('prismarine-chunk')
const mcData = require('minecraft-data')
const { DirectPaletteContainer } = require('prismarine-chunk/src/pc/common/PaletteContainer')
const BitArray = require('prismarine-chunk/src/pc/common/BitArrayNoSpan')

module.exports = function getChunk (version) {
  if (version !== '26.3') return Chunks(version)

  // 26.3 and 26.1 share the serialized column format. Use only the codec
  // from 26.1. State IDs, shapes and biome IDs must come from 26.3.
  const format = mcData('26.1')
  const data = require('minecraft-data/lib/loader')(require('../../public/registry-26.3.json'))
  const Column = Chunks({ ...data, version: format.version, supportFeature: format.supportFeature })
  return class extends Column {
    static fromJson (json) {
      const column = super.fromJson(json)
      // prismarine-chunk 1.41 allocates an empty array when deserializing
      // direct palettes. Only reopen the JSON for sections that use them.
      let source
      for (const key of ['sections', 'biomes']) {
        column[key].forEach(({ data }, i) => {
          if (!(data instanceof DirectPaletteContainer)) return
          source ??= JSON.parse(json)
          const entry = JSON.parse(source[key][i])
          const palette = key === 'sections' ? JSON.parse(entry.data) : entry
          data.data = BitArray.fromJson(palette.data)
        })
      }
      return column
    }
  }
}
