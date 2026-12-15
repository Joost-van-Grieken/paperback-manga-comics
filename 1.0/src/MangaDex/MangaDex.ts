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
    Tag,
    TagType,
    TagSection,
    ContentRating,
    Request,
    Response
} from 'paperback-extensions-common'

const MD_DOMAIN = 'https://mangadex.org'
const MD_API = 'https://api.mangadex.org'
// MangaDex answers 403 to browser user agents, on the API and on cover images
const USER_AGENT = 'Paperback-iOS (paperback-manga-comics)'
const SAFE = 'contentRating[]=safe&contentRating[]=suggestive'
const ALL_RATINGS = `${SAFE}&contentRating[]=erotica&contentRating[]=pornographic` // for titles already in a library
const LIST = `includes[]=cover_art&availableTranslatedLanguage[]=en&${SAFE}`
const FEED = `translatedLanguage[]=en&includeExternalUrl=0&includeEmptyPages=0&includeFuturePublishAt=0&includes[]=scanlation_group&order[volume]=desc&order[chapter]=desc&${ALL_RATINGS}`
// Licensed titles often keep only unavailable (removed) English chapters or links to the official site.
// Checking every title in a list would cost a request per title, so the title's page explains it instead.
const NO_CHAPTERS = 'MangaDex has no English chapters of this title to read: it removed them after a publisher licensed the title, or it only links to the official release. Search for the title in another source.\n\n'
const PAGE_SIZE = 30
const MAX_WINDOW = 10000 // MangaDex refuses offset + limit above this

