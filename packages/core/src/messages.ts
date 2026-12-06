import { ImzoError, type ImzoErrorCode } from '@imzokit/protocol';
import type { ImzoSnapshot } from './store.ts';

/** Languages ImzoKit has texts for. */
export type Lang = 'uz' | 'ru' | 'en';

/** Official download page for the desktop app. */
export const EIMZO_DOWNLOAD_URL = 'https://e-imzo.soliq.uz/download' as const;

/** Where developers create a free test key (ID-card emulator, test environment). */
export const EIMZO_TEST_KEYS_URL = 'https://test.e-imzo.uz/registrator/public/ckc.html' as const;

const UI = {
  uz: {
    connecting: 'E-IMZO bilan ulanmoqda…',
    ready: 'E-IMZO {version} ulandi',
    mobileReady: 'ID-karta orqali telefonda imzolang',
    notInstalled: 'E-IMZO dasturi topilmadi. Oʻrnating va sahifani yangilang.',
    notInstalledOrPhone:
      'Kompyuterda E-IMZO topilmadi. Uni oʻrnating yoki telefondagi E-IMZO ilovasi (ID-karta) bilan kiring.',
    download: 'E-IMZO ni yuklab olish',
    permissionDenied:
      'Brauzer E-IMZO ga (127.0.0.1) ulanishni bloklagan. Sayt sozlamalarida “Local network” ruxsatini yoqing.',
    outdated: 'E-IMZO versiyasi eski. Yangilang.',
    apiKeyRejected: 'Bu domen uchun API-KEY qabul qilinmadi.',
    unavailable: 'Imzolash imkoni yoʻq.',
    noKeys: 'Kalit topilmadi',
    expired: 'muddati tugagan',
    validTo: 'amal qiladi:',
    sign: 'Imzolash',
    signing: 'Imzolanmoqda…',
    selectKey: 'Avval kalitni tanlang',
    scanQr: 'QR kodni E-IMZO ID-CARD ilovasi bilan skanerlang',
    openApp: 'E-IMZO ilovasini ochish',
    waiting: 'Kutilmoqda… {seconds} s',
    done: 'Imzolandi',
    loginWithKey: 'Kalit bilan kirish',
    loginWithApp: 'E-IMZO ilovasi (ID-karta)',
    signingIn: 'Kirilmoqda…',
    signedIn: 'Xush kelibsiz, {name}',
    tryAgain: 'Qayta tekshirish',
  },
  ru: {
    connecting: 'Подключение к E-IMZO…',
    ready: 'E-IMZO {version} подключён',
    mobileReady: 'Подпишите на телефоне с ID-картой',
    notInstalled: 'Программа E-IMZO не найдена. Установите её и обновите страницу.',
    notInstalledOrPhone:
      'E-IMZO на компьютере не найден. Установите его или войдите через приложение E-IMZO (ID-карта) на телефоне.',
    download: 'Скачать E-IMZO',
    permissionDenied:
      'Браузер заблокировал доступ к E-IMZO (127.0.0.1). Разрешите «Local network» в настройках сайта.',
    outdated: 'Версия E-IMZO устарела. Обновите её.',
    apiKeyRejected: 'API-KEY для этого домена не принят.',
    unavailable: 'Подпись недоступна.',
    noKeys: 'Ключи не найдены',
    expired: 'истёк',
    validTo: 'действует до',
    sign: 'Подписать',
    signing: 'Подписание…',
    selectKey: 'Сначала выберите ключ',
    scanQr: 'Отсканируйте QR-код в приложении E-IMZO ID-CARD',
    openApp: 'Открыть E-IMZO',
    waiting: 'Ожидание… {seconds} с',
    done: 'Подписано',
    loginWithKey: 'Войти с ключом',
    loginWithApp: 'Приложение E-IMZO (ID-карта)',
    signingIn: 'Вход…',
    signedIn: 'Добро пожаловать, {name}',
    tryAgain: 'Проверить снова',
  },
  en: {
    connecting: 'Connecting to E-IMZO…',
    ready: 'E-IMZO {version} connected',
    mobileReady: 'Sign on your phone with your ID card',
    notInstalled: 'E-IMZO was not found. Install it and reload the page.',
    notInstalledOrPhone:
      'E-IMZO was not found on this computer. Install it, or sign in with the E-IMZO app (ID card) on your phone.',
    download: 'Download E-IMZO',
    permissionDenied:
      'The browser blocked access to E-IMZO (127.0.0.1). Allow "Local network" in the site settings.',
    outdated: 'E-IMZO is out of date. Please update it.',
    apiKeyRejected: 'The API-KEY for this domain was rejected.',
    unavailable: 'Signing is not available.',
    noKeys: 'No keys found',
    expired: 'expired',
    validTo: 'valid to',
    sign: 'Sign',
    signing: 'Signing…',
    selectKey: 'Select a key first',
    scanQr: 'Scan the QR code with the E-IMZO ID-CARD app',
    openApp: 'Open E-IMZO',
    waiting: 'Waiting… {seconds} s',
    done: 'Signed',
    loginWithKey: 'Sign in with a key',
    loginWithApp: 'E-IMZO app (ID card)',
    signingIn: 'Signing in…',
    signedIn: 'Welcome, {name}',
    tryAgain: 'Check again',
  },
} as const;

