import {
    Chapter,
    ChapterDetails,
    HomeSection,
    SourceManga,
    PartialSourceManga,
    HomeSectionType
} from '@paperback/types'

import { decode as decodeHTMLEntity } from 'html-entities'
import { CheerioAPI } from 'cheerio'

// Layout of the 2026 redesign. Every comic card has a cover <img> whose src is
// https://cdn.readcomicsonline.ru/uploads/manga/<comic id>/cover/... and whose alt is the title.
const coverFor = (id: string): string => `https://cdn.readcomicsonline.ru/uploads/manga/${id}/cover/cover_250x350.jpg`
const idFromCover = (src: string): string => src.match(/\/uploads\/manga\/([^/]+)\/cover\//)?.[1] ?? ''
const idFromLink = (href: string): string => href.match(/\/comic\/([^/?#]+)/)?.[1] ?? ''

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
// "09 Dec 2026", parsed by hand: JavaScriptCore's Date parser is stricter than Node's
export const parseDate = (text: string): Date => {
    const match = text.match(/(\d{1,2}) ([A-Za-z]{3})[a-z]* (\d{4})/)
    const month = MONTHS.indexOf(match?.[2]?.toLowerCase() ?? '')
    return match && month >= 0 ? new Date(Date.UTC(Number(match[3]), month, Number(match[1]))) : new Date()
}

export const parseMangaDetails = ($: CheerioAPI, mangaId: string): SourceManga => {
    const tags = $('a[href*="/comic-list/category/"]', 'main dl').toArray()
        .map(tag => ({ id: $(tag).attr('href')?.split('/').pop() ?? '', label: $(tag).text().trim() }))
        .filter(tag => tag.id && tag.label)
    const completed = $('main span').toArray().some(span => $(span).text().trim().toUpperCase() === 'COMPLETED')

    return App.createSourceManga({
        id: mangaId,
        mangaInfo: App.createMangaInfo({
            titles: [$('main h1').first().text().trim()],
            image: $('main img[src*="/cover/"]').first().attr('src') ?? coverFor(mangaId),
            status: completed ? 'Completed' : 'Ongoing',
            author: $('main span.rc-chip').first().text().trim(), // the publisher, e.g. "Marvel Comics"
            tags: [App.createTagSection({ id: '0', label: 'genres', tags: tags.map(tag => App.createTag(tag)) })],
            desc: $('main h3:contains("Synopsis")').parent().next().text().trim()
        })
    })
}

export const parseChapters = ($: CheerioAPI, mangaId: string): Chapter[] => {
    const links = $('a[href*="/comic/"]', $('main h2:contains("Chapters")').parent()).toArray()
    const chapters = links.map((link, index) => {
        const id = $(link).attr('href')?.split('/').pop() ?? ''
        return App.createChapter({
            id,
            name: $('span.text-brand-400', link).text().trim() || id, // "#42", "#Annual 2026"
            chapNum: Number(id) || 0, // specials like "Annual2026" have no number
            time: parseDate($('span.text-xs', link).text()),
            langCode: '🇬🇧',
            sortingIndex: links.length - index // keep the site's order, specials included
        })
    }).filter(chapter => chapter.id)

    if (chapters.length == 0) {
        throw new Error(`Couldn't find any chapters for mangaId: ${mangaId}!`)
    }
    return chapters
}

export const parseChapterDetails = ($: CheerioAPI, mangaId: string, chapterId: string): ChapterDetails => {
    const pages = $('img[src*="/uploads/manga/"][src*="/chapters/"]').toArray().map(img => $(img).attr('src') ?? '')
    return App.createChapterDetails({
        id: chapterId,
        mangaId: mangaId,
        pages: pages.filter((page, index) => page && pages.indexOf(page) === index) // page 1 also appears as the big reader image
    })
}

// Comic cards (home carousels, latest releases, comic list): id and title from the cover <img>,
// subtitle from the card's latest-issue link or "#.." line
const parseCards = ($: CheerioAPI, scope: string): PartialSourceManga[] => {
    const comics: PartialSourceManga[] = []
    for (const img of $('img[src*="/uploads/manga/"][src*="/cover/"]', scope).toArray()) {
        const image = $(img).attr('src') ?? ''
        const id = idFromCover(image)
        const title = $(img).attr('alt')?.trim() ?? ''
        if (!id || !title || comics.some(comic => comic.mangaId === id)) continue

        const card = $(img).closest('a.hot-item, div.release-card, div.grid, div.group')
        const issue = $(`a[href*="/comic/${id}/"]`, card).first().text().trim()
            || $('p', card).toArray().map(p => $(p).text().trim()).find(text => text.startsWith('#'))
            || ''
        comics.push(App.createPartialSourceManga({
            mangaId: id,
            image,
            title,
            subtitle: issue.includes('#') ? issue.slice(issue.lastIndexOf('#')) : undefined
        }))
    }
    return comics
}

export const parseHomeSections = ($: CheerioAPI, sectionCallback: (section: HomeSection) => void): void => {
    // "Most Viewed" is a plain title list in the sidebar; the cover URL follows from the id
    const mostViewed = $('li a[href*="/comic/"]', $('h3:contains("Most Viewed")').closest('div.overflow-hidden')).toArray()
        .map(link => {
            const id = idFromLink($(link).attr('href') ?? '')
            return App.createPartialSourceManga({ mangaId: id, image: coverFor(id), title: $('span', link).first().text().trim(), subtitle: undefined })
        })
        .filter(comic => comic.mangaId && comic.title)

    const sections = [
        { id: 'hot_comic', title: 'Hot Comics', containsMoreItems: false, items: parseCards($, 'a.hot-item') },
        { id: 'latest_comic', title: 'Latest Releases', containsMoreItems: true, items: parseCards($, 'div.release-card') },
        { id: 'popular_comic', title: 'Most Viewed', containsMoreItems: true, items: mostViewed }
    ]
    for (const section of sections) {
        sectionCallback(App.createHomeSection({ ...section, type: HomeSectionType.singleRowNormal }))
    }
}

export const parseViewMore = ($: CheerioAPI): PartialSourceManga[] => parseCards($, 'main')

export const parseSearch = (data: string): PartialSourceManga[] => {
    const comics: PartialSourceManga[] = []
    for (const item of JSON.parse(data).suggestions ?? []) {
        const id = String(item.data ?? '')
        if (!id || !item.value || comics.some(comic => comic.mangaId === id)) continue
        comics.push(App.createPartialSourceManga({
            mangaId: id,
            image: item.cover || coverFor(id),
            title: decodeHTMLEntity(String(item.value)),
            subtitle: undefined
        }))
    }
    return comics
}

export const isLastPage = ($: CheerioAPI): boolean => $('a[rel="next"]').length === 0
