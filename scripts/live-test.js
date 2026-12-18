// Live test of one source against its website, using the toolchain's mock Paperback runtime.
//   node scripts/live-test.js <0.6|0.8> <Source> [mangaId]
// Runs home sections, "view more", details, chapters, pages and search, then requests a few
// cover/page images with and without the source's interceptor headers. Any request that ends on
// plain http (e.g. a redirect from https) fails too: the Paperback 0.8 app blocks it (App Transport Security).
// Cloudflare-protected site? Pass the cookie and user agent of a browser that passed the check:
//   COOKIE='cf_clearance=...' UA='Mozilla/5.0 ...' node scripts/live-test.js 0.6 ReadComicsOnline
const path = require('path')
const { spawnSync } = require('child_process')

const [version, name, forcedId] = process.argv.slice(2)
if (!['0.6', '0.8'].includes(version) || !name) throw new Error('usage: node scripts/live-test.js <0.6|0.8> <Source> [mangaId]')
const dir = path.join(__dirname, '..', version)
spawnSync('npx', ['tsc', '--outDir', 'tmp'], { cwd: dir }) // type errors inside node_modules are fine, JS is still emitted

const load = (m) => require(require.resolve(m, { paths: [dir] }))
const cheerio = load('cheerio')
load(version === '0.6' ? 'paperback-extensions-common' : '@paperback/runtime-polyfills') // defines the App/create* globals
const axios = load('axios')
axios.defaults.validateStatus = () => true // like the app, hand non-2xx responses to the source
const ua = process.env.UA || 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'
axios.interceptors.request.use((config) => {
    if (process.env.COOKIE) config.headers.cookie = process.env.COOKIE
    // UA set: it's the browser the Cloudflare cookie belongs to, so it replaces the source's own user agent
    if (process.env.UA || !config.headers['user-agent'] || config.headers['user-agent'] === 'Paperback-iOS') config.headers['user-agent'] = ua
    return config
})
const insecure = new Set()
axios.interceptors.response.use((response) => {
    const final = response.request?.res?.responseUrl ?? '' // ponytail: final URL only, an http hop that returns to https goes unseen
    if (final.startsWith('http:') && response.config.url?.startsWith('https:')) insecure.add(`${response.config.url} -> ${final}`)
    return response
})

const source = new (require(path.join(dir, 'tmp', name, `${name}.js`))[name])(cheerio)
source.requestManager.getDefaultUserAgent = async () => ua
// The mock runtime ignores requestsPerSecond and the app doesn't: space the requests out, so the timings match the app
const { requestsPerSecond } = source.requestManager
const schedule = source.requestManager.schedule.bind(source.requestManager) // 0.8's manager reads this.interceptor
let nextSlot = 0
if (requestsPerSecond) source.requestManager.schedule = async (...args) => {
    const wait = Math.max(0, nextSlot - Date.now())
    nextSlot = Date.now() + wait + 1000 / requestsPerSecond
    await new Promise((resolve) => setTimeout(resolve, wait))
    return schedule(...args)
}

const images = []
let failures = 0
const step = async (label, run) => {
    const start = Date.now()
    try {
        const result = await run()
        console.log(`PASS ${label} (${Date.now() - start}ms) ${result}`)
    } catch (error) {
        failures++
        console.log(`FAIL ${label}: ${String(error?.message ?? error).split('\n')[0]}`)
    }
}
const idOf = (tile) => tile.mangaId ?? tile.id
// Sample titles that have a cover (new titles can lack one); a list without any cover still fails the image check
const withCovers = (tiles = []) => (tiles.some((tile) => tile.image) ? tiles.filter((tile) => tile.image) : tiles)
const titleOf = (tile) => (typeof tile.title === 'string' ? tile.title : tile.title?.text) ?? ''

