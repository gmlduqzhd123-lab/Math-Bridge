// Small vector subjects stay in the river banks and never cover the puzzle or instructions.
const flower =
  '<path fill="#fff9cf" stroke="#e9a727" d="M16 10C7 -7 1 11 10 14C-6 12 2 30 13 21C7 36 26 34 20 21C31 31 38 13 22 14C34 5 19 -3 16 10Z"/><circle cx="16" cy="16" r="5" fill="#ffba16"/>'
const butterfly =
  '<g stroke="#522b13" stroke-width="1.2"><path fill="#ffb116" d="M16 16Q-6 -7 5 18Q2 32 16 22Q31 31 27 17Q39 -6 16 16Z"/><path fill="#fff3ae" d="M5 8L13 15L6 13M26 8L19 15L26 13"/><path d="M16 11V24" stroke-width="3"/></g>'
export const fish =
  '<path fill="#ffba44" stroke="#aa4c0b" d="M9 15L1 8V24L9 18Q20 29 31 16Q19 3 9 15Z"/><circle cx="24" cy="15" r="1.7" fill="#1d3536"/><path stroke="#fffcc9" stroke-width="3" d="M16 11Q13 16 16 21"/>'
const petal =
  '<path d="M16 29C-1 23 1 -1 12 4L16 9L20 4C33 -1 29 23 16 29Z" fill="#ffb4cd" stroke="#fff2db" stroke-width="1.6"/><path d="M16 16L16 29" stroke="#d35473"/>'
const maple =
  '<path fill="currentColor" stroke="#8d3c08" d="M15 30L15 23L4 24L6 20L0 14L8 15L6 7L13 12L16 1L20 12L27 7L25 15L32 14L26 20L28 24L17 23L17 30Z"/><path stroke="#ffe39b" d="M16 9V23M8 16L16 21L24 16"/>'
const snow =
  '<path d="M16 2V30M4 9L28 23M4 23L28 9M11 5L16 9L21 5M11 27L16 23L21 27" fill="none" stroke="#f2fdff" stroke-linecap="round" stroke-width="3.6"/>'
const star = '<path fill="#fff39a" d="M16 0Q18 14 32 16Q18 18 16 32Q14 18 0 16Q14 14 16 0Z"/>'
const drops =
  '<g fill="#bafcff88" stroke="#f2ffff"><circle cx="11" cy="20" r="6"/><circle cx="19" cy="7" r="3"/></g>'
const ripple = '<ellipse cx="16" cy="16" rx="15" ry="5" fill="none" stroke="#fff8db" stroke-width="1.5"/>'
const glow =
  '<circle cx="16" cy="16" r="10" fill="#fffa7c55"/><circle cx="16" cy="16" r="4.2" fill="#fffd9e"/>'
const styles = [
  [
    [fish, drops, butterfly],
    [flower, butterfly],
  ],
  [
    [petal, petal, ripple],
    [petal, flower],
  ],
  [[maple], [maple]],
  [[snow], [snow, star]],
  [
    [glow, star],
    [star, glow],
  ],
]
export function season(index: number, win = false, final = false) {
  const motifs = styles[index][Number(win)]
  const count = win ? (final ? 24 : 12) : index === 0 || index === 1 ? 6 : 10
  return `<div aria-hidden="true" class="weather theme-${index} ${win ? 'burst' : 'drift'} ${final ? 'grand' : ''}">${Array.from(
    { length: count },
    (_, i) => {
      const art = motifs[i % motifs.length]
      const kind =
        art === fish
          ? 'fish'
          : art === ripple
            ? 'ripple'
            : art === drops
              ? 'drops'
              : art === butterfly
                ? 'flier'
                : art === glow
                  ? 'glow'
                  : art === star
                    ? 'star'
                    : 'fall'
      const x = win ? 6 + (i * 88) / count : i % 2 === 0 ? 4 + ((i * 5) % 17) : 96 - ((i * 7) % 17)
      const y = art === fish || art === drops || art === ripple ? 54 + (i % 4) * 4 : 19 + ((i * 23) % 47)
      return `<svg viewBox="0 0 32 32" class="${kind}" style="--x:${x}%;--y:${y}%;--delay:${win ? (i % 5) * 0.06 : -i * 1.7}s;--cycle:${5 + (i % 5)}s;--spin:${i % 2 ? 1 : -1};--width:${11 + ((i * 7) % 13)}px">${art}</svg>`
    },
  ).join('')}</div>`
}
