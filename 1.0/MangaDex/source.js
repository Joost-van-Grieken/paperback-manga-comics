(function(f){if(typeof exports==="object"&&typeof module!=="undefined"){module.exports=f()}else if(typeof define==="function"&&define.amd){define([],f)}else{var g;if(typeof window!=="undefined"){g=window}else if(typeof global!=="undefined"){g=global}else if(typeof self!=="undefined"){g=self}else{g=this}g.Sources = f()}})(function(){var define,module,exports;return (function(){function r(e,n,t){function o(i,f){if(!n[i]){if(!e[i]){var c="function"==typeof require&&require;if(!f&&c)return c(i,!0);if(u)return u(i,!0);var a=new Error("Cannot find module '"+i+"'");throw a.code="MODULE_NOT_FOUND",a}var p=n[i]={exports:{}};e[i][0].call(p.exports,function(r){var n=e[i][1][r];return o(n||r)},p,p.exports,r,e,n,t)}return n[i].exports}for(var u="function"==typeof require&&require,i=0;i<t.length;i++)o(t[i]);return o}return r})()({1:[function(require,module,exports){

},{}],2:[function(require,module,exports){
"use strict";
/**
 * Request objects hold information for a particular source (see sources for example)
 * This allows us to to use a generic api to make the calls against any source
 */
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.urlEncodeObject = exports.convertTime = exports.Source = void 0;
class Source {
    constructor(cheerio) {
        this.cheerio = cheerio;
    }
    /**
     * @deprecated use {@link Source.getSearchResults getSearchResults} instead
     */
    searchRequest(query, metadata) {
        return this.getSearchResults(query, metadata);
    }
    /**
     * @deprecated use {@link Source.getSearchTags} instead
     */
    getTags() {
        var _a;
        return __awaiter(this, void 0, void 0, function* () {
            // @ts-ignore
            return (_a = this.getSearchTags) === null || _a === void 0 ? void 0 : _a.call(this);
        });
    }
}
exports.Source = Source;
// Many sites use '[x] time ago' - Figured it would be good to handle these cases in general
function convertTime(timeAgo) {
    var _a;
    let time;
    let trimmed = Number(((_a = /\d*/.exec(timeAgo)) !== null && _a !== void 0 ? _a : [])[0]);
    trimmed = (trimmed == 0 && timeAgo.includes('a')) ? 1 : trimmed;
    if (timeAgo.includes('minutes')) {
        time = new Date(Date.now() - trimmed * 60000);
    }
    else if (timeAgo.includes('hours')) {
        time = new Date(Date.now() - trimmed * 3600000);
    }
    else if (timeAgo.includes('days')) {
        time = new Date(Date.now() - trimmed * 86400000);
    }
    else if (timeAgo.includes('year') || timeAgo.includes('years')) {
        time = new Date(Date.now() - trimmed * 31556952000);
    }
    else {
        time = new Date(Date.now());
    }
    return time;
}
exports.convertTime = convertTime;
/**
 * When a function requires a POST body, it always should be defined as a JsonObject
 * and then passed through this function to ensure that it's encoded properly.
 * @param obj
 */
function urlEncodeObject(obj) {
    let ret = {};
    for (const entry of Object.entries(obj)) {
        ret[encodeURIComponent(entry[0])] = encodeURIComponent(entry[1]);
    }
    return ret;
}
exports.urlEncodeObject = urlEncodeObject;

},{}],3:[function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Tracker = void 0;
class Tracker {
    constructor(cheerio) {
        this.cheerio = cheerio;
    }
}
exports.Tracker = Tracker;

},{}],4:[function(require,module,exports){
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    Object.defineProperty(o, k2, { enumerable: true, get: function() { return m[k]; } });
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !exports.hasOwnProperty(p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
__exportStar(require("./Source"), exports);
__exportStar(require("./Tracker"), exports);

},{"./Source":2,"./Tracker":3}],5:[function(require,module,exports){
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    Object.defineProperty(o, k2, { enumerable: true, get: function() { return m[k]; } });
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !exports.hasOwnProperty(p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
__exportStar(require("./base"), exports);
__exportStar(require("./models"), exports);
__exportStar(require("./APIWrapper"), exports);

},{"./APIWrapper":1,"./base":4,"./models":47}],6:[function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });

},{}],7:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],8:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],9:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],10:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],11:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],12:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],13:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],14:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],15:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],16:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],17:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],18:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],19:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],20:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],21:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],22:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],23:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],24:[function(require,module,exports){
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    Object.defineProperty(o, k2, { enumerable: true, get: function() { return m[k]; } });
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !exports.hasOwnProperty(p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
__exportStar(require("./Button"), exports);
__exportStar(require("./Form"), exports);
__exportStar(require("./Header"), exports);
__exportStar(require("./InputField"), exports);
__exportStar(require("./Label"), exports);
__exportStar(require("./Link"), exports);
__exportStar(require("./MultilineLabel"), exports);
__exportStar(require("./NavigationButton"), exports);
__exportStar(require("./OAuthButton"), exports);
__exportStar(require("./Section"), exports);
__exportStar(require("./Select"), exports);
__exportStar(require("./Switch"), exports);
__exportStar(require("./WebViewButton"), exports);
__exportStar(require("./FormRow"), exports);
__exportStar(require("./Stepper"), exports);

},{"./Button":9,"./Form":10,"./FormRow":11,"./Header":12,"./InputField":13,"./Label":14,"./Link":15,"./MultilineLabel":16,"./NavigationButton":17,"./OAuthButton":18,"./Section":19,"./Select":20,"./Stepper":21,"./Switch":22,"./WebViewButton":23}],25:[function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HomeSectionType = void 0;
var HomeSectionType;
(function (HomeSectionType) {
    HomeSectionType["singleRowNormal"] = "singleRowNormal";
    HomeSectionType["singleRowLarge"] = "singleRowLarge";
    HomeSectionType["doubleRow"] = "doubleRow";
    HomeSectionType["featured"] = "featured";
})(HomeSectionType = exports.HomeSectionType || (exports.HomeSectionType = {}));

},{}],26:[function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LanguageCode = void 0;
var LanguageCode;
(function (LanguageCode) {
    LanguageCode["UNKNOWN"] = "_unknown";
    LanguageCode["BENGALI"] = "bd";
    LanguageCode["BULGARIAN"] = "bg";
    LanguageCode["BRAZILIAN"] = "br";
    LanguageCode["CHINEESE"] = "cn";
    LanguageCode["CZECH"] = "cz";
    LanguageCode["GERMAN"] = "de";
    LanguageCode["DANISH"] = "dk";
    LanguageCode["ENGLISH"] = "gb";
    LanguageCode["SPANISH"] = "es";
    LanguageCode["FINNISH"] = "fi";
    LanguageCode["FRENCH"] = "fr";
    LanguageCode["WELSH"] = "gb";
    LanguageCode["GREEK"] = "gr";
    LanguageCode["CHINEESE_HONGKONG"] = "hk";
    LanguageCode["HUNGARIAN"] = "hu";
    LanguageCode["INDONESIAN"] = "id";
    LanguageCode["ISRELI"] = "il";
    LanguageCode["INDIAN"] = "in";
    LanguageCode["IRAN"] = "ir";
    LanguageCode["ITALIAN"] = "it";
    LanguageCode["JAPANESE"] = "jp";
    LanguageCode["KOREAN"] = "kr";
    LanguageCode["LITHUANIAN"] = "lt";
    LanguageCode["MONGOLIAN"] = "mn";
    LanguageCode["MEXIAN"] = "mx";
    LanguageCode["MALAY"] = "my";
    LanguageCode["DUTCH"] = "nl";
    LanguageCode["NORWEGIAN"] = "no";
    LanguageCode["PHILIPPINE"] = "ph";
    LanguageCode["POLISH"] = "pl";
    LanguageCode["PORTUGUESE"] = "pt";
    LanguageCode["ROMANIAN"] = "ro";
    LanguageCode["RUSSIAN"] = "ru";
    LanguageCode["SANSKRIT"] = "sa";
    LanguageCode["SAMI"] = "si";
    LanguageCode["THAI"] = "th";
    LanguageCode["TURKISH"] = "tr";
    LanguageCode["UKRAINIAN"] = "ua";
    LanguageCode["VIETNAMESE"] = "vn";
})(LanguageCode = exports.LanguageCode || (exports.LanguageCode = {}));

},{}],27:[function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MangaStatus = void 0;
var MangaStatus;
(function (MangaStatus) {
    MangaStatus[MangaStatus["ONGOING"] = 1] = "ONGOING";
    MangaStatus[MangaStatus["COMPLETED"] = 0] = "COMPLETED";
    MangaStatus[MangaStatus["UNKNOWN"] = 2] = "UNKNOWN";
    MangaStatus[MangaStatus["ABANDONED"] = 3] = "ABANDONED";
    MangaStatus[MangaStatus["HIATUS"] = 4] = "HIATUS";
})(MangaStatus = exports.MangaStatus || (exports.MangaStatus = {}));

},{}],28:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],29:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],30:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],31:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],32:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],33:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],34:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],35:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],36:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],37:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],38:[function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SearchOperator = void 0;
var SearchOperator;
(function (SearchOperator) {
    SearchOperator["AND"] = "AND";
    SearchOperator["OR"] = "OR";
})(SearchOperator = exports.SearchOperator || (exports.SearchOperator = {}));

},{}],39:[function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ContentRating = void 0;
/**
 * A content rating to be attributed to each source.
 */
var ContentRating;
(function (ContentRating) {
    ContentRating["EVERYONE"] = "EVERYONE";
    ContentRating["MATURE"] = "MATURE";
    ContentRating["ADULT"] = "ADULT";
})(ContentRating = exports.ContentRating || (exports.ContentRating = {}));

},{}],40:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],41:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],42:[function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TagType = void 0;
/**
 * An enumerator which {@link SourceTags} uses to define the color of the tag rendered on the website.
 * Five types are available: blue, green, grey, yellow and red, the default one is blue.
 * Common colors are red for (Broken), yellow for (+18), grey for (Country-Proof)
 */
var TagType;
(function (TagType) {
    TagType["BLUE"] = "default";
    TagType["GREEN"] = "success";
    TagType["GREY"] = "info";
    TagType["YELLOW"] = "warning";
    TagType["RED"] = "danger";
})(TagType = exports.TagType || (exports.TagType = {}));

},{}],43:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],44:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],45:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],46:[function(require,module,exports){
arguments[4][6][0].apply(exports,arguments)
},{"dup":6}],47:[function(require,module,exports){
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    Object.defineProperty(o, k2, { enumerable: true, get: function() { return m[k]; } });
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !exports.hasOwnProperty(p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
__exportStar(require("./Chapter"), exports);
__exportStar(require("./ChapterDetails"), exports);
__exportStar(require("./HomeSection"), exports);
__exportStar(require("./Manga"), exports);
__exportStar(require("./MangaTile"), exports);
__exportStar(require("./RequestObject"), exports);
__exportStar(require("./SearchRequest"), exports);
__exportStar(require("./TagSection"), exports);
__exportStar(require("./SourceTag"), exports);
__exportStar(require("./Languages"), exports);
__exportStar(require("./Constants"), exports);
__exportStar(require("./MangaUpdate"), exports);
__exportStar(require("./PagedResults"), exports);
__exportStar(require("./ResponseObject"), exports);
__exportStar(require("./RequestManager"), exports);
__exportStar(require("./RequestHeaders"), exports);
__exportStar(require("./SourceInfo"), exports);
__exportStar(require("./SourceStateManager"), exports);
__exportStar(require("./RequestInterceptor"), exports);
__exportStar(require("./DynamicUI"), exports);
__exportStar(require("./TrackedManga"), exports);
__exportStar(require("./SourceManga"), exports);
__exportStar(require("./TrackedMangaChapterReadAction"), exports);
__exportStar(require("./TrackerActionQueue"), exports);
__exportStar(require("./SearchField"), exports);
__exportStar(require("./RawData"), exports);

},{"./Chapter":6,"./ChapterDetails":7,"./Constants":8,"./DynamicUI":24,"./HomeSection":25,"./Languages":26,"./Manga":27,"./MangaTile":28,"./MangaUpdate":29,"./PagedResults":30,"./RawData":31,"./RequestHeaders":32,"./RequestInterceptor":33,"./RequestManager":34,"./RequestObject":35,"./ResponseObject":36,"./SearchField":37,"./SearchRequest":38,"./SourceInfo":39,"./SourceManga":40,"./SourceStateManager":41,"./SourceTag":42,"./TagSection":43,"./TrackedManga":44,"./TrackedMangaChapterReadAction":45,"./TrackerActionQueue":46}],48:[function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MangaDex = exports.MangaDexInfo = void 0;
const paperback_extensions_common_1 = require("paperback-extensions-common");
const MD_DOMAIN = 'https://mangadex.org';
const MD_API = 'https://api.mangadex.org';
// MangaDex answers 403 to browser user agents, on the API and on cover images
const USER_AGENT = 'Paperback-iOS (paperback-manga-comics)';
const SAFE = 'contentRating[]=safe&contentRating[]=suggestive';
const ALL_RATINGS = `${SAFE}&contentRating[]=erotica&contentRating[]=pornographic`; // for titles already in a library
const LIST = `includes[]=cover_art&availableTranslatedLanguage[]=en&${SAFE}`;
const FEED = `translatedLanguage[]=en&includeExternalUrl=0&includeEmptyPages=0&includeFuturePublishAt=0&includes[]=scanlation_group&order[volume]=desc&order[chapter]=desc&${ALL_RATINGS}`;
const PAGE_SIZE = 30;
const MAX_WINDOW = 10000; // MangaDex refuses offset + limit above this
exports.MangaDexInfo = {
    version: '1.0.0',
    name: 'MangaDex',
    icon: 'icon.png',
    author: 'Joost-van-Grieken',
    authorWebsite: 'https://github.com/Joost-van-Grieken',
    description: 'Extension that pulls manga from MangaDex (English chapters).',
    contentRating: paperback_extensions_common_1.ContentRating.MATURE,
    websiteBaseURL: MD_DOMAIN,
    sourceTags: [
        {
            text: 'Notifications',
            type: paperback_extensions_common_1.TagType.GREEN
        }
    ]
};
const STATUS = {
    ongoing: paperback_extensions_common_1.MangaStatus.ONGOING,
    completed: paperback_extensions_common_1.MangaStatus.COMPLETED,
    hiatus: paperback_extensions_common_1.MangaStatus.HIATUS,
    cancelled: paperback_extensions_common_1.MangaStatus.ABANDONED
};
const localized = (text) => text?.en ?? Object.values(text ?? {})[0] ?? '';
const titleOf = (attributes) => attributes.title.en ?? attributes.altTitles?.find((title) => title.en)?.en ?? localized(attributes.title);
const coverOf = (manga) => {
    const file = manga.relationships?.find((relation) => relation.type === 'cover_art')?.attributes?.fileName;
    return file ? `https://uploads.mangadex.org/covers/${manga.id}/${file}.512.jpg` : '';
};
const tileOf = (manga) => createMangaTile({
    id: manga.id,
    image: coverOf(manga),
    title: createIconText({ text: titleOf(manga.attributes) })
});
const idList = (ids) => ids.map(id => `ids[]=${id}`).join('&');
class MangaDex extends paperback_extensions_common_1.Source {
    constructor() {
        super(...arguments);
        this.requestManager = createRequestManager({
            requestsPerSecond: 4,
            requestTimeout: 20000,
            interceptor: {
                interceptRequest: async (request) => {
                    request.headers = { ...(request.headers ?? {}), 'user-agent': USER_AGENT };
                    return request;
                },
                interceptResponse: async (response) => response
            }
        });
    }
    getMangaShareUrl(mangaId) { return `${MD_DOMAIN}/title/${mangaId}`; }
    async getMangaDetails(mangaId) {
        const { data: manga } = await this.api(`/manga/${mangaId}?includes[]=cover_art&includes[]=author&includes[]=artist`);
        const attributes = manga.attributes;
        const names = (type) => manga.relationships
            .filter((relation) => relation.type === type && relation.attributes)
            .map((relation) => relation.attributes.name)
            .join(', ');
        const titles = [titleOf(attributes), ...Object.values(attributes.title), ...attributes.altTitles.flatMap((title) => Object.values(title))];
        return createManga({
            id: mangaId,
            titles: titles.filter((title, index) => title && titles.indexOf(title) === index),
            image: coverOf(manga),
            status: STATUS[attributes.status] ?? paperback_extensions_common_1.MangaStatus.UNKNOWN,
            author: names('author'),
            artist: names('artist'),
            desc: localized(attributes.description),
            tags: [createTagSection({ id: '0', label: 'genres', tags: attributes.tags.map((tag) => createTag({ id: tag.id, label: localized(tag.attributes.name) })) })]
        });
    }
    async getChapters(mangaId) {
        const chapters = [];
        for (let offset = 0, total = 1; offset < Math.min(total, MAX_WINDOW); offset += 500) {
            const json = await this.api(`/manga/${mangaId}/feed?${FEED}&limit=500&offset=${offset}`);
            total = json.total;
            for (const chapter of json.data) {
                const attributes = chapter.attributes;
                chapters.push(createChapter({
                    id: chapter.id,
                    mangaId,
                    chapNum: Number(attributes.chapter) || 0,
                    volume: Number(attributes.volume) || undefined,
                    name: attributes.title ?? '',
                    langCode: paperback_extensions_common_1.LanguageCode.ENGLISH,
                    group: chapter.relationships.find((relation) => relation.type === 'scanlation_group')?.attributes?.name,
                    time: new Date(attributes.readableAt ?? attributes.publishAt)
                }));
            }
        }
        // Licensed titles often have no readable English chapters left on MangaDex: the list is then empty
        return chapters;
    }
    async getChapterDetails(mangaId, chapterId) {
        const { baseUrl, chapter } = await this.api(`/at-home/server/${chapterId}`);
        return createChapterDetails({
            id: chapterId,
            mangaId,
            pages: chapter.data.map((file) => `${baseUrl}/data/${chapter.hash}/${file}`),
            longStrip: false
        });
    }
    async getSearchResults(query, metadata) {
        const title = query.title?.trim();
        const tags = (key, list = []) => list.map(tag => `&${key}[]=${tag.id}`).join('');
        const order = title ? `&title=${encodeURIComponent(title)}&order[relevance]=desc` : '&order[followedCount]=desc';
        return this.page(`/manga?${LIST}${order}${tags('includedTags', query.includedTags)}${tags('excludedTags', query.excludedTags)}`, metadata);
    }
    async getSearchTags() {
        var _a;
        const { data } = await this.api('/manga/tag');
        const groups = {};
        for (const tag of data) {
            (groups[_a = tag.attributes.group] ?? (groups[_a] = [])).push(createTag({ id: tag.id, label: localized(tag.attributes.name) }));
        }
        return Object.entries(groups).map(([group, tags]) => createTagSection({
            id: group,
            label: group.charAt(0).toUpperCase() + group.slice(1),
            tags: tags.sort((a, b) => a.label.localeCompare(b.label))
        }));
    }
    async getHomePageSections(sectionCallback) {
        const sections = [
            createHomeSection({ id: 'latest', title: 'Latest Updates', view_more: true }),
            createHomeSection({ id: 'popular', title: 'Popular', view_more: true }),
            createHomeSection({ id: 'recent', title: 'Recently Added', view_more: true })
        ];
        for (const section of sections) {
            section.items = (await this.getViewMoreItems(section.id, undefined)).results;
            sectionCallback(section);
        }
    }
    async getViewMoreItems(homepageSectionId, metadata) {
        switch (homepageSectionId) {
            case 'latest': return this.latestUpdates(metadata);
            case 'popular': return this.page(`/manga?${LIST}&order[followedCount]=desc`, metadata);
            case 'recent': return this.page(`/manga?${LIST}&order[createdAt]=desc`, metadata);
            default: throw new Error(`Invalid homeSectionId | ${homepageSectionId}`);
        }
    }
    // MangaDex can't filter a list of titles by update time, so look up each title's latest upload
    // (any language) and when it became readable: 2 requests per 100 titles. A non-English upload
    // only makes the app refresh that title's chapters.
    async filterUpdatedManga(mangaUpdatesFoundCallback, time, ids) {
        for (let i = 0; i < ids.length; i += 100) {
            const manga = (await this.api(`/manga?${idList(ids.slice(i, i + 100))}&limit=100&${ALL_RATINGS}`)).data;
            const titleOfChapter = {};
            for (const title of manga) {
                if (title.attributes.latestUploadedChapter)
                    titleOfChapter[title.attributes.latestUploadedChapter] = title.id;
            }
            const chapterIds = Object.keys(titleOfChapter);
            if (!chapterIds.length)
                continue;
            const chapters = (await this.api(`/chapter?${idList(chapterIds)}&limit=100&${ALL_RATINGS}`)).data;
            const updated = chapters
                .filter((chapter) => new Date(chapter.attributes.readableAt ?? chapter.attributes.publishAt) > time)
                .map((chapter) => titleOfChapter[chapter.id]);
            if (updated.length)
                mangaUpdatesFoundCallback(createMangaUpdates({ ids: updated }));
        }
    }
    // Titles with the newest English chapters. A chapter list can't include its title's cover,
    // so the covers come from a second request.
    async latestUpdates(metadata) {
        const offset = metadata?.offset ?? 0;
        const chapters = await this.api(`/chapter?translatedLanguage[]=en&includeExternalUrl=0&includeEmptyPages=0&order[readableAt]=desc&${SAFE}&limit=100&offset=${offset}`);
        const ids = chapters.data
            .map((chapter) => chapter.relationships.find((relation) => relation.type === 'manga')?.id)
            .filter((id, index, all) => id && all.indexOf(id) === index);
        const manga = ids.length ? (await this.api(`/manga?${idList(ids)}&includes[]=cover_art&limit=100&${SAFE}`)).data : [];
        const next = offset + 100;
        return createPagedResults({
            results: ids.map(id => manga.find((title) => title.id === id)).filter(Boolean).map(tileOf),
            metadata: next < chapters.total && next + 100 <= MAX_WINDOW ? { offset: next } : undefined
        });
    }
    async page(path, metadata) {
        const offset = metadata?.offset ?? 0;
        const json = await this.api(`${path}&limit=${PAGE_SIZE}&offset=${offset}`);
        const next = offset + PAGE_SIZE;
        return createPagedResults({
            results: json.data.map(tileOf),
            metadata: next < json.total && next + PAGE_SIZE <= MAX_WINDOW ? { offset: next } : undefined
        });
    }
    async api(path) {
        const response = await this.requestManager.schedule(createRequestObject({ url: `${MD_API}${path}`, method: 'GET' }), 1);
        let json;
        try {
            json = typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
        }
        catch {
            json = undefined;
        }
        if (json?.result !== 'ok')
            throw new Error(`MangaDex: ${json?.errors?.[0]?.detail ?? `HTTP ${response.status}`}`);
        return json;
    }
}
exports.MangaDex = MangaDex;

},{"paperback-extensions-common":5}]},{},[48])(48)
});
