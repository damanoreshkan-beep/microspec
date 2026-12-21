/* @ts-self-types="./i18n.d.ts" */
/**
 * # runtime/i18n.js — tiny i18n: every string goes through `T()`, a miss shows the key
 *
 * Pure, zero-dependency translation over flat `{ key: string }` dicts. The render layer holds no static
 * English: `T(dict, key, params)` looks the key up, interpolates `{param}` tokens and falls back to the raw
 * key, so a missing translation is a visible key on the screen rather than a crash or a blank. The module
 * also owns the strings the runtime's own chrome paints — `SYS`/`sys` (shell, sheets, share, update, account,
 * APK) and `MEDIA`/`media` (the video player) — so no app restates "Close" or "Play" in two locales to mount a
 * shared component; and the locale-aware time labels (`whenLabel`, `sinceLabel`, `ago`) so a data.js never
 * bakes a language into a date string.
 *
 * ![The i18n module map: spec.i18n → dictFor → T, plus the runtime's SYS/MEDIA chrome and time labels](https://cdn.jsdelivr.net/gh/damanoreshkan-beep/microspec@main/docs/art/module-i18n.svg)
 *
 * ## Import
 * ```js
 * import { T, dictFor, SYS, sys, MEDIA, media, whenLabel, sinceLabel, ago } from "/_rt/i18n.js";                    // an app's page: the import map resolves /_rt/
 * import { T, dictFor, SYS, sys, MEDIA, media, whenLabel, sinceLabel, ago } from "@microspec/core/runtime/i18n.js";  // a product rt/ module or a Deno test
 * ```
 *
 * ## What it exports
 * **Translation**
 * - {@link T} — `T(dict, key, params?)`: translate a key, interpolate `{param}` tokens, fall back to the key itself.
 * - {@link dictFor} — `dictFor(i18n, locale)`: the dict for a locale from an app's `{ [locale]: dict }` table, then `en`, then `{}`.
 *
 * **Locales** (the product's list and detection rule live in `locales.js`, which a product shadows with `rt/locales.js`)
 * - {@link appLocales} — `appLocales(i18n)`: the product's locales this app has a dictionary for, in the product's order.
 * - {@link firstLocale} — `firstLocale(i18n, env?)`: the locale a first visit opens in (Telegram client → browser → fallback, or the fallback alone).
 * - {@link telegramLanguage} — the Telegram client's language from the launch URL, before the SDK loads; `""` outside Telegram.
 * - {@link intlLocale} · {@link INTL} — a code's Intl locale (`uk` → `uk-UA`, `ru` → `ru-RU`, else `en-US`) for dates and numbers.
 * - {@link LOCALE_LABEL} — the switcher's short label per code (`UA`, `EN`, `RU`).
 *
 * **Runtime chrome strings** (`{ key: { en, uk, ru } }`, owned here so no app dict repeats them)
 * - {@link SYS} — the shell: back-to-exit, undo, close, clean screen, share, update, account, APK.
 * - {@link sys} — `sys(key, locale)`: a `SYS` string for a locale, falling back to English, then `""`.
 * - {@link MEDIA} — the video player: loading, unavailable, PiP, fullscreen.
 * - {@link media} — `media(key, locale)`: a `MEDIA` string for a locale, same fallback as `sys`.
 *
 * **Time labels** (each takes the app dict, a timestamp and the locale; dates format through {@link intlLocale})
 * - {@link whenLabel} — `whenLabel(dict, ts, locale, full = true, precision)`: absolute month + HH:MM plus a relative countdown for a future event (`format: "when"`); `""` for an invalid date. `precision` ("day" | "month" | "quarter" | "year") stops the label where the timestamp stops being true.
 * - {@link sinceLabel} — `sinceLabel(dict, ts, locale)`: fine-grained "x ago" at seconds/minutes granularity for live feeds (`format: "since"`).
 * - {@link ago} — `ago(dict, ts, locale)`: today / yesterday / days / weeks, then a locale date past ~a month (`format: "ago"`).
 *
 * ## In practice
 * ```js
 * import { T } from "/_rt/i18n.js";
 * import { useStore } from "@nanostores/preact";
 *
 * function Screen() {
 *   const t = useStore(S.t);                                  // S.t = computed(S.locale, l => dictFor(spec.i18n, l))
 *   const stateLine = state === "connecting" ? T(t, "connecting")
 *     : state === "live" ? T(t, "live") : null;
 *   return html`<${Segmented} label=${T(t, "tabListen")} ...
 *     <${Sheet} title=${T(t, "aSound")} ...`;
 * }                                                            // apps/tide/view.js
 * ```
 *
 * ## How it fits
 * Imports only `locales.js` (data the product shadows). Inside the runtime, `store.js` builds `S.t` from {@link dictFor}, `render.js` renders card
 * meta through {@link T}, {@link ago}, {@link whenLabel}, {@link sinceLabel} and {@link sys}, `ui.js` and
 * `account.js` read their chrome via {@link sys}, `video.js` via {@link media}, and `console.js` uses {@link T}.
 * All 74 farm apps import it (tide, rave, v2m, imagine, mirage, hoard, persona…), and the product's `rt/timescale.js`
 * reaches it as `@microspec/core/runtime/i18n.js` — it is the one runtime module every app page touches.
 *
 * ## Invariants and pitfalls
 * - No static English in the render layer: every user-visible string is `T(dict, key)`; a raw key on screen is the
 *   intended failure mode of a missing translation, not a crash.
 * - `en` is the required fallback locale: {@link dictFor} falls to `i18n.en`, then to an empty dict.
 * - Systemic strings live in `SYS`/`MEDIA`, never in an app dict — a shared component that demands an i18n key from
 *   every app that mounts it ships the raw key the first time someone forgets (how "profTheme" reached a real screen).
 * - The runtime paints the door, so the runtime owns its name: both halves of the clean-screen pair (`clean`,
 *   `cleanExit`) and the transport labels (`aPlay`…`aShuffle`) belong here.
 * - {@link whenLabel} needs the app keys `whenPast` / `whenMin` / `whenHours` / `whenDays` (plus `whenQuarter` when a caller passes `precision: "quarter"`); {@link sinceLabel}
 *   needs `sinceNow` / `sinceSec` / `sinceMin` / `sinceHour` / `sinceDay`; {@link ago} needs `agoToday` / `agoYesterday`
 *   / `agoDays` / `agoWeeks` — each with `{n}`. Without them the label renders the bare key.
 * - Interpolation is `replaceAll` on `{name}`; the value is stringified. There is no pluralisation — the `{n}` keys carry the number.
 * - Absolute dates are Intl output for the code's {@link intlLocale}; a code outside {@link INTL} shares the English date shape.
 * @module
 */
