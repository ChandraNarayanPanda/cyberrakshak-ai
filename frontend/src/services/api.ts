// The one place pages go to run a check. Each check runs the engine, saves a short summary
// (unless saving is off) and returns the full result for the page to show.
import { analyzeJob as judgeJob } from '../engine/job'
import { analyzeQrPayloads } from '../engine/qr'
import { analyzeOcrLines } from '../engine/screenshot'
import { analyzeText as judgeText } from '../engine/text'
import type { EngineResult, JobInput } from '../engine/types'
import { analyzeUrl as judgeUrl } from '../engine/url'
import { readQrCodes } from '../media/readQr'
import { readTextLines } from '../media/readText'
import { saveResult } from '../store/reports'

export type AnalysisResult = EngineResult & { id: string | null; saved: boolean }

function record<T extends EngineResult>(result: T): T & { id: string | null; saved: boolean } {
  const id = saveResult(result)
  return { ...result, id, saved: id !== null }
}

export const analyzeText = (text: string) => record(judgeText(text))
export const analyzeUrl = (url: string) => record(judgeUrl(url))
export const analyzeJob = (input: JobInput) => record(judgeJob(input))
export const analyzeQrContents = (contents: string[], toldToReceive: boolean) => record(analyzeQrPayloads(contents, toldToReceive))
export const analyzeQrImage = async (file: File, toldToReceive: boolean) => analyzeQrContents(await readQrCodes(file), toldToReceive)
export const analyzeScreenshot = async (file: File, onProgress: (percent: number) => void) =>
  record(analyzeOcrLines(await readTextLines(file, onProgress)))
