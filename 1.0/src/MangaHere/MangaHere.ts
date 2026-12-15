/* eslint-disable linebreak-style */
import {
    Source,
    Manga,
    Chapter,
    ChapterDetails,
    HomeSection,
    SearchRequest,
    PagedResults,
    SourceInfo,
    MangaUpdates,
    TagType,
    TagSection,
    ContentRating,
    Request,
    Response
} from 'paperback-extensions-common'
import {
    parseUpdatedManga,
    isLastPage,
    parseTags,
    parseChapterDetails,
    parseMobilePages,
    parseChapters,
    parseHomeSections,
    parseMangaDetails,
    parseSearch,
    parseViewMore,
    UpdatedManga
} from './MangaHereParser'

import { URLBuilder } from './MangaHereHelper'

const MH_DOMAIN = 'https://www.mangahere.cc'
const MH_MOBILE = 'https://m.mangahere.cc'
const FF_DOMAIN = 'https://fanfox.net' // MangaHere's sister site: mostly the same titles and ids
const FF_MOBILE = 'https://m.fanfox.net'

export const MangaHereInfo: SourceInfo = {
    version: '2.3.1',
    name: 'MangaHere',
    icon: 'icon.png',
    author: 'Joost-van-Grieken',
    authorWebsite: 'https://github.com/Joost-van-Grieken',
    description: 'Extension that pulls manga from MangaHere.',
    contentRating: ContentRating.MATURE,
    websiteBaseURL: MH_DOMAIN,
    sourceTags: [
        {
            text: 'Notifications',
            type: TagType.GREEN
        }
    ]
}

export class MangaHere extends Source {

    requestManager = createRequestManager({
        requestsPerSecond: 10,
        requestTimeout: 20000,
        interceptor: {
            interceptRequest: async (request: Request): Promise<Request> => {
                // fanfox.net and its image host (zjcdn.mangafox.me) want a fanfox referer; isAdult=1 skips fanfox's age gate
                const host = request.url.match(/^https?:\/\/([^/]+)/)?.[1] ?? ''
                request.headers = { ...(request.headers ?? {}), 'referer': /fanfox|mangafox/.test(host) ? `${FF_DOMAIN}/` : MH_DOMAIN }
                request.cookies = [createCookie({ name: 'isAdult', value: '1', domain: host })]
                return request
            },
            interceptResponse: async (response: Response): Promise<Response> => {
                return response
            }
        }
    })

    override getMangaShareUrl(mangaId: string): string { return `${MH_DOMAIN}/manga/${mangaId}/` }

    async getMangaDetails(mangaId: string): Promise<Manga> {
        const request = createRequestObject({
            url: `${MH_DOMAIN}/manga/`,
            method: 'GET',
            param: `${mangaId}/` // without the slash the site redirects to plain http
        })

        const response = await this.requestManager.schedule(request, 1)
        const $ = this.cheerio.load(response.data)
        return parseMangaDetails($, mangaId)
    }

    async getChapters(mangaId: string): Promise<Chapter[]> {
        const request = createRequestObject({
            url: `${MH_DOMAIN}/manga/`,
            method: 'GET',
            param: `${mangaId}/` // without the slash the site redirects to plain http
        })

        const response = await this.requestManager.schedule(request, 1)
        const $ = this.cheerio.load(response.data)
        return parseChapters($, mangaId)
    }