export const MangaDexInfo: SourceInfo = {
    version: '1.0.1',
    name: 'MangaDex',
    icon: 'icon.png',
    author: 'Joost-van-Grieken',
    authorWebsite: 'https://github.com/Joost-van-Grieken',
    description: 'Extension that pulls manga from MangaDex (English chapters).',
    contentRating: ContentRating.MATURE,
    websiteBaseURL: MD_DOMAIN,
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

const localized = (text: Record<string, string> | undefined): string => text?.en ?? Object.values(text ?? {})[0] ?? ''
const titleOf = (attributes: any): string => attributes.title.en ?? attributes.altTitles?.find((title: any) => title.en)?.en ?? localized(attributes.title)
const coverOf = (manga: any): string => {
    const file = manga.relationships?.find((relation: any) => relation.type === 'cover_art')?.attributes?.fileName
    return file ? `https://uploads.mangadex.org/covers/${manga.id}/${file}.512.jpg` : ''
}
const tileOf = (manga: any): MangaTile => createMangaTile({
    id: manga.id,
    image: coverOf(manga),
    title: createIconText({ text: titleOf(manga.attributes) })
})
const idList = (ids: string[]): string => ids.map(id => `ids[]=${id}`).join('&')

export class MangaDex extends Source {

    requestManager = createRequestManager({
        requestsPerSecond: 4,
        requestTimeout: 20000,
        interceptor: {
            interceptRequest: async (request: Request): Promise<Request> => {
                request.headers = { ...(request.headers ?? {}), 'user-agent': USER_AGENT }
                return request
            },
            interceptResponse: async (response: Response): Promise<Response> => response
        }
    })

    override getMangaShareUrl(mangaId: string): string { return `${MD_DOMAIN}/title/${mangaId}` }

    async getMangaDetails(mangaId: string): Promise<Manga> {
        const [{ data: manga }, readable] = await Promise.all([
            this.api(`/manga/${mangaId}?includes[]=cover_art&includes[]=author&includes[]=artist`),
            this.api(`/manga/${mangaId}/feed?${FEED}&limit=1`)
        ])
        const attributes = manga.attributes
        const names = (type: string): string => manga.relationships
            .filter((relation: any) => relation.type === type && relation.attributes)
            .map((relation: any) => relation.attributes.name)
            .join(', ')
        const titles: string[] = [titleOf(attributes), ...Object.values(attributes.title), ...attributes.altTitles.flatMap((title: any) => Object.values(title))]
        return createManga({
            id: mangaId,
            titles: titles.filter((title, index) => title && titles.indexOf(title) === index),
            image: coverOf(manga),
            status: STATUS[attributes.status] ?? MangaStatus.UNKNOWN,
            author: names('author'),
            artist: names('artist'),
            desc: (readable.total ? '' : NO_CHAPTERS) + localized(attributes.description),
            tags: [createTagSection({ id: '0', label: 'genres', tags: attributes.tags.map((tag: any) => createTag({ id: tag.id, label: localized(tag.attributes.name) })) })]
        })
    }

    async getChapters(mangaId: string): Promise<Chapter[]> {
        const chapters: Chapter[] = []
        for (let offset = 0, total = 1; offset < Math.min(total, MAX_WINDOW); offset += 500) {
            const json = await this.api(`/manga/${mangaId}/feed?${FEED}&limit=500&offset=${offset}`)
            total = json.total
            for (const chapter of json.data) {
                const attributes = chapter.attributes
                chapters.push(createChapter({
                    id: chapter.id,
                    mangaId,
                    chapNum: Number(attributes.chapter) || 0,
                    volume: Number(attributes.volume) || undefined,
                    name: attributes.title ?? '',
                    langCode: LanguageCode.ENGLISH,
                    group: chapter.relationships.find((relation: any) => relation.type === 'scanlation_group')?.attributes?.name,
                    time: new Date(attributes.readableAt ?? attributes.publishAt)
                }))
            }
        }
        return chapters // empty for licensed titles, see NO_CHAPTERS
    }

    async getChapterDetails(mangaId: string, chapterId: string): Promise<ChapterDetails> {
        const { baseUrl, chapter } = await this.api(`/at-home/server/${chapterId}`)
        return createChapterDetails({
            id: chapterId,
            mangaId,
            pages: chapter.data.map((file: string) => `${baseUrl}/data/${chapter.hash}/${file}`),
            longStrip: false
        })
    }

    async getSearchResults(query: SearchRequest, metadata: any): Promise<PagedResults> {
        const title = query.title?.trim()
        const tags = (key: string, list: Tag[] = []): string => list.map(tag => `&${key}[]=${tag.id}`).join('')
        const order = title ? `&title=${encodeURIComponent(title)}&order[relevance]=desc` : '&order[followedCount]=desc'
        return this.page(`/manga?${LIST}${order}${tags('includedTags', query.includedTags)}${tags('excludedTags', query.excludedTags)}`, metadata)
    }

    override async getSearchTags(): Promise<TagSection[]> {
        const { data } = await this.api('/manga/tag')
        const groups: Record<string, Tag[]> = {}
        for (const tag of data) {
            (groups[tag.attributes.group] ??= []).push(createTag({ id: tag.id, label: localized(tag.attributes.name) }))
        }
        return Object.entries(groups).map(([group, tags]) => createTagSection({
            id: group,
            label: group.charAt(0).toUpperCase() + group.slice(1), // genre, theme, format, content
            tags: tags.sort((a, b) => a.label.localeCompare(b.label))
        }))
    }

    override async getHomePageSections(sectionCallback: (section: HomeSection) => void): Promise<void> {
        const sections = [
            createHomeSection({ id: 'latest', title: 'Latest Updates', view_more: true }),
            createHomeSection({ id: 'popular', title: 'Popular', view_more: true }),
            createHomeSection({ id: 'recent', title: 'Recently Added', view_more: true })
        ]
        for (const section of sections) {
            section.items = (await this.getViewMoreItems(section.id, undefined)).results
            sectionCallback(section)
        }
    }

    override async getViewMoreItems(homepageSectionId: string, metadata: any): Promise<PagedResults> {
        switch (homepageSectionId) {
            case 'latest': return this.latestUpdates(metadata)
            case 'popular': return this.page(`/manga?${LIST}&order[followedCount]=desc`, metadata)
            case 'recent': return this.page(`/manga?${LIST}&order[createdAt]=desc`, metadata)
            default: throw new Error(`Invalid homeSectionId | ${homepageSectionId}`)
        }
    }

    // MangaDex can't filter a list of titles by update time, so look up each title's latest upload
    // (any language) and when it became readable: 2 requests per 100 titles. A non-English upload
    // only makes the app refresh that title's chapters.
    override async filterUpdatedManga(mangaUpdatesFoundCallback: (updates: MangaUpdates) => void, time: Date, ids: string[]): Promise<void> {
        for (let i = 0; i < ids.length; i += 100) {
            const manga = (await this.api(`/manga?${idList(ids.slice(i, i + 100))}&limit=100&${ALL_RATINGS}`)).data
            const titleOfChapter: Record<string, string> = {}
            for (const title of manga) {
                if (title.attributes.latestUploadedChapter) titleOfChapter[title.attributes.latestUploadedChapter] = title.id
            }
            const chapterIds = Object.keys(titleOfChapter)
            if (!chapterIds.length) continue
            const chapters = (await this.api(`/chapter?${idList(chapterIds)}&limit=100&${ALL_RATINGS}`)).data
            const updated: string[] = chapters
                .filter((chapter: any) => new Date(chapter.attributes.readableAt ?? chapter.attributes.publishAt) > time)
                .map((chapter: any) => titleOfChapter[chapter.id])
            if (updated.length) mangaUpdatesFoundCallback(createMangaUpdates({ ids: updated }))
        }
    }

    // Titles with the newest English chapters. A chapter list can't include its title's cover,
    // so the covers come from a second request.
    private async latestUpdates(metadata: any): Promise<PagedResults> {
        const offset: number = metadata?.offset ?? 0
        const chapters = await this.api(`/chapter?translatedLanguage[]=en&includeExternalUrl=0&includeEmptyPages=0&order[readableAt]=desc&${SAFE}&limit=100&offset=${offset}`)
        const ids: string[] = chapters.data
            .map((chapter: any) => chapter.relationships.find((relation: any) => relation.type === 'manga')?.id)
            .filter((id: string | undefined, index: number, all: string[]) => id && all.indexOf(id) === index)
        const manga = ids.length ? (await this.api(`/manga?${idList(ids)}&includes[]=cover_art&limit=100&${SAFE}`)).data : []
        const next = offset + 100
        return createPagedResults({
            results: ids.map(id => manga.find((title: any) => title.id === id)).filter(Boolean).map(tileOf),
            metadata: next < chapters.total && next + 100 <= MAX_WINDOW ? { offset: next } : undefined
        })
    }

    private async page(path: string, metadata: any): Promise<PagedResults> {
        const offset: number = metadata?.offset ?? 0
        const json = await this.api(`${path}&limit=${PAGE_SIZE}&offset=${offset}`)
        const next = offset + PAGE_SIZE
        return createPagedResults({
            results: json.data.map(tileOf),
            metadata: next < json.total && next + PAGE_SIZE <= MAX_WINDOW ? { offset: next } : undefined
        })
    }

    private async api(path: string): Promise<any> {
        const response = await this.requestManager.schedule(createRequestObject({ url: `${MD_API}${path}`, method: 'GET' }), 1)
        let json: any
        try {
            json = typeof response.data === 'string' ? JSON.parse(response.data) : response.data
        } catch {
            json = undefined
        }
        if (json?.result !== 'ok') throw new Error(`MangaDex: ${json?.errors?.[0]?.detail ?? `HTTP ${response.status}`}`)
        return json
    }
}
