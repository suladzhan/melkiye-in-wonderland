import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'

export default {
  base:'./',
  server:{watch:{ignored:['**/checks/**','**/tools/**','**/assets/*.blend*']}},
  build:{assetsInlineLimit:1024},
  plugins:[{
    name:'offline-game',
    apply:'build',
    closeBundle(){
      const files = readdirSync('dist',{recursive:true})
        .filter(name=>/\.(js|css|html|webp|png|svg|webmanifest|glb|wav|woff2)$/.test(name)&&name!=='sw.js')
        .map(name=>'./'+name.replaceAll('\\','/'))
      const hash=createHash('sha256')
      for(const file of files)hash.update(file).update(readFileSync('dist/'+file))
      const source=readFileSync('tools/service-worker.js','utf8')
      writeFileSync('dist/sw.js','const files='+JSON.stringify(files)+', version="'+hash.digest('hex').slice(0,16)+'";\n'+source)
    }
  }]
}

