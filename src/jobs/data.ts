/* =====================================================================
   Workline — вакансии города: смотреть, откликаться, размещать свои.
   Мок-данные для браузера; в игре их пришлёт сервер (см. README).
   ===================================================================== */

export const STATE_VERSION = 2;

/** Валюта зарплат — игровые деньги */
export const CURRENCY = '$';

export type JobType = 'full' | 'part' | 'gig';
export const JOB_TYPES: { id: JobType; label: string }[] = [
  { id: 'full', label: 'Полная занятость' },
  { id: 'part', label: 'Подработка' },
  { id: 'gig', label: 'Разовая' },
];

export type SalaryPeriod = 'hour' | 'week' | 'task';
export const PERIODS: { id: SalaryPeriod; label: string; short: string }[] = [
  { id: 'hour', label: 'в час', short: '/ч' },
  { id: 'week', label: 'в неделю', short: '/нед' },
  { id: 'task', label: 'за задачу', short: ' за задачу' },
];

export const CATEGORIES = ['Транспорт', 'Автосервис', 'Медицина', 'Охрана', 'Доставка', 'Общепит', 'Недвижимость', 'Право', 'Медиа', 'Строительство'];

export const DISTRICTS = ['Даунтаун', 'Вайнвуд', 'Веспуччи', 'Палето-Бэй', 'Сэнди-Шорс', 'Порт Лос-Сантоса', 'Рокфорд-Хиллз', 'Дель-Перро'];

/** Цвета логотипов компаний (плоские квадраты с буквой) */
export const LOGO_COLORS = ['#2f6fed', '#0e9f6e', '#e0712c', '#8b5cf6', '#d9415d', '#0b8bb3', '#a16207', '#334155'];

export interface Company {
  id: string;
  name: string;
  color: string;
  about: string;
  followers: number;
}

export interface Job {
  id: string;
  companyId: string;
  title: string;
  category: string;
  type: JobType;
  district: string;
  salaryFrom: number;
  salaryTo?: number;
  period: SalaryPeriod;
  /** человекочитаемо: «2 ч назад» */
  posted: string;
  /** порядок свежести: больше — новее */
  postedAt: number;
  desc: string;
  requirements: string[];
  /** закрыта автором — откликнуться нельзя */
  closed?: boolean;
  /** разместил игрок (ник) — вакансия видна в «Моих вакансиях» */
  ownerNick?: string;
  applicantsCount: number;
}

export type AppStatus = 'sent' | 'viewed' | 'invited' | 'rejected';
export const STATUS_LABEL: Record<AppStatus, string> = {
  sent: 'Отправлен',
  viewed: 'Просмотрен',
  invited: 'Приглашение',
  rejected: 'Отказ',
};

/** Отклик на вакансию */
export interface Application {
  id: string;
  jobId: string;
  /** кто откликнулся */
  nick: string;
  name: string;
  headline: string;
  message: string;
  phone: string;
  status: AppStatus;
  when: string;
}

export interface Me {
  nick: string;
  name: string;
  headline: string;
  phone: string;
  /** компания, от имени которой размещаются вакансии */
  companyId: string;
}

export interface JobsState {
  version: number;
  me: Me;
  companies: Company[];
  jobs: Job[];
  applications: Application[];
  saved: string[];
  /** какие статусы моих откликов я уже видел: id отклика → статус (для бейджа «Отклики») */
  seenStatus: Record<string, AppStatus>;
}

const companies: Company[] = [
  { id: 'downtown-cab', name: 'Downtown Cab Co.', color: '#e0712c', about: 'Такси по всему городу 24/7. Свои машины, топливо за счёт компании.', followers: 1840 },
  { id: 'pillbox', name: 'Pillbox Medical', color: '#d9415d', about: 'Городская больница. Скорая помощь, стационар, хирургия.', followers: 3210 },
  { id: 'ls-customs', name: 'LS Customs', color: '#334155', about: 'Тюнинг и ремонт любой сложности. Три сервиса в городе.', followers: 2675 },
  { id: 'bean-machine', name: 'Bean Machine', color: '#a16207', about: 'Сеть кофеен. Дружная команда и гибкий график.', followers: 960 },
  { id: 'gruppe', name: 'Gruppe Sechs', color: '#0e9f6e', about: 'Инкассация и охрана объектов. Официальное оформление.', followers: 1420 },
  { id: 'weazel', name: 'Weazel News', color: '#2f6fed', about: 'Новости Лос-Сантоса: эфир, репортажи, соцсети.', followers: 5120 },
  { id: 'dynasty8', name: 'Dynasty 8', color: '#8b5cf6', about: 'Агентство недвижимости. Продажа и аренда жилья и бизнеса.', followers: 1105 },
  { id: 'gopostal', name: 'GoPostal', color: '#0b8bb3', about: 'Доставка посылок и почты по штату.', followers: 780 },
  { id: 'my-co', name: 'Мастерская Рика', color: '#2f6fed', about: 'Небольшая мастерская на Веспуччи.', followers: 12 },
];

