import sharp from 'sharp'
for (const [image, width, quality] of [
  ['forest', 1536, 88],
  ['forest-small', 960, 85],
  ['otter', 640, 91],
]) {
  const source = 'sudari-spec/art/' + image.split('-')[0] + '.png'
  const path = 'src/paint/' + image + '.webp'
  const { size } = await sharp(source).resize(width).webp({ quality, effort: 6 }).toFile(path)
  console.log(path, size)
}
