import {
    Source,
    Manga,
    MangaStatus,
    MangaTile,
    Chapter,
    ChapterDetails,
    HomeSection,
    LanguageCode,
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

const MR_DOMAIN = 'https://mangareader.site'
// MangaReader's API serves its sister site MangaHub's catalog ("m01") too. That catalog holds MangaReader's
// own ("mr01") plus manhwa, manhua and newer manga, so the source reads it. Its title pages are on
// mangahub.io only: mangareader.site answers 404 for its ids.
const MR_API = `${MR_DOMAIN}/graphql`
const MANGAHUB = 'https://mangahub.io'
const USER_AGENT = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1'
const PAGE_SIZE = 30
const TILE = 'slug,title,image'

export const MangaReaderInfo: SourceInfo = {
    version: '1.0.0',
    name: 'MangaReader',
    icon: 'icon.png',
    author: 'Joost-van-Grieken',
    authorWebsite: 'https://github.com/Joost-van-Grieken',
    description: 'Extension that pulls manga from MangaReader.',
    contentRating: ContentRating.MATURE,
    websiteBaseURL: MR_DOMAIN,
    sourceTags: [
        {
            text: 'Notifications',
            type: TagType.GREEN
        }
    ]
}

const STATUS: Record<string, MangaStatus> = {
    ongoing: MangaStatus.ONGOING,
    completed: MangaStatus.COMPLETED,
    hiatus: MangaStatus.HIATUS,
    cancelled: MangaStatus.ABANDONED
}
const cover = (image: string | undefined): string => image ? `https://thumb.mghcdn.com/${image}` : ''
const tileOf = (manga: any): MangaTile => createMangaTile({
    id: manga.slug,
    image: cover(manga.image),
    title: createIconText({ text: manga.title })
})
const paged = (items: any[], offset: number): PagedResults => createPagedResults({
    results: items.map(tileOf),
    metadata: items.length < PAGE_SIZE ? undefined : { offset: offset + PAGE_SIZE }
})

export class MangaReader extends Source {

    requestManager = createRequestManager({
        requestsPerSecond: 1, // the API's Cloudflare rate limit blocks bursts of about 20 requests
        requestTimeout: 20000,
        interceptor: {
            interceptRequest: async (request: Request): Promise<Request> => {
                request.headers = { ...(request.headers ?? {}), 'user-agent': USER_AGENT, 'referer': `${MR_DOMAIN}/` }
                return request
            },
            interceptResponse: async (response: Response): Promise<Response> => response
        }
    })

    override getMangaShareUrl(mangaId: string): string { return `${MANGAHUB}/manga/${mangaId}` }

    async getMangaDetails(mangaId: string): Promise<Manga> {
        const { manga } = await this.api('query($slug:String){manga(x:m01,slug:$slug){title,status,image,author,artist,genres,description,alternativeTitle}}', { slug: mangaId })
        const split = (text: string | null, separator: string): string[] => (text ?? '').split(separator).map(part => part.trim()).filter(Boolean)
        return createManga({
            id: mangaId,
            titles: [manga.title, ...split(manga.alternativeTitle, ';')],
            image: cover(manga.image),
            status: STATUS[manga.status] ?? MangaStatus.UNKNOWN,
            author: manga.author ?? '',
            artist: manga.artist ?? '',
            desc: manga.description ?? '',
            tags: [createTagSection({
                id: '0',
                label: 'genres',
                tags: split(manga.genres, ',').map(genre => createTag({ id: genre.toLowerCase().replace(/\s+/g, '-'), label: genre }))
            })]
        })
    }

    async getChapters(mangaId: string): Promise<Chapter[]> {
        const { manga } = await this.api('query($slug:String){manga(x:m01,slug:$slug){chapters{number,title,date}}}', { slug: mangaId })
        return manga.chapters.map((chapter: any) => createChapter({
            id: String(chapter.number),
            mangaId,
            chapNum: chapter.number,
            name: chapter.title ?? '',
            langCode: LanguageCode.ENGLISH,
            time: new Date(chapter.date)
        })).reverse() // newest first
    }

    async getChapterDetails(mangaId: string, chapterId: string): Promise<ChapterDetails> {
        const { chapter } = await this.api('query($slug:String!,$number:Float!){chapter(x:m01,slug:$slug,number:$number){pages}}', { slug: mangaId, number: Number(chapterId) })
        const pages = JSON.parse(chapter.pages) // {"p":"one-piece/1/","i":["1.jpg","2.jpg",...]}
        return createChapterDetails({
            id: chapterId,
            mangaId,
            pages: pages.i.map((file: string) => `https://imgx.mghcdn.com/${pages.p}${file}`),
            longStrip: false
        })
    }

    // The API filters by one genre at a time
    async getSearchResults(query: SearchRequest, metadata: any): Promise<PagedResults> {
        return this.search('POPULAR', metadata, query.title?.trim() ?? '', query.includedTags?.[0]?.id ?? 'all')
    }

    override async getSearchTags(): Promise<TagSection[]> {
        const { genres } = await this.api('{genres{title,slug}}')
        return [createTagSection({ id: '0', label: 'genres', tags: genres.map((genre: any) => createTag({ id: genre.slug, label: genre.title })) })]
    }

    override async getHomePageSections(sectionCallback: (section: HomeSection) => void): Promise<void> {
        // The site's own "Popular Updates" list: 20 titles, no paging
        const { latestPopular } = await this.api(`{latestPopular(x:m01){${TILE}}}`)
        sectionCallback(createHomeSection({ id: 'popular_updates', title: 'Popular Updates', items: latestPopular.map(tileOf) }))
        // A "New" section is left out: the site adds covers to new titles later
        for (const section of [
            createHomeSection({ id: 'popular', title: 'Popular', view_more: true }),
            createHomeSection({ id: 'latest', title: 'Latest Updates', view_more: true })
        ]) {
            section.items = (await this.getViewMoreItems(section.id, undefined)).results
            sectionCallback(section)
        }
    }

    override async getViewMoreItems(homepageSectionId: string, metadata: any): Promise<PagedResults> {
        switch (homepageSectionId) {
            case 'popular': return this.search('POPULAR', metadata)
            case 'latest': {
                const offset: number = metadata?.offset ?? 0
                const { latest } = await this.api(`{latest(x:m01,limit:${PAGE_SIZE},offset:${offset}){${TILE}}}`)
                return paged(latest, offset)
            }
            default: throw new Error(`Invalid homeSectionId | ${homepageSectionId}`)
        }
    }

    // One request per 30 titles: one aliased lookup per title
    override async filterUpdatedManga(mangaUpdatesFoundCallback: (updates: MangaUpdates) => void, time: Date, ids: string[]): Promise<void> {
        for (let i = 0; i < ids.length; i += PAGE_SIZE) {
            const batch = ids.slice(i, i + PAGE_SIZE)
            const data = await this.api(
                `query(${batch.map((_, j) => `$s${j}:String`).join(',')}){${batch.map((_, j) => `m${j}:manga(x:m01,slug:$s${j}){updatedDate}`).join(' ')}}`,
                Object.fromEntries(batch.map((id, j) => [`s${j}`, id]))
            )
            const updated = batch.filter((_, j) => data[`m${j}`] && new Date(data[`m${j}`].updatedDate) > time)
            if (updated.length) mangaUpdatesFoundCallback(createMangaUpdates({ ids: updated }))
        }
    }

    private async search(mod: string, metadata: any, q = '', genre = 'all'): Promise<PagedResults> {
        const offset: number = metadata?.offset ?? 0
        const { search } = await this.api(`query($q:String,$genre:String){search(x:m01,q:$q,genre:$genre,mod:${mod},limit:${PAGE_SIZE},offset:${offset}){rows{${TILE}}}}`, { q, genre })
        return paged(search.rows, offset)
    }

    // Returns the response's data; throws when it holds nothing (a batch can come back partly empty)
    private async api(query: string, variables: Record<string, unknown> = {}): Promise<any> {
        const response = await this.requestManager.schedule(createRequestObject({
            url: MR_API,
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            data: JSON.stringify({ query, variables })
        }), 1)
        if (response.status === 429) throw new Error('MangaReader: too many requests, try again in a minute')
        let json: any
        try {
            json = typeof response.data === 'string' ? JSON.parse(response.data) : response.data
        } catch {
            json = undefined
        }
        const data = json?.data ?? {}
        if (!Object.values(data).some(Boolean)) throw new Error(`MangaReader: ${json?.errors?.[0]?.message ?? `HTTP ${response.status}`}`)
        return data
    }
}