/** What went wrong, in words a user understands. Technical details stay in `error.reason`. */
const ERRORS: Record<Lang, Record<ImzoErrorCode | 'REJECTED' | 'OUTAGE' | 'TOO_MANY', string>> = {
  uz: {
    NOT_RUNNING: 'E-IMZO dasturi ishga tushmagan. Uni oching va qayta urinib koʻring.',
    PERMISSION_DENIED:
      'Brauzer E-IMZO ga ulanishni bloklagan. Sayt sozlamalarida “Local network” ruxsatini yoqing.',
    OUTDATED: 'E-IMZO versiyasi eski. Yangilang.',
    API_KEY_REJECTED: 'Bu sayt uchun E-IMZO API-KEY qabul qilinmadi.',
    PLUGIN_UNAVAILABLE: 'Bu kalit turi bilan imzolab boʻlmaydi.',
    EIMZO_FAILED: 'E-IMZO imzolay olmadi. Parol toʻgʻriligini tekshiring.',
    TIMEOUT: 'E-IMZO javob bermadi. Qayta urinib koʻring.',
    ABORTED: 'Bekor qilindi.',
    INVALID_RESPONSE: 'E-IMZO dan kutilmagan javob keldi.',
    NETWORK: 'Server bilan aloqa yoʻq. Internetni tekshiring.',
    SERVER_STATUS: 'Imzoni tekshirib boʻlmadi.',
    BACKEND_IN_BROWSER: 'Dasturchi xatosi: @imzokit/server brauzerda ishlatilgan.',
    MOBILE_EXPIRED: 'Telefonda imzolash vaqti tugadi. Qaytadan boshlang.',
    DOCUMENT_MISMATCH: 'Imzo boshqa hujjatga tegishli.',
    REJECTED: 'Imzo qabul qilinmadi: sertifikat yaroqsiz, muddati tugagan yoki bekor qilingan.',
    OUTAGE: 'Imzoni tekshirish xizmati vaqtincha ishlamayapti. Birozdan keyin urinib koʻring.',
    TOO_MANY: 'Juda koʻp urinish. Bir daqiqadan keyin qayta urinib koʻring.',
  },
  ru: {
    NOT_RUNNING: 'Программа E-IMZO не запущена. Откройте её и повторите попытку.',
    PERMISSION_DENIED:
      'Браузер заблокировал доступ к E-IMZO. Разрешите «Local network» в настройках сайта.',
    OUTDATED: 'Версия E-IMZO устарела. Обновите её.',
    API_KEY_REJECTED: 'API-KEY E-IMZO для этого сайта не принят.',
    PLUGIN_UNAVAILABLE: 'Этим типом ключа подписать нельзя.',
    EIMZO_FAILED: 'E-IMZO не смог подписать. Проверьте пароль.',
    TIMEOUT: 'E-IMZO не ответил. Повторите попытку.',
    ABORTED: 'Отменено.',
    INVALID_RESPONSE: 'Неожиданный ответ от E-IMZO.',
    NETWORK: 'Нет связи с сервером. Проверьте интернет.',
    SERVER_STATUS: 'Не удалось проверить подпись.',
    BACKEND_IN_BROWSER: 'Ошибка разработчика: @imzokit/server подключён в браузере.',
    MOBILE_EXPIRED: 'Время подписи на телефоне истекло. Начните заново.',
    DOCUMENT_MISMATCH: 'Подпись относится к другому документу.',
    REJECTED: 'Подпись не принята: сертификат недействителен, истёк или отозван.',
    OUTAGE: 'Сервис проверки подписи временно недоступен. Попробуйте позже.',
    TOO_MANY: 'Слишком много попыток. Повторите через минуту.',
  },
  en: {
    NOT_RUNNING: 'E-IMZO is not running. Open it and try again.',
    PERMISSION_DENIED:
      'The browser blocked access to E-IMZO. Allow "Local network" in the site settings.',
    OUTDATED: 'E-IMZO is out of date. Please update it.',
    API_KEY_REJECTED: 'The E-IMZO API-KEY for this site was rejected.',
    PLUGIN_UNAVAILABLE: 'This kind of key cannot sign.',
    EIMZO_FAILED: 'E-IMZO could not sign. Check the password.',
    TIMEOUT: 'E-IMZO did not answer. Try again.',
    ABORTED: 'Cancelled.',
    INVALID_RESPONSE: 'Unexpected reply from E-IMZO.',
    NETWORK: 'Cannot reach the server. Check your connection.',
    SERVER_STATUS: 'The signature could not be checked.',
    BACKEND_IN_BROWSER: 'Developer error: @imzokit/server was loaded in the browser.',
    MOBILE_EXPIRED: 'Time to sign on the phone ran out. Start again.',
    DOCUMENT_MISMATCH: 'The signature belongs to a different document.',
    REJECTED: 'Signature rejected: the certificate is invalid, expired or revoked.',
    OUTAGE: 'Signature checking is temporarily unavailable. Try again later.',
    TOO_MANY: 'Too many attempts. Try again in a minute.',
  },
};

