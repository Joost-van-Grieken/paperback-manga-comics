import {
    Chapter,
    ChapterDetails,
    HomeSection,
    LanguageCode,
    Manga,
    MangaStatus,
    MangaTile
} from 'paperback-extensions-common'

import entities = require('entities')

// Layout of the 2026 redesign. Every comic card has a cover <img> whose src is
// https://cdn.readcomicsonline.ru/uploads/manga/<comic id>/cover/... and whose alt is the title.
const coverFor = (id: string): string => `https://cdn.readcomicsonline.ru/uploads/manga/${id}/cover/cover_250x350.jpg`
const idFromCover = (src: string): string => src.match(/\/uploads\/manga\/([^/]+)\/cover\//)?.[1] ?? ''
const idFromLink = (href: string): string => href.match(/\/comic\/([^/?#]+)/)?.[1] ?? ''
const COVER_IMG = 'img[src*="/uploads/manga/"][src*="/cover/"]'

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
// "09 Dec 2026", parsed by hand: JavaScriptCore's Date parser is stricter than Node's
export const parseDate = (text: string): Date => {
    const match = text.match(/(\d{1,2}) ([A-Za-z]{3})[a-z]* (\d{4})/)
    const month = MONTHS.indexOf(match?.[2]?.toLowerCase() ?? '')
    return match && month >= 0 ? new Date(Date.UTC(Number(match[3]), month, Number(match[1]))) : new Date()
}

export const parseMangaDetails = ($: CheerioStatic, mangaId: string): Manga => {
    const tags = $('a[href*="/comic-list/category/"]', 'main dl').toArray()
        .map(tag => ({ id: $(tag).attr('href')?.split('/').pop() ?? '', label: $(tag).text().trim() }))
        .filter(tag => tag.id && tag.label)
    const completed = $('main span').toArray().some(span => $(span).text().trim().toUpperCase() === 'COMPLETED')
    const publisher = $('main span.rc-chip').first().text().trim() // e.g. "Marvel Comics"

    return createManga({
        id: mangaId,
        titles: [$('main h1').first().text().trim()],
        image: $('main img[src*="/cover/"]').first().attr('src') ?? coverFor(mangaId),
        status: completed ? MangaStatus.COMPLETED : MangaStatus.ONGOING,
        author: publisher,
        artist: publisher,
        tags: [createTagSection({ id: '0', label: 'genres', tags: tags.map(tag => createTag(tag)) })],
        desc: $('main h3:contains("Synopsis")').parent().next().text().trim()
    })
}

export const parseChapters = ($: CheerioStatic, mangaId: string): Chapter[] => {
    const links = $('a[href*="/comic/"]', $('main h2:contains("Chapters")').parent()).toArray()
    const chapters: Chapter[] = []
    links.forEach((link, index) => {
        const id = $(link).attr('href')?.split('/').pop() ?? ''
        if (!id) return
        chapters.push(createChapter({
            id,
            mangaId,
            name: $('span.text-brand-400', link).text().trim() || id, // "#42", "#Annual 2026"
            chapNum: Number(id) || 0, // specials like "Annual2026" have no number
            time: parseDate($('span.text-xs', link).text()),
            langCode: LanguageCode.ENGLISH,
            // @ts-ignore: not in the 0.6 types, but the app keeps the site's order with it (specials included)
            sortingIndex: links.length - index
        }))
    })

    if (chapters.length == 0) {
        throw new Error(`Couldn't find any chapters for mangaId: ${mangaId}!`)
    }
    return chapters
}

export const parseChapterDetails = ($: CheerioStatic, mangaId: string, chapterId: string): ChapterDetails => {
    const pages = $('img[src*="/uploads/manga/"][src*="/chapters/"]').toArray().map(img => $(img).attr('src') ?? '')
    return createChapterDetails({
        id: chapterId,
        mangaId: mangaId,
        pages: pages.filter((page, index) => page && pages.indexOf(page) === index), // page 1 also appears as the big reader image
        longStrip: false
    })
}

// Comic cards (home carousels, latest releases, comic list): id and title from the cover <img>,
// subtitle from the card's latest-issue link or "#.." line
const parseCards = ($: CheerioStatic, scope: string): MangaTile[] => {
    const comics: MangaTile[] = []
    const ids: string[] = []
    for (const img of $(COVER_IMG, scope).toArray()) {
        const image = $(img).attr('src') ?? ''
        const id = idFromCover(image)
        const title = $(img).attr('alt')?.trim() ?? ''
        if (!id || !title || ids.includes(id)) continue
        ids.push(id)

        const card = $(img).closest('a.hot-item, div.release-card, div.grid, div.group')
        const issue = $(`a[href*="/comic/${id}/"]`, card).first().text().trim()
            || $('p', card).toArray().map(p => $(p).text().trim()).find(text => text.startsWith('#'))
            || ''
        comics.push(createMangaTile({
            id,
            image,
            title: createIconText({ text: title }),
            subtitleText: createIconText({ text: issue.includes('#') ? issue.slice(issue.lastIndexOf('#')) : '' })
        }))
    }
    return comics
}

export const parseHomeSections = ($: CheerioStatic, sectionCallback: (section: HomeSection) => void): void => {
    // "Most Viewed" is a plain title list in the sidebar; the cover URL follows from the id
    const mostViewed: MangaTile[] = []
    for (const link of $('li a[href*="/comic/"]', $('h3:contains("Most Viewed")').closest('div.overflow-hidden')).toArray()) {
        const id = idFromLink($(link).attr('href') ?? '')
        const title = $('span', link).first().text().trim()
        if (!id || !title) continue
        mostViewed.push(createMangaTile({ id, image: coverFor(id), title: createIconText({ text: title }) }))
    }

    const sections = [
        { section: createHomeSection({ id: 'hot_comic', title: 'Hot Comics', view_more: false }), items: parseCards($, 'a.hot-item') },
        { section: createHomeSection({ id: 'latest_comic', title: 'Latest Releases', view_more: true }), items: parseCards($, 'div.release-card') },
        { section: createHomeSection({ id: 'popular_comic', title: 'Most Viewed', view_more: true }), items: mostViewed }
    ]
    for (const { section, items } of sections) {
        section.items = items
        sectionCallback(section)
    }
}

export const parseViewMore = ($: CheerioStatic): MangaTile[] => parseCards($, 'main')

export const parseSearch = (data: string): MangaTile[] => {
    const comics: MangaTile[] = []
    const ids: string[] = []
    for (const item of JSON.parse(data).suggestions ?? []) {
        const id = String(item.data ?? '')
        if (!id || !item.value || ids.includes(id)) continue
        ids.push(id)
        comics.push(createMangaTile({
            id,
            image: item.cover || coverFor(id),
            title: createIconText({ text: entities.decodeHTML(String(item.value)) })
        }))
    }
    return comics
}

export interface UpdatedManga {
    ids: string[],
    loadMore: boolean;
}

// /latest-release lists issue releases, newest first
export const parseUpdatedManga = ($: CheerioStatic, time: Date, ids: string[]): UpdatedManga => {
    const updated: string[] = []
    let loadMore = !isLastPage($)
    for (const img of $(COVER_IMG, 'main').toArray()) {
        const id = idFromCover($(img).attr('src') ?? '')
        const released = parseDate($('span.text-xs', $(img).closest('div.grid')).last().text())
        if (released.getTime() + 24 * 3600 * 1000 <= time.getTime()) { // dates are whole days: keep the day of `time` itself
            loadMore = false
            break
        }
        if (ids.includes(id) && !updated.includes(id)) updated.push(id)
    }
    return { ids: updated, loadMore }
}

export const isLastPage = ($: CheerioStatic): boolean => $('a[rel="next"]').length === 0