;(async () => {
    let mangaId = forcedId
    let chapterId
    let title
    const sections = {}
    // Cloudflare's cookie only works with the user agent that passed the check
    if (source.getCloudflareBypassRequest) await step('cloudflare bypass user agent', async () => {
        // 0.6: the app's bypass screen always passes the check as Paperback-iOS (its own user agent), so requests must keep the app's
        const sent = await source.requestManager.interceptor.interceptRequest(createRequestObject({ url: source.getCloudflareBypassRequest().url, method: 'GET' }))
        const used = sent.headers?.['user-agent']
        if (used && used !== 'Paperback-iOS') throw new Error(`requests send ${used}, but the bypass screen passes the check as Paperback-iOS`)
        return used ?? 'the app\'s own (Paperback-iOS)'
    })
    if (source.getCloudflareBypassRequestAsync) await step('cloudflare bypass user agent', async () => {
        // 0.8: the bypass screen uses the bypass request's user agent (Paperback-iOS when it has none), so requests must send the same
        const bypass = await source.getCloudflareBypassRequestAsync()
        const sent = await source.requestManager.interceptor.interceptRequest(App.createRequest({ url: bypass.url, method: 'GET' }))
        const [checked, used] = [bypass.headers?.['user-agent'] ?? 'Paperback-iOS', sent.headers?.['user-agent']]
        if (checked !== used) throw new Error(`the bypass sends ${checked}, requests send ${used ?? 'no user agent'}`)
        return checked
    })
    if (source.getHomePageSections) await step('home sections', async () => {
        await source.getHomePageSections((section) => { sections[section.id] = section })
        const all = Object.values(sections)
        for (const section of all) for (const tile of withCovers(section.items).slice(0, 2)) images.push([`home ${section.id}`, tile.image])
        const first = all.find((section) => section.items?.length)?.items[0]
        mangaId = mangaId ?? (first && idOf(first))
        title = first && titleOf(first)
        const summary = all.map((section) => `${section.id}=${section.items?.length ?? 0}`).join(' ')
        if (!all.length || all.some((section) => !section.items?.length)) throw new Error(`empty section: ${summary}`)
        return summary
    })
    for (const section of Object.values(sections).filter((s) => s.view_more || s.containsMoreItems)) {
        await step(`view more ${section.id}`, async () => {
            const first = await source.getViewMoreItems(section.id, undefined)
            const second = first.metadata ? await source.getViewMoreItems(section.id, first.metadata) : { results: [] }
            images.push([`more ${section.id}`, withCovers(first.results)[0]?.image])
            if (!first.results.length) throw new Error('no results')
            return `${first.results.length} + ${second.results.length} results, next=${JSON.stringify(first.metadata)}`
        })
    }
    await step('manga details', async () => {
        const details = await source.getMangaDetails(mangaId)
        const info = details.mangaInfo ?? details
        images.push(['details', info.image])
        title = title || info.titles?.[0]
        if (!info.titles?.[0]) throw new Error('no title')
        return `${mangaId} "${info.titles[0]}" status=${info.status} tags=${info.tags?.[0]?.tags?.length ?? 0} desc=${(info.desc ?? '').length} chars`
    })
    await step('chapters', async () => {
        const chapters = await source.getChapters(mangaId)
        if (!chapters.length) throw new Error('no chapters')
        chapterId = chapters[0].id
        const bad = chapters.filter((c) => !c.id || isNaN(new Date(c.time).getTime()))
        if (bad.length) throw new Error(`${bad.length} chapters without id or valid date, e.g. ${JSON.stringify(bad[0])}`)
        return `${chapters.length} chapters, first: id=${chapters[0].id} num=${chapters[0].chapNum} name="${chapters[0].name}" time=${new Date(chapters[0].time).toISOString().slice(0, 10)}`
    })
    await step('chapter pages', async () => {
        const details = await source.getChapterDetails(mangaId, chapterId)
        if (!details.pages?.length) throw new Error('no pages')
        images.push(['page 1', details.pages[0]], [`page ${details.pages.length}`, details.pages[details.pages.length - 1]])
        return `${details.pages.length} pages`
    })
    await step('search', async () => {
        const query = title.split(/[\s:(]+/).slice(0, 2).join(' ')
        const results = await source.getSearchResults({ title: query, includedTags: [], excludedTags: [], parameters: {} }, undefined)
        for (const tile of withCovers(results.results).slice(0, 2)) images.push(['search', tile.image])
        if (!results.results.length) throw new Error(`no results for "${query}"`)
        return `"${query}" -> ${results.results.length} results`
    })
    const getTags = source.getSearchTags ?? source.getTags
    if (getTags) await step('tags + tag search', async () => {
        const sections = await getTags.call(source)
        if (!sections) return 'skipped, the source has no tags' // base class default
        const tags = sections.flatMap((section) => section.tags)
        if (!tags.length) throw new Error('no tags')
        const results = await source.getSearchResults({ title: '', includedTags: [tags[0]], excludedTags: [], parameters: {} }, undefined)
        if (!results.results.length) throw new Error(`no results for tag "${tags[0].label}"`)
        return `${tags.length} tags, "${tags[0].label}" -> ${results.results.length} results`
    })
    if (source.filterUpdatedManga) await step('update check (last 7 days)', async () => {
        const ids = Object.values(sections).flatMap((section) => (section.items ?? []).map(idOf))
        const updated = []
        await source.filterUpdatedManga((update) => updated.push(...update.ids), new Date(Date.now() - 7 * 24 * 3600 * 1000), ids)
        return `${updated.length} of ${ids.length} home titles updated`
    })

    // Images: "plain" is what a loader sends without the source's headers, "intercepted" adds them
    const headersFor = async (url) => (await source.requestManager.interceptor.interceptRequest({ url, method: 'GET', headers: {} })).headers ?? {}
    const fetchImage = async (url, extra) => {
        const response = await axios.get(url, { headers: { 'user-agent': ua, ...extra }, responseType: 'arraybuffer', timeout: 20000 }).catch((error) => ({ status: error.message, headers: {} }))
        return { ok: response.status === 200 && !String(response.headers['content-type']).startsWith('text/'), text: `${response.status} ${response.headers['content-type'] ?? ''}` }
    }
    for (const [where, url] of images) {
        let problem = !url ? 'empty url' : !/^https:\/\//.test(url) ? 'not https (the Paperback 0.8 app blocks plain http)' : ''
        const plain = url ? await fetchImage(url, {}) : { text: '-' }
        const intercepted = url ? await fetchImage(url, await headersFor(url)) : { text: '-' }
        if (!problem && !intercepted.ok) problem = 'does not load'
        if (problem) failures++
        console.log(`${problem ? 'FAIL' : 'PASS'} image ${where}: plain=[${plain.text}] intercepted=[${intercepted.text}] ${url ?? ''}${problem ? ` <- ${problem}` : ''}`)
    }
    for (const hop of insecure) {
        failures++
        console.log(`FAIL redirect to plain http (the Paperback 0.8 app blocks it): ${hop}`)
    }
    process.exitCode = failures ? 1 : 0
})()