    async getChapterDetails(mangaId: string, chapterId: string): Promise<ChapterDetails> {
        // MangaHere's readers, then fanfox's, which serve the explicit titles MangaHere blocks on both.
        // A mobile reader lists every page in one response but hides licensed and explicit titles; the desktop reader serves licensed ones.
        let blocked = ''
        for (const [mobile, desktop] of [[MH_MOBILE, MH_DOMAIN], [FF_MOBILE, FF_DOMAIN]]) {
            const roll = await this.requestManager.schedule(createRequestObject({ url: `${mobile}/roll_manga/${mangaId}/${chapterId}/1.html`, method: 'GET' }), 1)
            const pages = parseMobilePages(this.cheerio.load(roll.data))
            if (pages.length) return createChapterDetails({ id: chapterId, mangaId, pages, longStrip: false })

            const url = `${desktop}/manga/${mangaId}/${chapterId}/1.html`
            const $ = this.cheerio.load((await this.requestManager.schedule(createRequestObject({ url, method: 'GET' }), 1)).data)
            // A blocked page still has the page count, but its pages are placeholders
            const block = $('.detail-block-content').text().trim()
            if (!block && $.html().includes('var imagecount')) return parseChapterDetails($, mangaId, chapterId, url, this)
            blocked = block || blocked // keeps MangaHere's reason when fanfox lacks the chapter (some sit under another volume or title id there)
        }
        throw new Error(`MangaHere: ${blocked || 'no pages for this chapter on MangaHere or fanfox'}`)
    }

    override async filterUpdatedManga(mangaUpdatesFoundCallback: (updates: MangaUpdates) => void, time: Date, ids: string[]): Promise<void> {
        let page = 1
        let updatedManga: UpdatedManga = {
            ids: [],
            loadMore: true
        }

        while (updatedManga.loadMore) {
            const request = createRequestObject({
                url: `${MH_DOMAIN}/latest/${page++}/`,
                method: 'GET'
            })

            const response = await this.requestManager.schedule(request, 1)
            const $ = this.cheerio.load(response.data)

            updatedManga = parseUpdatedManga($, time, ids)
            if (updatedManga.ids.length > 0) {
                mangaUpdatesFoundCallback(createMangaUpdates({
                    ids: updatedManga.ids
                }))
            }
        }

    }

    override async getHomePageSections(sectionCallback: (section: HomeSection) => void): Promise<void> {

        const request = createRequestObject({
            url: MH_DOMAIN,
            method: 'GET'
        })

        const response = await this.requestManager.schedule(request, 1)
        const $ = this.cheerio.load(response.data)
        parseHomeSections($, sectionCallback)
    }

    override async getViewMoreItems(homepageSectionId: string, metadata: any): Promise<PagedResults> {
        const page: number = metadata?.page ?? 1
        let param = ''
        switch (homepageSectionId) {
            case 'hot_release':
                param = '/hot/'
                break
            case 'new_manga':
                param = `/directory/${page}.htm?news`
                break
            case 'latest_updates':
                param = `/latest/${page}/`
                break
            default:
                throw new Error(`Invalid homeSectionId | ${homepageSectionId}`)
        }
        const request = createRequestObject({
            url: `${MH_DOMAIN}/`,
            method: 'GET',
            param
        })

        const response = await this.requestManager.schedule(request, 1)
        const $ = this.cheerio.load(response.data)

        const manga = parseViewMore($, homepageSectionId)
        metadata = !isLastPage($) ? { page: page + 1 } : undefined
        return createPagedResults({
            results: manga,
            metadata
        })
    }

    async getSearchResults(query: SearchRequest, metadata: any): Promise<PagedResults> {
        const page: number = metadata?.page ?? 1

        const url = new URLBuilder(MH_DOMAIN)
            .addPathComponent('search')
            .addQueryParameter('page', page)
            .addQueryParameter('title', encodeURIComponent(query?.title || ''))
            .addQueryParameter('genres', query.includedTags?.map((x: any) => x.id).join('%2C'))
            .buildUrl()

        const request = createRequestObject({
            url: url,
            method: 'GET'
        })

        const response = await this.requestManager.schedule(request, 1)
        const $ = this.cheerio.load(response.data)
        const manga = parseSearch($)
        metadata = !isLastPage($) ? { page: page + 1 } : undefined

        return createPagedResults({
            results: manga,
            metadata
        })
    }

    override async getTags(): Promise<TagSection[]> {
        const request = createRequestObject({
            url: `${MH_DOMAIN}/search?`,
            method: 'GET'
        })

        const response = await this.requestManager.schedule(request, 1)
        const $ = this.cheerio.load(response.data)
        return parseTags($)
    }
}