const jobs: Job[] = [
  {
    id: 'j1', companyId: 'pillbox', title: 'Фельдшер скорой помощи', category: 'Медицина', type: 'full', district: 'Даунтаун',
    salaryFrom: 900, salaryTo: 1200, period: 'week', posted: '2 ч назад', postedAt: 98,
    desc: 'Выезды по вызовам, первая помощь на месте и доставка пациентов в больницу. Смены по 4 часа, работа в паре.',
    requirements: ['Права категории B', 'Курс первой помощи', 'Спокойствие в стрессовых ситуациях'],
    applicantsCount: 14,
  },
  {
    id: 'j2', companyId: 'downtown-cab', title: 'Водитель такси', category: 'Транспорт', type: 'part', district: 'Даунтаун',
    salaryFrom: 35, salaryTo: 60, period: 'hour', posted: '4 ч назад', postedAt: 96,
    desc: 'Свободный график: выходите на линию, когда удобно. Машина и топливо — наши, чаевые — ваши.',
    requirements: ['Права категории B', 'Знание города', 'Вежливость с пассажирами'],
    applicantsCount: 31,
  },
  {
    id: 'j3', companyId: 'ls-customs', title: 'Автомеханик', category: 'Автосервис', type: 'full', district: 'Порт Лос-Сантоса',
    salaryFrom: 1000, salaryTo: 1500, period: 'week', posted: 'вчера', postedAt: 90,
    desc: 'Ремонт и обслуживание машин клиентов, установка тюнинга. Инструмент и подъёмники предоставляем.',
    requirements: ['Опыт ремонта от 2 недель', 'Аккуратность', 'Умение работать в команде'],
    applicantsCount: 9,
  },
  {
    id: 'j4', companyId: 'bean-machine', title: 'Бариста', category: 'Общепит', type: 'part', district: 'Вайнвуд',
    salaryFrom: 25, salaryTo: 30, period: 'hour', posted: 'вчера', postedAt: 88,
    desc: 'Готовить кофе, встречать гостей и держать стойку в порядке. Научим всему с нуля.',
    requirements: ['Доброжелательность', 'Пунктуальность'],
    applicantsCount: 22,
  },
  {
    id: 'j5', companyId: 'gruppe', title: 'Охранник-инкассатор', category: 'Охрана', type: 'full', district: 'Рокфорд-Хиллз',
    salaryFrom: 1300, period: 'week', posted: '2 дня назад', postedAt: 80,
    desc: 'Сопровождение инкассаторских машин по маршруту. Бронежилет и рация выдаются.',
    requirements: ['Лицензия на оружие', 'Без судимостей', 'Хорошая физическая форма'],
    applicantsCount: 6,
  },
  {
    id: 'j6', companyId: 'weazel', title: 'Репортёр', category: 'Медиа', type: 'part', district: 'Дель-Перро',
    salaryFrom: 150, salaryTo: 400, period: 'task', posted: '3 дня назад', postedAt: 70,
    desc: 'Снимать события города и готовить короткие репортажи. Оплата за каждый вышедший материал.',
    requirements: ['Свой транспорт', 'Грамотная речь', 'Готовность быстро выезжать на события'],
    applicantsCount: 11,
  },
  {
    id: 'j7', companyId: 'dynasty8', title: 'Риелтор', category: 'Недвижимость', type: 'full', district: 'Рокфорд-Хиллз',
    salaryFrom: 600, period: 'week', posted: '4 дня назад', postedAt: 60,
    desc: 'Показы домов и офисов, сопровождение сделок. Ставка плюс процент с каждой сделки.',
    requirements: ['Умение договариваться', 'Деловой стиль'],
    applicantsCount: 5,
  },
  {
    id: 'j8', companyId: 'gopostal', title: 'Курьер на день', category: 'Доставка', type: 'gig', district: 'Палето-Бэй',
    salaryFrom: 250, period: 'task', posted: 'неделю назад', postedAt: 40,
    desc: 'Развезти 12 посылок по Палето-Бэй и Сэнди-Шорс. Фургон наш.',
    requirements: ['Права категории B'],
    applicantsCount: 3,
  },
  {
    id: 'j9', companyId: 'my-co', ownerNick: 'rick_v', title: 'Помощник механика', category: 'Автосервис', type: 'part', district: 'Веспуччи',
    salaryFrom: 30, salaryTo: 40, period: 'hour', posted: '5 дней назад', postedAt: 50,
    desc: 'Помогать с ремонтом и приёмкой машин. Можно без опыта — научу.',
    requirements: ['Желание учиться', 'Пунктуальность'],
    applicantsCount: 2,
  },
];

