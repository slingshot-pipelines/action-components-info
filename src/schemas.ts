import { Ajv2020, type ValidateFunction } from 'ajv/dist/2020.js'

const BASE =
  'https://raw.githubusercontent.com/slingshot-pipelines/jsonschemas/main/schemas'

export const PROJECT_SCHEMA_URL = `${BASE}/project/v1/project.schema.json`
export const COMPONENT_SCHEMA_URL = `${BASE}/component/v1/component.schema.json`

export type SchemaLoader = (uri: string) => Promise<object>

export interface Validators {
  project: ValidateFunction
  component: ValidateFunction
}

/** Fetches a JSON schema over HTTP(S). */
export const fetchSchema: SchemaLoader = async (uri) => {
  const res = await fetch(uri)
  if (!res.ok) {
    throw new Error(`Failed to load schema ${uri}: ${res.status}`)
  }
  return (await res.json()) as object
}

/**
 * Compiles the project and component schemas, resolving `$ref`s with `load`.
 * Validators fill in schema `default`s on the data they validate.
 */
export async function createValidators(
  load: SchemaLoader = fetchSchema
): Promise<Validators> {
  const ajv = new Ajv2020({ useDefaults: true, allErrors: true, loadSchema: load })
  return {
    project: await ajv.compileAsync(await load(PROJECT_SCHEMA_URL)),
    component: await ajv.compileAsync(await load(COMPONENT_SCHEMA_URL))
  }
}

/** Applies schema defaults to `data` in place, throwing if it is invalid. */
export function applyAndValidate(
  validate: ValidateFunction,
  data: Record<string, unknown>,
  file: string
): void {
  if (!validate(data)) {
    const errors = (validate.errors ?? [])
      .map((e) => `  ${e.instancePath || '/'} ${e.message}`)
      .join('\n')
    throw new Error(`${file} is invalid:\n${errors}`)
  }
}
