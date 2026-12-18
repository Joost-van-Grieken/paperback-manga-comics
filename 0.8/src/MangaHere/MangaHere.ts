import {
    SourceManga,
    Chapter,
    ChapterDetails,
    HomeSection,
    SearchRequest,
    PagedResults,
    SourceInfo,
    TagSection,
    ContentRating,
    Request,
    Response,
    SourceIntents,
    SearchResultsProviding,
    ChapterProviding,
    MangaProviding,
    HomePageSectionsProviding,
    Tag
} from '@paperback/types'

import * as cheerio from 'cheerio'

import {
    isLastPage,
    parseTags,
    parseChapterDetails,
    parseMobilePages,
    parseChapters,
    parseHomeSections,
    parseMangaDetails,
    parseSearch,
    parseViewMore
} from './MangaHereParser'

import { URLBuilder } from './MangaHereHelper'

const MH_DOMAIN = 'https://www.mangahere.cc'
const MH_MOBILE = 'https://m.mangahere.cc'
const FF_DOMAIN = 'https://fanfox.net' // MangaHere's sister site: mostly the same titles and ids
const FF_MOBILE = 'https://m.fanfox.net'

export const MangaHereInfo: SourceInfo = {
    version: '3.1.0',
    name: 'MangaHere',
    icon: 'icon.png',
    author: 'Joost-van-Grieken',
    authorWebsite: 'https://github.com/Joost-van-Grieken',
    description: 'Extension that pulls manga from MangaHere.',
    contentRating: ContentRating.MATURE,
    websiteBaseURL: MH_DOMAIN,
    sourceTags: [],
    intents: SourceIntents.MANGA_CHAPTERS | SourceIntents.HOMEPAGE_SECTIONS
}

export class MangaHere implements SearchResultsProviding, MangaProviding, ChapterProviding, HomePageSectionsProviding {

    requestManager = App.createRequestManager({
        requestsPerSecond: 10,
        requestTimeout: 20000,
        interceptor: {
            interceptRequest: async (request: Request): Promise<Request> => {
                // fanfox.net and its image host (zjcdn.mangafox.me) want a fanfox referer; isAdult=1 skips fanfox's age gate
                const host = request.url.match(/^https?:\/\/([^/]+)/)?.[1] ?? ''
                request.headers = {
                    ...(request.headers ?? {}),
                    'referer': /fanfox|mangafox/.test(host) ? `${FF_DOMAIN}/` : `${MH_DOMAIN}/`,
                    'user-agent': await this.requestManager.getDefaultUserAgent()
                }
                request.cookies = [App.createCookie({ name: 'isAdult', value: '1', domain: host })]
                return request
            },
            interceptResponse: async (response: Response): Promise<Response> => {
                return response
            }
        }
    });

    getMangaShareUrl(mangaId: string): string { return `${MH_DOMAIN}/manga/${mangaId}/` }

    async getMangaDetails(mangaId: string): Promise<SourceManga> {
        const request = App.createRequest({
            url: `${MH_DOMAIN}/manga/${mangaId}/`, // without the slash the site redirects to plain http, which Paperback 0.8 blocks
            method: 'GET'
        })

        const response = await this.requestManager.schedule(request, 1)
        const $ = cheerio.load(response.data as string)
        return parseMangaDetails($, mangaId)
    }

    async getChapters(mangaId: string): Promise<Chapter[]> {
        const request = App.createRequest({
            url: `${MH_DOMAIN}/manga/${mangaId}/`, // without the slash the site redirects to plain http, which Paperback 0.8 blocks
            method: 'GET'
        })

        const response = await this.requestManager.schedule(request, 1)
        const $ = cheerio.load(response.data as string)
        return parseChapters($, mangaId)
    }

    async getChapterDetails(mangaId: string, chapterId: string): Promise<ChapterDetails> {
        // MangaHere's readers, then fanfox's, which serve the explicit titles MangaHere blocks on both.
        // A mobile reader lists every page in one response but hides licensed and explicit titles; the desktop reader serves licensed ones.
        let blocked = ''
        for (const [mobile, desktop] of [[MH_MOBILE, MH_DOMAIN], [FF_MOBILE, FF_DOMAIN]]) {
            const roll = await this.requestManager.schedule(App.createRequest({ url: `${mobile}/roll_manga/${mangaId}/${chapterId}/1.html`, method: 'GET' }), 1)
            const pages = parseMobilePages(cheerio.load(roll.data as string))
            if (pages.length) return App.createChapterDetails({ id: chapterId, mangaId, pages })

            const url = `${desktop}/manga/${mangaId}/${chapterId}/1.html`
            const $ = cheerio.load((await this.requestManager.schedule(App.createRequest({ url, method: 'GET' }), 1)).data as string)
            // A blocked page still has the page count, but its pages are placeholders
            const block = $('.detail-block-content').text().trim()
            if (!block && $.html().includes('var imagecount')) return parseChapterDetails($, mangaId, chapterId, url, this)
            blocked = block || blocked // keeps MangaHere's reason when fanfox lacks the chapter (some sit under another volume or title id there)
        }
        throw new Error(`MangaHere: ${blocked || 'no pages for this chapter on MangaHere or fanfox'}`)
    }

    async getHomePageSections(sectionCallback: (section: HomeSection) => void): Promise<void> {
        const request = App.createRequest({
            url: MH_DOMAIN,
            method: 'GET'
        })

        const response = await this.requestManager.schedule(request, 1)
        const $ = cheerio.load(response.data as string)
        parseHomeSections($, sectionCallback)
    }

    async getViewMoreItems(homepageSectionId: string, metadata: any): Promise<PagedResults> {
        const page: number = metadata?.page ?? 1
        let param = ''

        switch (homepageSectionId) {
            case 'hot_release':
                param = 'hot/'
                break
            case 'new_manga':
                param = `directory/${page}.htm?news`
                break
            case 'latest_updates':
                param = `latest/${page}/`
                break
            default:
                throw new Error(`Invalid homeSectionId | ${homepageSectionId}`)
        }

        const request = App.createRequest({
            url: `${MH_DOMAIN}/${param}`,
            method: 'GET'
        })

        const response = await this.requestManager.schedule(request, 1)
        const $ = cheerio.load(response.data as string)
        const manga = parseViewMore($, homepageSectionId)

        metadata = !isLastPage($) ? { page: page + 1 } : undefined
        return App.createPagedResults({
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
            .addQueryParameter('genres', query.includedTags?.map((x: Tag) => x.id).join('%2C'))
            .buildUrl()

        const request = App.createRequest({
            url: url,
            method: 'GET'
        })

        const response = await this.requestManager.schedule(request, 1)
        const $ = cheerio.load(response.data as string)
        const manga = parseSearch($)

        metadata = !isLastPage($) ? { page: page + 1 } : undefined
        return App.createPagedResults({
            results: manga,
            metadata
        })
    }

    async getSearchTags(): Promise<TagSection[]> {
        const request = App.createRequest({
            url: `${MH_DOMAIN}/search?`,
            method: 'GET'
        })

        const response = await this.requestManager.schedule(request, 1)
        const $ = cheerio.load(response.data as string)
        return parseTags($)
    }
}
