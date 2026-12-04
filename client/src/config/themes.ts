export type ThemeId = 'ocean' | 'sage' | 'monochrome' | 'classic';

export interface ThemeTokens {
  '--theme-bg-base': string;
  '--theme-navbar-bg': string;
  '--theme-card-bg': string;
  '--theme-card-text': string;
  '--theme-card-border': string;
  '--theme-logo': string;
  '--theme-accent': string;
  '--theme-button-primary': string;
  '--theme-button-primary-hover': string;
  '--theme-button-text': string;
}

export interface ThemeTemplate {
  id: ThemeId;
  label: string;
  previewColor: string;
  tokens: ThemeTokens;
}

export const DEFAULT_THEME_ID: ThemeId = 'ocean';

export const THEME_TEMPLATES: readonly ThemeTemplate[] = [
  {
    id: 'ocean',
    label: 'Ocean (Default)',
    previewColor: '#086288',
    tokens: {
      '--theme-bg-base': '#086288',
      '--theme-navbar-bg': '#086288',
      '--theme-card-bg': '#fee6ba',
      '--theme-card-text': '#086288',
      '--theme-card-border': '#4882ab',
      '--theme-logo': '#fee6ba',
      '--theme-accent': '#93d0f8',
      '--theme-button-primary': '#086288',
      '--theme-button-primary-hover': '#4882ab',
      '--theme-button-text': '#fee6ba'
    }
  },
  {
    id: 'sage',
    label: 'Sage Green',
    previewColor: '#5b6c54',
    tokens: {
      '--theme-bg-base': '#5b6c54',
      '--theme-navbar-bg': '#5b6c54',
      '--theme-card-bg': '#d1e8cf',
      '--theme-card-text': '#5b6c54',
      '--theme-card-border': '#859b7d',
      '--theme-logo': '#acc5a6',
      '--theme-accent': '#acc5a6',
      '--theme-button-primary': '#5b6c54',
      '--theme-button-primary-hover': '#859b7d',
      '--theme-button-text': '#d1e8cf'
    }
  },
  {
    id: 'monochrome',
    label: 'Black & White',
    previewColor: '#000000',
    tokens: {
      '--theme-bg-base': '#000000',
      '--theme-navbar-bg': '#000000',
      '--theme-card-bg': '#ffffff',
      '--theme-card-text': '#000000',
      '--theme-card-border': '#000000',
      '--theme-logo': '#ffffff',
      '--theme-accent': '#ffffff',
      '--theme-button-primary': '#000000',
      '--theme-button-primary-hover': '#1a1a1a',
      '--theme-button-text': '#ffffff'
    }
  },
  {
    id: 'classic',
    label: 'Classic Purple',
    previewColor: '#46178f',
    tokens: {
      '--theme-bg-base': '#46178f',
      '--theme-navbar-bg': '#320f6b',
      '--theme-card-bg': '#ffffff',
      '--theme-card-text': '#222222',
      '--theme-card-border': '#46178f',
      '--theme-logo': '#ffffff',
      '--theme-accent': '#ffa602',
      '--theme-button-primary': '#ffa602',
      '--theme-button-primary-hover': '#e69500',
      '--theme-button-text': '#ffffff'
    }
  }
];

export function getThemeTemplate(id: string | null | undefined): ThemeTemplate {
  return THEME_TEMPLATES.find(t => t.id === id) || THEME_TEMPLATES[0];
}
