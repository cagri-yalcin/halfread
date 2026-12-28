const b = require(process.argv[2]); const text = process.argv[3] === 'text'
const out = []
for (const line of require('fs').readFileSync(0, 'utf8').trim().split('\n')) {
  const [x, y, old] = line.split(' '); const get = h => { const r = Buffer.from(h.slice(1), 'hex'); return text ? r.toString() : r }
  const check = h => { try { return b.compareSync(get(y), h) ? 'yes' : 'no' } catch { return 'refuse' } }
  let h; try { h = b.hashSync(get(x), 4) } catch { h = null }
  out.push((h ? check(h) : 'unmade') + ' ' + check('$2b' + old))
}
console.log(out.join('\n'))
