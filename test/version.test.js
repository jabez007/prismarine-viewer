/**
 * @jest-environment node
 */
/* eslint-env jest */
const fs = require('fs')
const path = require('path')
const { getVersion } = require('../viewer/lib/version')

describe('Java 1.21.11 assets', () => {
  test.each(['1.21.4', '1.21.5', '1.21.6', '1.21.7', '1.21.8', '1.21.9', '1.21.10', '1.21.11'])('%s uses its own assets', version => {
    expect(getVersion(version)).toBe(version)
  })

  test('the build includes the 1.21.11 iron spear and copper torch model', () => {
    // Checking the files catches a second fallback inside minecraft-assets.
    const items = require('../public/textures/1.21.11/items_textures.json')
    expect(items.find(item => item.name === 'iron_spear').texture).toBe('minecraft:items/iron_spear')
    expect(fs.existsSync(path.join(__dirname, '../public/textures/1.21.11/items/iron_spear.png'))).toBe(true)
    const states = require('../public/blocksStates/1.21.11.json')
    expect(states.copper_torch.variants[''].model.elements.length).toBeGreaterThan(0)
  })
})
