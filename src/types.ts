export interface VideoSource {
  label: string;
  type: 'mp4' | 'iframe' | 'embed';
  url: string;
  embedHtml: string;
}

export interface BloggerPostItem {
  id: string;
  title: string;
  url: string;
  published: string;
  author: string;
  thumbnail: string;
  labels: string[];
  excerpt: string;
  duration: string;
  views?: string;
  sources: VideoSource[];
  sponsorGate: boolean;
}

export interface BloggerThemeSettings {
  siteName: string;
  siteTagline: string;
  defaultTheme: 'dark' | 'light';
  accentColor: string;
  goldAccentColor: string;
  heroLabel: string;
  trendingLabel: string;
  popularLabel: string;
  postsPerPage: number;
  telegramChannelUrl: string;
  telegramGroupUrl: string;
  ageGateEnabled: boolean;
  ageGateTitle: string;
  ageGateMessage: string;
  ageGateExitUrl: string;
  sponsorGateEnabled: boolean;
  sponsorDirectUrl: string;
  sponsorButtonLabel: string;
  sponsorWaitSeconds: number;
  topBannerHtml: string;
  inFeedAdHtml: string;
  belowPlayerAdHtml: string;
  socialBarScriptNote: string;
  customFooterText: string;
}
