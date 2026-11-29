import * as core from '@actions/core'
import { buildComponentsInfo } from './components.js'

try {
  const info = JSON.stringify(buildComponentsInfo(process.cwd()))
  core.info(`info=${info}`)
  core.setOutput('info', info)
} catch (error) {
  core.setFailed(error instanceof Error ? error.message : String(error))
}
