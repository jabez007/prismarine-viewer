const { createHash } = require('crypto')
const fs = require('fs-extra')

// jabez007/minecraft-data's support/pc-26.3 branch contains raw data only.
// Pin its revision and the checksum of the combined registry together.
const revision = '69a6df5f1bd1034486eb526befe3aca165210c3f'
const checksum = '7244f6521d72016bae0968e412097358da9aa4d0479a9c220cb2b6d096f0ce8e'
const tables = ['blocks', 'blockCollisionShapes', 'biomes']

function validRegistry (contents) {
  return createHash('sha256').update(contents).digest('hex') === checksum
}

async function fetchTable (name) {
  const url = `https://raw.githubusercontent.com/jabez007/minecraft-data/${revision}/data/pc/26.3/${name}.json`
  const response = await fetch(url, { signal: AbortSignal.timeout(60000) })
  if (!response.ok) throw new Error(`Failed to fetch ${url} (HTTP ${response.status})`)
  return [name, await response.json()]
}

module.exports = async function prepareRegistry (file) {
  if (fs.existsSync(file) && validRegistry(fs.readFileSync(file))) return

  const entries = await Promise.all(tables.map(fetchTable))
  const contents = JSON.stringify(Object.fromEntries(entries)) + '\n'
  if (!validRegistry(contents)) throw new Error(`Unexpected 26.3 registry checksum for ${revision}`)
  fs.writeFileSync(file, contents)
}