const applications: Application[] = [
  // мои отклики (rick_v откликается на чужие вакансии)
  { id: 'a1', jobId: 'j3', nick: 'rick_v', name: 'Рик Вэнс', headline: 'Механик · Веспуччи', message: 'Здравствуйте! Держу свою мастерскую, хочу набраться опыта с крупными машинами.', phone: '555-0142', status: 'viewed', when: 'вчера' },
  { id: 'a2', jobId: 'j6', nick: 'rick_v', name: 'Рик Вэнс', headline: 'Механик · Веспуччи', message: 'Готов выезжать вечером.', phone: '555-0142', status: 'invited', when: '2 дня назад' },
  { id: 'a3', jobId: 'j5', nick: 'rick_v', name: 'Рик Вэнс', headline: 'Механик · Веспуччи', message: 'Лицензия есть.', phone: '555-0142', status: 'rejected', when: '3 дня назад' },
  // отклики на мою вакансию
  { id: 'a4', jobId: 'j9', nick: 'lena_ko', name: 'Лена Ковач', headline: 'Ищу подработку · Вайнвуд', message: 'Привет! Немного разбираюсь в машинах, вечером свободна.', phone: '555-0198', status: 'sent', when: '1 ч назад' },
  { id: 'a5', jobId: 'j9', nick: 'big_tony', name: 'Тони Маркетти', headline: 'Водитель эвакуатора', message: 'Работал на эвакуаторе, знаю город. Когда можно подойти?', phone: '555-0117', status: 'viewed', when: 'вчера' },
];

export const initialState: JobsState = {
  version: STATE_VERSION,
  me: { nick: 'rick_v', name: 'Рик Вэнс', headline: 'Механик · Веспуччи', phone: '555-0142', companyId: 'my-co' },
  companies,
  jobs,
  applications,
  saved: ['j1'],
  // отказ по a3 уже видели, приглашение по a2 — новое (бейдж «Отклики» = 1)
  seenStatus: { a1: 'viewed', a3: 'rejected' },
};

/* ---------- форматирование ---------- */

/** Разряды через неразрывный пробел: «$1 200» не разрывается переносом */
const n = (v: number) => Math.round(v).toLocaleString('ru-RU').replace(/[\s\u00a0\u202f]/g, '\u00a0');

/**
 * «$900–1 200/нед», «от $1 300/нед», «$250 за задачу».
 * Без верхней границы ставка в час/неделю — минимальная («от»), оплата за задачу — фиксированная.
 */
export function salaryText(j: Pick<Job, 'salaryFrom' | 'salaryTo' | 'period'>): string {
  const per = PERIODS.find((p) => p.id === j.period)?.short ?? '';
  if (j.salaryTo && j.salaryTo > j.salaryFrom) return `${CURRENCY}${n(j.salaryFrom)}\u2013${n(j.salaryTo)}${per}`;
  const prefix = j.period === 'task' ? '' : 'от\u00a0';
  return `${prefix}${CURRENCY}${n(j.salaryFrom)}${per}`;
}

/** Вакансия свежая (за последние сутки) — по человекочитаемой метке «posted» */
export const isFresh = (j: Pick<Job, 'posted'>) => /только что|мин|ч назад|час/.test(j.posted);

export const typeLabel = (t: JobType) => JOB_TYPES.find((x) => x.id === t)?.label ?? '';

export function plural(count: number, one: string, few: string, many: string): string {
  const m10 = count % 10;
  const m100 = count % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}
