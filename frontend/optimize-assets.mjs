import sharp from 'sharp'
import { copyFileSync } from 'node:fs'

const IN = '../design-assets/'
const OUT = './public/images/'

await sharp(IN + 'AI_scam_detection_advertisement___8420ed26_2K.jpg')
  .extract({ left: 0, top: 0, width: 2576, height: 1318 })
  .resize({ width: 1920 }).webp({ quality: 80 }).toFile(OUT + 'hero.webp')

await sharp(IN + 'AI_scam_detection_platform_adver__329dea2a_2K.jpg')
  .extract({ left: 0, top: 0, width: 2576, height: 1318 })
  .resize({ width: 1600 }).webp({ quality: 80 }).toFile(OUT + 'protect.webp')

await sharp(IN + 'scam1.jpeg').webp({ quality: 82 }).toFile(OUT + 'ai-robot.webp')
await sharp(IN + 'scam2.jpeg').webp({ quality: 82 }).toFile(OUT + 'piggy.webp')

copyFileSync(IN + 'AI_scam_detection_platform_adver__0005accc.mp4', './public/video/job-offer-demo.mp4')
console.log('Assets ready in public/images and public/video')
