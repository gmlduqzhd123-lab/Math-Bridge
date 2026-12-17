import type { Mission } from './rules.ts'
import type { Mode } from './progress.ts'
import { modes } from './storage.ts'
import { worldOf } from './catalog.ts'
export function navigation(
  list: Mission[],
  route: () => void,
  close: () => void,
  rememberPosition: () => void,
) {
  // Store only our own route names. Returning to the map must not put the board
  // behind it a second time in the browser's history.
  function trailFor(path: string) {
    const [view, who, id] = path.split('/')
    if (path === 'home') return ['home']
    if (modes.includes(who as Mode)) {
      const worldsPath = 'worlds/' + who
      if (view === 'worlds') return ['home', worldsPath]
      if (view === 'map') return ['home', worldsPath, path]
      if (view === 'play' && list.some((m) => m.id === id))
        return ['home', worldsPath, 'map/' + who + '/' + (worldOf(id) + 1), path]
    }
    return ['home', path]
  }
  function rememberRoute(trail: string[], replace = false) {
    history[replace ? 'replaceState' : 'pushState']({ sudari: trail }, '', '#' + trail.at(-1))
  }
  function initRoutes() {
    history.scrollRestoration = 'manual'
    const path = location.hash.slice(1) || 'home'
    // Reloading a saved game keeps its existing Back and Forward entries.
    if (history.state?.sudari?.at(-1) === path) return
    if (path === 'home') {
      history.replaceState({ sudari: ['home'] }, '')
      return
    }
    const trail = trailFor(path)
    for (let i = 1; i <= trail.length; i++) rememberRoute(trail.slice(0, i), i === 1)
  }
  function go(path: string, replace = false) {
    rememberPosition()
    const current: string[] = history.state?.sudari ?? []
    const ancestor = current.indexOf(path)
    if (ancestor >= 0 && ancestor < current.length - 1) {
      close()
      history.go(ancestor - current.length + 1)
      return
    }
    const next = path === 'activity' ? [...current, path] : trailFor(path)
    let common = 0
    while (common < current.length && current[common] === next[common]) common++
    if (!current.length) {
      // A hash change outside the game has no known ancestors.
      rememberRoute([path], replace)
    } else if (common < next.length) {
      for (let i = common + 1; i <= next.length; i++)
        rememberRoute(next.slice(0, i), i === common + 1 && (replace || common < current.length))
    }
    route()
  }

  return { initRoutes, go }
}
