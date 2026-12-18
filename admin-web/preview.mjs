import {createServer} from 'vite'
import {server} from '../local/server.mjs'
import {db} from '../local/context.mjs'
import {existsSync} from 'node:fs'
import {setTimeout as pause} from 'node:timers/promises'

const web=await createServer({root:'admin-web',server:{host:'127.0.0.1',port:5193,strictPort:true}})
try {
  await web.listen()
  web.printUrls()
  if(process.env.CAMPUS_TEMP_PREVIEW==='1'){
    for(let i=0;i<900 && !existsSync('end-preview.log');i++) await pause(1000)
  } else await new Promise(resolve=>process.once('SIGINT',resolve))
} finally {
  await web.close()
  server.close()
  await db.terminate()
}