export type MessageKey = keyof (typeof UI)['en'];

const pick = (lang: string | undefined): Lang => {
  const short = (lang ?? 'uz').slice(0, 2).toLowerCase();
  return short === 'ru' || short === 'en' ? short : 'uz';
};

/** A UI text in Uzbek (default), Russian or English. `{name}` placeholders come from `vars`. */
export function t(
  lang: Lang | string | undefined,
  key: MessageKey,
  vars: Readonly<Record<string, string | number>> = {},
): string {
  return UI[pick(lang)][key].replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ''));
}

/** What to show for the connection state, with a link when the user has something to do. */
export interface StatusText {
  text: string;
  tone: 'info' | 'ok' | 'warning' | 'error';
  action?: { label: string; href: string };
}

/**
 * One line for the connection state: "E-IMZO 6.3.7 ulandi", "E-IMZO dasturi topilmadi…"
 * (with a download link), "Brauzer … bloklagan", and so on.
 *
 * @example
 * const imzo = useImzo();
 * const status = describeStatus(imzo);          // or describeStatus(imzo, 'ru')
 * <p className={status.tone}>{status.text}</p>
 */
export function describeStatus(
  snapshot: Pick<ImzoSnapshot, 'status' | 'channel' | 'desktop' | 'version'>,
  lang?: Lang | string,
): StatusText {
  const l = pick(lang);
  if (snapshot.status === 'idle' || snapshot.status === 'connecting') {
    return { text: t(l, 'connecting'), tone: 'info' };
  }
  if (snapshot.channel === 'desktop') {
    return {
      text: t(l, 'ready', { version: snapshot.version ?? '' }).replace(/\s+/g, ' '),
      tone: 'ok',
    };
  }
  const download = { label: t(l, 'download'), href: EIMZO_DOWNLOAD_URL };
  const problem: StatusText | undefined =
    snapshot.desktop === 'not-installed'
      ? { text: t(l, 'notInstalled'), tone: 'warning', action: download }
      : snapshot.desktop === 'permission-denied'
        ? { text: t(l, 'permissionDenied'), tone: 'warning' }
        : snapshot.desktop === 'outdated'
          ? { text: t(l, 'outdated'), tone: 'warning', action: download }
          : snapshot.desktop === 'api-key-rejected'
            ? { text: t(l, 'apiKeyRejected'), tone: 'error' }
            : undefined;
  if (snapshot.channel === 'mobile') {
    // A computer without E-IMZO: say so, with the download link, and offer the phone.
    if (snapshot.desktop === 'not-installed') {
      return { text: t(l, 'notInstalledOrPhone'), tone: 'info', action: download };
    }
    // Phones ('skipped') just use the app; an installed but blocked E-IMZO gets its fix.
    return problem
      ? { ...problem, text: `${problem.text} ${t(l, 'mobileReady')}` }
      : { text: t(l, 'mobileReady'), tone: 'ok' };
  }
  return problem ?? { text: t(l, 'unavailable'), tone: 'error' };
}

/**
 * A user-facing sentence for any error ImzoKit throws, including your backend's replies
 * (401 rejected, 429 too many attempts, 503 outage).
 *
 * @example
 * {login.error && <p role="alert">{describeError(login.error)}</p>}
 */
export function describeError(error: unknown, lang?: Lang | string): string {
  const e = ImzoError.from(error);
  const table = ERRORS[pick(lang)];
  if (e.httpStatus === 401 || e.httpStatus === 403) return table.REJECTED;
  if (e.httpStatus === 429) return table.TOO_MANY;
  if (e.httpStatus === 503 || e.status === -1) return table.OUTAGE;
  return table[e.code];
}
