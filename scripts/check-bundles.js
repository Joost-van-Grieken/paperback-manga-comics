// Loads every built source.js the way Paperback does: a bare JavaScript context with
// ECMAScript built-ins only (no atob, Buffer, fetch or DOM), then checks the source class
// and its Info export exist. A bundle that throws here doesn't load in the app.
// Usage: node scripts/check-bundles.js <bundle dir>...   (e.g. 0.6/bundles/0.6 0.8/bundles/0.8)
const fs = require('fs')
const path = require('path')
const vm = require('vm')

let checked = 0
let failed = 0
for (const dir of process.argv.slice(2)) {
    for (const name of fs.readdirSync(dir)) {
        const file = path.join(dir, name, 'source.js')
        if (!fs.existsSync(file)) continue
        checked++
        try {
            const context = vm.createContext({})
            vm.runInContext(fs.readFileSync(file, 'utf8'), context) // the bundle sets this.Sources
            const exported = context.Sources ?? {}
            if (typeof exported[name] !== 'function') throw new Error(`no class "${name}" exported`)
            if (!exported[`${name}Info`]) throw new Error(`no "${name}Info" exported`)
            console.log(`ok    ${file}`)
        } catch (error) {
            failed++
            console.log(`FAIL  ${file}: ${error.constructor.name}: ${error.message}`)
        }
    }
}
if (checked === 0) failed++, console.log('FAIL  no bundles found')
process.exitCode = failed ? 1 : 0
