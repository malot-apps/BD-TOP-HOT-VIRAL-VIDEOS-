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
  sources: VideoSource[];
  sponsorGate: boolean;
}

export interface BloggerThemeSettings {
  siteName: string;
  siteTagline: string;
  defaultTheme: 'dark' | 'light';
  accentColor: string;
  heroLabel: string;
  trendingLabel: string;
  postsPerPage: number;
  telegramChannelUrl: string;
  telegramGroupUrl: string;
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
