import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { buildComponentsInfo } from './components.js'
import { createValidators } from './schemas.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dirs: string[] = []

function fixture(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'components-'))
  dirs.push(root)
  for (const [name, content] of Object.entries(files)) {
    const file = path.join(root, name)
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, content)
  }
  return root
}

afterEach(() => {
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true })
})

describe('buildComponentsInfo', () => {
  it('fails without a .components directory', () => {
    expect(() => buildComponentsInfo(fixture({}))).toThrow(
      'No .components directory found'
    )
  })

  it('merges project info into each component', () => {
    const root = fixture({
      '.components/info.yml': 'project: proj\nowner: me\n',
      '.components/b/info.yml': 'component: b\ntype: lib\npath: b\n',
      '.components/a/info.yml': 'component: a\ntype: app\nowner: you\n',
      '.components/a/nested/info.yml': 'component: ignored\n',
      '.github/workflows/ci.yml': 'name: ci\n'
    })

    const result = buildComponentsInfo(root)

    expect(Object.keys(result)).toEqual([
      '.components',
      'github-workflows',
      'a',
      'b'
    ])
    expect(result['.components']).toEqual({
      component: '.components',
      type: 'components',
      path: '.components'
    })
    expect(result['github-workflows']).toEqual({
      component: '.github/workflows',
      type: 'github-workflows',
      path: '.github/workflows'
    })
    expect(result.a).toEqual({
      project: 'proj',
      owner: 'you',
      component: 'a',
      type: 'app',
      fullname: 'proj/a'
    })
    expect(result.b).toEqual({
      project: 'proj',
      owner: 'me',
      component: 'b',
      type: 'lib',
      path: 'b',
      fullname: 'proj/b'
    })
  })

  it('omits github-workflows when the directory is absent', () => {
    const root = fixture({ '.components/info.yml': 'project: p\n' })
    expect(Object.keys(buildComponentsInfo(root))).toEqual(['.components'])
  })
})

describe('buildComponentsInfo with schemas', () => {
  const schemasDir = path.resolve(__dirname, '../../jsonschemas/schemas')
  const PREFIX =
    'https://raw.githubusercontent.com/slingshot-pipelines/jsonschemas/main/schemas/'
  const load = async (uri: string) =>
    JSON.parse(fs.readFileSync(path.join(schemasDir, uri.slice(PREFIX.length)), 'utf8'))

  it.skipIf(!fs.existsSync(schemasDir))('applies defaults and validates', async () => {
    const validators = await createValidators(load)
    const root = fixture({
      '.components/info.yml': 'project: proj\n',
      '.components/m/info.yml':
        'component: m\ntype: terraform-module\n'
    })
    const result = buildComponentsInfo(root, validators)
    expect(result.m.path).toBe('.')
    expect(result.m['tag-prefix']).toBe('v')

    const bad = fixture({
      '.components/info.yml': 'project: proj\n',
      '.components/x/info.yml': 'component: x\ntype: nope\n'
    })
    expect(() => buildComponentsInfo(bad, validators)).toThrow(/is invalid/)
  })
})
