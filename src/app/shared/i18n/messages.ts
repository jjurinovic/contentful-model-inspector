import { de } from './translations/de';
import { en } from './translations/en';

export type AppLocale = 'en' | 'de';
export type MessageKey = keyof typeof en;
export type Messages = Readonly<Record<MessageKey, string>>;
export type MessageParams = Readonly<Record<string, string | number>>;

export const DICTIONARIES: Readonly<Record<AppLocale, Messages>> = { en, de };
