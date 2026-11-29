import * as core from '@actions/core'
import { buildComponentsInfo } from './components.js'
import { createValidators } from './schemas.js'

try {
  const validators = await createValidators()
  const info = JSON.stringify(buildComponentsInfo(process.cwd(), validators))
  core.info(`info=${info}`)
  core.setOutput('info', info)
} catch (error) {
  core.setFailed(error instanceof Error ? error.message : String(error))
}
