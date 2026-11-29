import * as fs from 'node:fs'
import * as path from 'node:path'
import { parse } from 'yaml'
import type { ValidateFunction } from 'ajv/dist/2020.js'
import { applyAndValidate, type Validators } from './schemas.js'

export type Info = Record<string, unknown>

function readYaml(
  file: string,
  validate?: ValidateFunction,
  label = file
): Info {
  const parsed = (parse(fs.readFileSync(file, 'utf8')) as Info | null) ?? {}
  if (validate) applyAndValidate(validate, parsed, label)
  return parsed
}

function isDir(p: string): boolean {
  return fs.existsSync(p) && fs.statSync(p).isDirectory()
}

/**
 * Builds the map of components found under `<root>/.components`. When
 * `validators` are given, each info file is validated and has its schema
 * defaults applied before being merged.
 */
export function buildComponentsInfo(
  root: string,
  validators?: Validators
): Record<string, Info> {
  const componentsDir = path.join(root, '.components')
  if (!isDir(componentsDir)) {
    throw new Error('No .components directory found')
  }

  const project = readYaml(
    path.join(componentsDir, 'info.yml'),
    validators?.project,
    '.components/info.yml'
  )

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
    const component = readYaml(
      file,
      validators?.component,
      path.relative(root, file)
    )
    all[String(component.component)] = {
      ...project,
      ...component,
      fullname: `${project.project}/${component.component}`
    }
  }

  return all
}