import { LOCALES, DETECT } from "./locales.js";

/**
 * Translate a key through a locale dict, interpolating `{param}` tokens; a missing key returns the key itself.
 * @param dict flat `{ key: string }` locale map (may be undefined)
 * @param key the string key
 * @param params optional `{ name: value }` substitutions for `{name}` tokens
 * @returns the translated, interpolated string
 */
export const T = (dict, key, params) => {
  let s = dict?.[key] ?? key;
  if (params) for (const k in params) s = String(s).replaceAll("{" + k + "}", params[k]);
  return s;
};

/**
 * Pick the dict for a locale from an app's i18n table, falling back to `en`, then to an empty dict.
 * @param i18n `{ [locale]: dict }`
 * @param locale the active locale code
 * @returns the flat dict to hand to `T`
 */
export const dictFor = (i18n, locale) => i18n?.[locale] || i18n?.en || {};

/** The Intl locale each offered code formats dates and numbers with; an unknown code formats as English. */
export const INTL = { uk: "uk-UA", en: "en-US", ru: "ru-RU" };
/** @param locale a locale code @returns its Intl locale (`"uk"` → `"uk-UA"`), `"en-US"` when unknown */
export const intlLocale = (locale) => INTL[locale] || INTL.en;

/** The short label the profile's language switcher shows for each code. */
export const LOCALE_LABEL = { uk: "UA", en: "EN", ru: "RU" };

