import * as fs from 'node:fs'
import * as path from 'node:path'
import { parse } from 'yaml'

export type Info = Record<string, unknown>

function readYaml(file: string): Info {
  const parsed = parse(fs.readFileSync(file, 'utf8')) as Info | null
  return parsed ?? {}
}

function isDir(p: string): boolean {
  return fs.existsSync(p) && fs.statSync(p).isDirectory()
}

/** Builds the map of components found under `<root>/.components`. */
export function buildComponentsInfo(root: string): Record<string, Info> {
  const componentsDir = path.join(root, '.components')
  if (!isDir(componentsDir)) {
    throw new Error('No .components directory found')
  }

  const project = readYaml(path.join(componentsDir, 'info.yml'))

  const all: Record<string, Info> = {
    '.components': {
      component: '.components',
      type: 'components',
      path: '.components'
    }
  }

  if (isDir(path.join(root, '.github', 'workflows'))) {
    all['github-workflows'] = {
      component: '.github/workflows',
      type: 'github-workflows',
      path: '.github/workflows'
    }
  }

  const infoFiles = fs
    .readdirSync(componentsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => path.join(componentsDir, e.name, 'info.yml'))
    .filter((f) => fs.existsSync(f) && fs.statSync(f).isFile())
    .sort()

  for (const file of infoFiles) {
    const component = readYaml(file)
    all[String(component.component)] = {
      ...project,
      ...component,
      fullname: `${project.project}/${component.component}`
    }
  }

  return all
}
