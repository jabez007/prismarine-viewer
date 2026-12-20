/**
 * @jest-environment node
 */
/* eslint-env jest */
const { once } = require('events')
const { Worker } = require('worker_threads')
const { Vec3 } = require('vec3')
const { World } = require('../viewer/lib/world')
const { getVersion } = require('../viewer/lib/version')
const { getSectionGeometry } = require('../viewer/lib/models')

describe('Java 26.3', () => {
  test('preserves high state IDs in sections with more than 256 distinct states', () => {
    const world = new World('26.3')
    const column = new world.Chunk()
    for (let i = 0; i < 256; i++) {
      column.setBlockStateId(new Vec3(i % 16, 64, Math.floor(i / 16)), i)
    }
    const pos = new Vec3(8, 65, 8)
    column.setBlockStateId(pos, 35722)
    world.addColumn(0, 0, column.toJson())
    expect(world.getBlock(pos).name).toBe('firefly_bush')
  })

  test('decodes poplar in a dappled forest and meshes a hanging sign update', () => {
    expect(getVersion('26.3')).toBe('26.3')
    const world = new World('26.3')
    const column = new world.Chunk()
    const pos = new Vec3(8, -60, 8)
    // These IDs intentionally differ from 26.1, where 167 is muddy mangrove roots.
    column.setBlockStateId(pos, 167)
    column.setBiome(pos, 8)
    world.addColumn(0, 0, column.toJson())
    const block = world.getBlock(pos)
    expect(block.name).toBe('poplar_log')
    expect(block.getProperties()).toEqual({ axis: 'y' })
    // The previous registry used a different color for this biome.
    expect(block.biome).toMatchObject({ name: 'dappled_forest', color: 0x7ca3ff })

    const states = require('../public/blocksStates/26.3.json')
    const log = getSectionGeometry(0, -64, 0, world, states)
    expect(log.indices).toHaveLength(36)
    expect(log.uvs.every(Number.isFinite)).toBe(true)
    expect(states.poplar_log.variants['axis=y'].model.textures.side).toBeDefined()

    // The unattached sign at rotation 3 includes a multi-axis rotation.
    world.setBlockStateId(pos, 8246)
    expect(world.getBlock(pos).name).toBe('poplar_hanging_sign')
    const sign = getSectionGeometry(0, -64, 0, world, states)
    expect(sign.indices.length).toBeGreaterThan(log.indices.length)
    expect(sign.positions.every(Number.isFinite)).toBe(true)
  })

  test('the bundled worker renders a 26.3 column below Y=0', async () => {
    const world = new World('26.3')
    const column = new world.Chunk()
    column.setBlockStateId(new Vec3(8, -60, 8), 167)
    const { poplar_log: log } = require('../public/blocksStates/26.3.json')
    const worker = new Worker(require.resolve('../public/worker.js'))
    try {
      const response = once(worker, 'message')
      worker.postMessage({ type: 'version', version: '26.3' })
      worker.postMessage({ type: 'chunk', x: 0, z: 0, chunk: column.toJson() })
      worker.postMessage({ type: 'blockStates', json: { poplar_log: log } })
      worker.postMessage({ type: 'dirty', x: 0, y: -64, z: 0 })
      const [message] = await response
      expect(message.type).toBe('geometry')
      expect(message.geometry.indices).toHaveLength(36)
    } finally {
      await worker.terminate()
    }
  }, 30000)
})