/**
 * The locales an app offers: the product's {@link LOCALES} it has a dictionary for, in the product's order.
 * @param i18n the app's `{ [locale]: dict }` @param offered the product's list (default: locales.js)
 * @returns at least one code — the app's first dictionary when none of the offered ones exists
 */
export function appLocales(i18n, offered = LOCALES) {
  const have = offered.filter((l) => i18n?.[l]);
  return have.length ? have : [Object.keys(i18n || {})[0] || "en"];
}

const base = (code) => String(code || "").toLowerCase().split(/[-_]/)[0];

/**
 * The Telegram client's language for a page launched from Telegram, read from the launch URL itself
 * (`#tgWebAppData=…user={…"language_code":"ru"}…`) so it is known before the SDK script loads; `""` otherwise.
 * @param hash the page's `location.hash` (default: the live one)
 */
export function telegramLanguage(hash = typeof location !== "undefined" ? location.hash : "") {
  try {
    const data = new URLSearchParams(String(hash).replace(/^#/, "")).get("tgWebAppData");
    if (!data) return "";
    return base(JSON.parse(new URLSearchParams(data).get("user") || "{}").language_code);
  } catch { return ""; }
}

/**
 * The locale a first visit opens in: with {@link DETECT}, the Telegram client's language if offered, else the
 * first of the browser's languages that is offered, else the fallback (the first offered); without it, always
 * the fallback. A stored choice and `?locale=` are applied by the caller (store.js) before this.
 * @param i18n the app's `{ [locale]: dict }`
 * @param env `{ offered, detect, telegram, browser }` — defaults read locales.js, the launch URL and `navigator`
 */
export function firstLocale(i18n, env = {}) {
  const offered = appLocales(i18n, env.offered ?? LOCALES);
  const detect = env.detect ?? DETECT;
  if (!detect) return offered[0];
  const telegram = base(env.telegram ?? telegramLanguage());
  if (offered.includes(telegram)) return telegram;
  const browser = env.browser ?? (typeof navigator !== "undefined" ? (navigator.languages?.length ? navigator.languages : [navigator.language]) : []);
  for (const b of browser) if (offered.includes(base(b))) return base(b);
  return offered[0];
}

/** Built-in runtime chrome strings, `{ key: { en, uk, ru } }` — the shell, sheets, share, update, account and APK flows. */
export const SYS = {
  exit: { en: "Press Back again to exit", uk: "Натисніть «Назад» ще раз, щоб вийти", ru: "Нажмите «Назад» ещё раз, чтобы выйти" },
  deleted: { en: "Deleted", uk: "Видалено", ru: "Удалено" },
  undo: { en: "Undo", uk: "Скасувати", ru: "Отменить" },
  cancel: { en: "Cancel", uk: "Скасувати", ru: "Отмена" },
  signInTitle: { en: "Sign in", uk: "Увійти", ru: "Войти" },
  pairBody: { en: "Sign in here to sign in the app on your phone.", uk: "Увійди тут — і застосунок на телефоні увійде разом з тобою.", ru: "Войдите здесь — и приложение на телефоне войдёт вместе с вами." },
  pairConfirm: { en: "An app asks to use your account. Confirm only if you opened it yourself just now.", uk: "Застосунок просить доступ до твого акаунта. Підтверджуй, лише якщо щойно сам його відкрив.", ru: "Приложение просит доступ к вашему аккаунту. Подтверждайте, только если сами только что его открыли." },
  pairApprove: { en: "Confirm sign-in", uk: "Підтвердити вхід", ru: "Подтвердить вход" },
  pairDone: { en: "Signed in — go back to the app.", uk: "Готово — повернись у застосунок.", ru: "Готово — вернитесь в приложение." },
  pairFail: { en: "The app did not receive the sign-in — try again from the app.", uk: "Застосунок не отримав вхід — спробуй ще раз із застосунку.", ru: "Приложение не получило вход — попробуйте ещё раз из приложения." },
  signInBody: { en: "AI generation is for signed-in users — so the free quota goes to people, not bots.", uk: "AI-генерація доступна після входу — так безкоштовна квота дістається людям, а не ботам.", ru: "AI-генерация доступна после входа — так бесплатная квота достаётся людям, а не ботам." },
  close: { en: "Close", uk: "Закрити", ru: "Закрыть" },
  letters: { en: "Letters", uk: "Літери", ru: "Буквы" },
  lettersErase: { en: "Erase a letter", uk: "Стерти літеру", ru: "Стереть букву" },
  lettersClear: { en: "Clear the letters", uk: "Стерти всі літери", ru: "Стереть все буквы" },
  lettersSwitch: { en: "Other alphabet", uk: "Інша абетка", ru: "Другой алфавит" },
  openItem: { en: "Open", uk: "Відкрити", ru: "Открыть" },
  payTitle: { en: "Top up", uk: "Поповнити", ru: "Пополнить" },
  payWith: { en: "Pay with", uk: "Чим платити", ru: "Чем платить" },
  payDo: { en: "Pay {price}", uk: "Сплатити {price}", ru: "Оплатить {price}" },
  payPreparing: { en: "Preparing the payment", uk: "Готуємо оплату", ru: "Готовим оплату" },
  payOpen: { en: "Open wallet", uk: "Відкрити гаманець", ru: "Открыть кошелёк" },
  payWaiting: { en: "Waiting for the payment", uk: "Чекаємо на оплату", ru: "Ждём оплату" },
  payLeft: { en: "{t} left", uk: "ще {t}", ru: "ещё {t}" },
  payBack: { en: "Choose another", uk: "Обрати інше", ru: "Выбрать другое" },
  payBalance: { en: "Balance", uk: "Баланс", ru: "Баланс" },
  payDoneBtn: { en: "Done", uk: "Готово", ru: "Готово" },
  payHeld: { en: "Payment received", uk: "Оплату отримано", ru: "Оплата получена" },
  payHeldBody: { en: "It did not match the invoice exactly, so a person checks it — the coins follow.", uk: "Вона не збіглася з рахунком точно, тож її перевірить людина — монети прийдуть.", ru: "Она не совпала со счётом точно, поэтому её проверит человек — монеты придут." },
  payExpired: { en: "The invoice expired", uk: "Рахунок прострочено", ru: "Счёт просрочен" },
  payExpiredBody: { en: "The price moves — make a new one.", uk: "Ціна рухається — створи новий.", ru: "Цена движется — создай новый." },
  payNew: { en: "New invoice", uk: "Новий рахунок", ru: "Новый счёт" },
  payFailed: { en: "The payment did not go through", uk: "Оплата не пройшла", ru: "Оплата не прошла" },
  payRetry: { en: "Try again", uk: "Спробувати ще", ru: "Попробовать ещё" },
  payCancelled: { en: "Payment cancelled", uk: "Оплату скасовано", ru: "Оплата отменена" },
  payCoins: { en: "coins", uk: "монет", ru: "монет" },
  payAmount: { en: "Amount", uk: "Сума", ru: "Сумма" },
  payAddress: { en: "Address", uk: "Адреса", ru: "Адрес" },
  payComment: { en: "Comment — keep it", uk: "Коментар — не змінюй", ru: "Комментарий — не меняй" },
  appearance: { en: "Appearance", uk: "Зовнішній вигляд", ru: "Внешний вид" },
  displayMode: { en: "Interface", uk: "Інтерфейс", ru: "Интерфейс" },
  displayAuto: { en: "Auto", uk: "Авто", ru: "Авто" },
  displayFull: { en: "Full", uk: "Повна", ru: "Полная" },
  displayLite: { en: "Lite", uk: "Lite", ru: "Lite" },
  material: { en: "Theme", uk: "Тема", ru: "Тема" },
  battery: { en: "Battery", uk: "Батарея", ru: "Батарея" },
  modeDay: { en: "Day", uk: "День", ru: "День" },
  modeNight: { en: "Night", uk: "Ніч", ru: "Ночь" },
  clean: { en: "Clean screen", uk: "Чистий екран", ru: "Чистый экран" },
  cleanExit: { en: "Show controls", uk: "Показати керування", ru: "Показать управление" },
  share: { en: "Share app", uk: "Поділитися", ru: "Поделиться" },
  shareCopied: { en: "Link copied", uk: "Посилання скопійовано", ru: "Ссылка скопирована" },
  openTelegram: { en: "Open in Telegram", uk: "Відкрити в Telegram", ru: "Открыть в Telegram" },
  support: { en: "Support the maker", uk: "Підтримати автора", ru: "Поддержать автора" },
  supportSub: { en: "with Telegram Stars", uk: "зірками в Телеграмі", ru: "звёздами в Телеграме" },
  supportThanks: { en: "Thank you 💛", uk: "Дякую 💛", ru: "Спасибо 💛" },
  supportFailed: { en: "Payment didn't go through", uk: "Оплата не пройшла", ru: "Оплата не прошла" },
  whatsNew: { en: "What's new", uk: "Що нового", ru: "Что нового" },
  refresh: { en: "Get the newest version and clear this app's cache", uk: "Оновити до найновішої версії й скинути кеш застосунку", ru: "Обновить до новейшей версии и очистить кеш приложения" },
  refreshOffline: { en: "No network — nothing was changed", uk: "Немає мережі — нічого не змінено", ru: "Нет сети — ничего не изменено" },
  privacy: { en: "Privacy", uk: "Приватність", ru: "Конфиденциальность" },
  terms: { en: "Terms", uk: "Умови", ru: "Условия" },
  refreshed: { en: "Newest version loaded", uk: "Завантажено найновішу версію", ru: "Загружена новейшая версия" },
  tone: { en: "Screen", uk: "Екран", ru: "Экран" },
  toneNormal: { en: "Normal", uk: "Звичайний", ru: "Обычный" },
  toneNoir: { en: "Noir", uk: "Нуар", ru: "Нуар" },
  toneGreen: { en: "Green", uk: "Зелений", ru: "Зелёный" },
  toneAmber: { en: "Amber", uk: "Жовтий", ru: "Янтарный" },
  restart: { en: "Restart", uk: "Перезапустити", ru: "Перезапустить" },
  aPlay: { en: "Play", uk: "Грати", ru: "Играть" },
  aPause: { en: "Pause", uk: "Пауза", ru: "Пауза" },
  aStop: { en: "Stop", uk: "Стоп", ru: "Стоп" },
  aPrev: { en: "Previous track", uk: "Попередній трек", ru: "Предыдущий трек" },
  aNext: { en: "Next track", uk: "Наступний трек", ru: "Следующий трек" },
  aSeek: { en: "Seek", uk: "Перемотати", ru: "Перемотать" },
  aRepeat: { en: "Repeat", uk: "Повтор", ru: "Повтор" },
  aShuffle: { en: "Shuffle", uk: "Перемішати", ru: "Перемешать" },
  more: { en: "More", uk: "Ще", ru: "Ещё" },
  back: { en: "Back", uk: "Назад", ru: "Назад" },
  calPrev: { en: "Previous month", uk: "Попередній місяць", ru: "Предыдущий месяц" },
  calNext: { en: "Next month", uk: "Наступний місяць", ru: "Следующий месяц" },
  watchRow: { en: "Tell me when", uk: "Сповісти мене", ru: "Сообщить мне" },
  watchNeedTg: { en: "Alerts arrive in Telegram", uk: "Сповіщення приходять у Telegram", ru: "Уведомления приходят в Telegram" },
  watchSignIn: { en: "Sign in with Telegram", uk: "Увійти через Telegram", ru: "Войти через Telegram" },
  watchCost: { en: "1 coin per alert", uk: "1 монета за сповіщення", ru: "1 монета за уведомление" },
  watchFree: { en: "free for you", uk: "тобі безкоштовно", ru: "для вас бесплатно" },
  watchBalance: { en: "balance", uk: "баланс", ru: "баланс" },
  watchAbove: { en: "above", uk: "вище", ru: "выше" },
  watchBelow: { en: "below", uk: "нижче", ru: "ниже" },
  watchNow: { en: "now", uk: "зараз", ru: "сейчас" },
  watchQuiet: { en: "out of coins", uk: "немає монет", ru: "нет монет" },
  watchSave: { en: "Save this alert", uk: "Зберегти сповіщення", ru: "Сохранить уведомление" },
  watchOff: { en: "Remove this alert", uk: "Прибрати сповіщення", ru: "Убрать уведомление" },
  watchNoPlace: { en: "Couldn't get your location", uk: "Не вдалося визначити місце", ru: "Не удалось определить место" },
  watchTooMany: { en: "That is as many alerts as one account keeps", uk: "Більше сповіщень на один акаунт не можна", ru: "Больше уведомлений на один аккаунт нельзя" },
  watchFailed: { en: "Couldn't save the alert", uk: "Не вдалося зберегти сповіщення", ru: "Не удалось сохранить уведомление" },
  apkRow: { en: "Download APK", uk: "Завантажити APK", ru: "Скачать APK" },
  adminRow: { en: "Farm admin", uk: "Адмінка ферми", ru: "Админка фермы" },
  perfRow: { en: "FPS & load", uk: "FPS і навантаження", ru: "FPS и нагрузка" },
  signOut: { en: "Sign out", uk: "Вийти", ru: "Выйти" },
  signedOut: { en: "Not signed in", uk: "Ви не увійшли", ru: "Вы не вошли" },
  accountVia: { en: "via", uk: "через", ru: "через" },
  signins: { en: "Sign-ins", uk: "Входи", ru: "Входы" },
  signinNow: { en: "now", uk: "зараз", ru: "сейчас" },
  signinAdd: { en: "Add a sign-in", uk: "Додати вхід", ru: "Добавить вход" },
  signinAddHint: { en: "Sign in another way — it joins this account instead of replacing it.", uk: "Увійди іншим способом — він приєднається до цього акаунта, а не замінить його.", ru: "Войдите другим способом — он присоединится к этому аккаунту, а не заменит его." },
  signinUnlink: { en: "Unlink", uk: "Відв'язати", ru: "Отвязать" },
  signinUnlinkAsk: { en: "Unlink this sign-in? Everything stays in this account.", uk: "Відв'язати цей вхід? Усе лишиться в цьому акаунті.", ru: "Отвязать этот вход? Всё останется в этом аккаунте." },
  signinMergeAsk: { en: "This sign-in already has its own things. Move them all into this account?", uk: "У цього входу вже є свої речі. Перенести все в цей акаунт?", ru: "У этого входа уже есть свои данные. Перенести всё в этот аккаунт?" },
  signinMerge: { en: "Merge", uk: "Об'єднати", ru: "Объединить" },
  signinCancel: { en: "Cancel", uk: "Скасувати", ru: "Отмена" },
  signinAdded: { en: "Sign-in added", uk: "Вхід додано", ru: "Вход добавлен" },
  signinSame: { en: "This sign-in is already here", uk: "Цей вхід уже тут", ru: "Этот вход уже здесь" },
  signinFailed: { en: "Could not add the sign-in", uk: "Не вдалося додати вхід", ru: "Не удалось добавить вход" },
  signinUnlinkFailed: { en: "Could not unlink the sign-in", uk: "Не вдалося відв'язати вхід", ru: "Не удалось отвязать вход" },
  signinUnlinkRecent: { en: "A sign-in joined within the last day stays for now. Try tomorrow.", uk: "Вхід, доданий за останню добу, поки лишається. Спробуй завтра.", ru: "Вход, добавленный за последние сутки, пока остаётся. Попробуй завтра." },
  signinUnlinkFounder: { en: "The account began with this sign-in, so it stays.", uk: "Акаунт почався з цього входу, тому він лишається.", ru: "Аккаунт начался с этого входа, поэтому он остаётся." },
  cSongs: { en: "songs", uk: "пісні", ru: "песни" },
  cCoins: { en: "coins", uk: "монети", ru: "монеты" },
  cChats: { en: "chats", uk: "чати", ru: "чаты" },
  cCharacters: { en: "characters", uk: "персонажі", ru: "персонажи" },
  cWatches: { en: "alerts", uk: "сповіщення", ru: "уведомления" },
  cYoutube: { en: "YouTube", uk: "YouTube", ru: "YouTube" },
  cJobs: { en: "jobs", uk: "вакансії", ru: "вакансии" },
  apkTitle: { en: "Download as APK", uk: "Завантажити як APK", ru: "Скачать как APK" },
  apkGenerate: { en: "Generate APK", uk: "Згенерувати APK", ru: "Собрать APK" },
  apkGenerating: { en: "Signing…", uk: "Підписую…", ru: "Подписываю…" },
  apkDone: { en: "APK ready", uk: "APK готовий", ru: "APK готов" },
  apkErr: { en: "Couldn't build the APK", uk: "Не вдалося зібрати APK", ru: "Не удалось собрать APK" },
  apkRate: { en: "Too many builds — wait a minute and try once.", uk: "Забагато збірок — зачекай хвилину і спробуй раз.", ru: "Слишком много сборок — подождите минуту и попробуйте ещё раз." },
  apkNote: {
    en: "Sideload only. On Samsung, turn Auto Blocker off (Settings → Security & privacy) or install over adb, then allow unknown sources.",
    uk: "Лише sideload. На Samsung вимкни Auto Blocker (Налаштування → Безпека і приватність) або встанови через adb, тоді дозволь невідомі джерела.",
    ru: "Только sideload. На Samsung отключите Auto Blocker (Настройки → Безопасность и конфиденциальность) или установите через adb, затем разрешите неизвестные источники.",
  },
};
/**
 * Read a `SYS` string for a locale, falling back to English, then to "".
 * @param key a `SYS` key
 * @param locale the active locale code
 * @returns the localised string
 */
export const sys = (key, locale) => SYS[key]?.[locale] || SYS[key]?.en || "";

/** Built-in video-player chrome strings, `{ key: { en, uk, ru } }`. */
export const MEDIA = {
  player: { en: "Player", uk: "Плеєр", ru: "Плеер" },
  back: { en: "Back", uk: "Назад", ru: "Назад" },
  loading: { en: "Connecting…", uk: "Підключення…", ru: "Подключение…" },
  unavailable: { en: "Stream unavailable", uk: "Потік недоступний", ru: "Поток недоступен" },
  openExternal: { en: "Open in player", uk: "Відкрити у плеєрі", ru: "Открыть в плеере" },
  retry: { en: "Try again", uk: "Спробувати ще", ru: "Попробовать ещё" },
  play: { en: "Play", uk: "Відтворити", ru: "Воспроизвести" },
  pause: { en: "Pause", uk: "Пауза", ru: "Пауза" },
  mute: { en: "Mute", uk: "Без звуку", ru: "Без звука" },
  unmute: { en: "Sound on", uk: "Увімкнути звук", ru: "Включить звук" },
  fill: { en: "Fill the screen", uk: "На весь екран", ru: "На весь экран" },
  fit: { en: "Exit full screen", uk: "Вийти з повного екрана", ru: "Выйти из полноэкранного режима" },
  seek: { en: "Position", uk: "Позиція", ru: "Позиция" },
  live: { en: "LIVE", uk: "НАЖИВО", ru: "В ЭФИРЕ" },
  pip: { en: "Picture in picture", uk: "Картинка в картинці", ru: "Картинка в картинке" },
  fullscreen: { en: "Fullscreen", uk: "На весь екран", ru: "На весь экран" },
  exitFullscreen: { en: "Exit fullscreen", uk: "Вийти з повного екрана", ru: "Выйти из полноэкранного режима" },
};
/**
 * Read a `MEDIA` string for a locale, falling back to English, then to "".
 * @param key a `MEDIA` key
 * @param locale the active locale code
 * @returns the localised string
 */
export const media = (key, locale) => MEDIA[key]?.[locale] || MEDIA[key]?.en || "";

/**
 * Locale-aware absolute + relative label for a future timestamp (`format: "when"`).
 * @param dict the app dict carrying whenPast / whenMin / whenHours / whenDays
 * @param ts a Date-parseable timestamp
 * @param locale the active locale code
 * @param full include the relative countdown tail (default true)
 * @param precision how far the timestamp is to be believed — "day" | "month" | "quarter" | "year"; anything else reads it to the minute
 * @returns e.g. "12 Sep, 14:30 · in 3 h", "October 2026" at month precision, or "" for an invalid date
 */
export function whenLabel(dict, ts, locale, full = true, precision) {
  const d = new Date(ts);
  if (isNaN(d)) return "";
  const loc = intlLocale(locale);
  if (precision === "year") return String(d.getFullYear());
  if (precision === "quarter") return T(dict, "whenQuarter", { n: Math.floor(d.getMonth() / 3) + 1, y: d.getFullYear() });
  if (precision === "month") return d.toLocaleDateString(loc, { month: "long", year: "numeric" });
  const abs = precision === "day"
    ? d.toLocaleDateString(loc, { day: "numeric", month: "short" })
    : d.toLocaleString(loc, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  if (!full) return abs;
  const min = Math.round((d - Date.now()) / 60000);
  const rel = min < 0 ? T(dict, "whenPast")
    : min < 60 ? T(dict, "whenMin", { n: min })
    : min < 1440 ? T(dict, "whenHours", { n: Math.round(min / 60) })
    : T(dict, "whenDays", { n: Math.round(min / 1440) });
  return `${abs} · ${rel}`;
}

/**
 * Fine-grained "x ago" label for live feeds (`format: "since"`), at seconds/minutes granularity.
 * @param dict the app dict carrying sinceNow / sinceSec / sinceMin / sinceHour / sinceDay
 * @param ts a millisecond timestamp
 * @param locale the active locale code
 * @returns the translated relative label
 */
export function sinceLabel(dict, ts, locale) {
  const s = Math.max(0, Math.floor((Date.now() - Number(ts)) / 1000));
  if (isNaN(s)) return "";
  if (s < 5) return T(dict, "sinceNow");
  if (s < 60) return T(dict, "sinceSec", { n: s });
  if (s < 3600) return T(dict, "sinceMin", { n: Math.floor(s / 60) });
  if (s < 86400) return T(dict, "sinceHour", { n: Math.floor(s / 3600) });
  return T(dict, "sinceDay", { n: Math.floor(s / 86400) });
}

/**
 * Coarse relative date for card meta (`format: "ago"`): today / yesterday / days / weeks, then a locale date.
 * @param dict the app dict carrying agoToday / agoYesterday / agoDays / agoWeeks
 * @param ts a millisecond timestamp
 * @param locale the active locale code
 * @returns the translated relative label or a formatted date
 */
export function ago(dict, ts, locale) {
  const ms = Date.now() - Number(ts);
  const days = Math.floor(ms / 86400000);
  if (days <= 0) return T(dict, "agoToday");
  if (days === 1) return T(dict, "agoYesterday");
  if (days < 7) return T(dict, "agoDays", { n: days });
  if (days < 31) return T(dict, "agoWeeks", { n: Math.floor(days / 7) });
  return new Date(Number(ts)).toLocaleDateString(intlLocale(locale), { day: "numeric", month: "short", year: "numeric" });
}
