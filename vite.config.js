import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

/**
 * index.html says how many works are in the hall. The number is counted from
 * src/data/first-light.json at build time, so the page description can never go stale again
 * (it said "58 works" by hand). Write %WORK_COUNT% in index.html where the number goes.
 */
function workCount() {
  const data = JSON.parse(readFileSync(new URL('./src/data/first-light.json', import.meta.url), 'utf8'))
  return data.rooms.reduce((n, room) => n + room.works.length, 0)
}

export default defineConfig({
  plugins: [
    {
      name: 'work-count',
      transformIndexHtml: (html) => html.replaceAll('%WORK_COUNT%', String(workCount())),
    },
  ],
})
