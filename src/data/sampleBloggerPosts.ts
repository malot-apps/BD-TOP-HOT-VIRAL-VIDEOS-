import type { BloggerPostItem } from '../types';

const SAMPLE_MP4_A = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4';
const SAMPLE_MP4_B = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4';
const SAMPLE_MP4_C = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4';

export const SAMPLE_BLOGGER_POSTS: BloggerPostItem[] = [
  {
    id: 'post_screening_room',
    title: 'The Private Screening Room: Spatial Acoustics & 35mm Projection',
    url: '#post/private-screening-room',
    published: '2026-12-08',
    author: 'Editorial Desk',
    thumbnail: '/src/assets/images/hero_cinema_atelier_1797015440503.jpg',
    labels: ['Featured', 'Cinema & Craft', 'Trending'],
    excerpt: 'An inside study of timber slat acoustic diffusion, calibrated projection luminance, and cinema room ergonomics.',
    duration: '14:22',
    sponsorGate: false,
    sources: [
      { label: 'Server 1 · 1080p MP4', type: 'mp4', url: SAMPLE_MP4_A, embedHtml: '' },
      { label: 'Server 2 · Backup Mirror', type: 'mp4', url: SAMPLE_MP4_B, embedHtml: '' },
    ],
  },
  {
    id: 'post_cnc_prototype',
    title: 'Anodized Prototypes: Five-Axis Milling for Field Instruments',
    url: '#post/anodized-prototypes',
    published: '2026-12-05',
    author: 'Editorial Desk',
    thumbnail: '/src/assets/images/video_tech_keynote_1797015440182.jpg',
    labels: ['Featured', 'Industrial Design', 'Trending'],
    excerpt: 'Inside a boutique industrial design lab building tactile field controllers from billet aluminum and matte glass.',
    duration: '11:08',
    sponsorGate: true,
    sources: [
      { label: 'Server 1 · Direct MP4', type: 'mp4', url: SAMPLE_MP4_B, embedHtml: '' },
      { label: 'Server 2 · Fallback Mirror', type: 'mp4', url: SAMPLE_MP4_C, embedHtml: '' },
    ],
  },
  {
    id: 'post_alpine_ridge',
    title: 'Blue Hour Ridge: Aerial Cinematography Above Glacial Valleys',
    url: '#post/blue-hour-ridge',
    published: '2026-12-02',
    author: 'Field Unit',
    thumbnail: '/src/assets/images/video_alpine_expedition_1797015440659.jpg',
    labels: ['Featured', 'Expedition'],
    excerpt: 'High-altitude camera stabilization, battery thermal strategy, and natural light grading at 3,400 meters.',
    duration: '18:45',
    sponsorGate: true,
    sources: [
      { label: 'Server 1 · HD MP4', type: 'mp4', url: SAMPLE_MP4_C, embedHtml: '' },
      { label: 'Server 2 · Mirror MP4', type: 'mp4', url: SAMPLE_MP4_A, embedHtml: '' },
    ],
  },
  {
    id: 'post_sound_design',
    title: 'Reel-to-Reel & Modular Synthesis: Warmth in Scoring',
    url: '#post/reel-to-reel-synthesis',
    published: '2026-11-28',
    author: 'Studio Lab',
    thumbnail: '/src/assets/images/video_sound_design_1797015441138.jpg',
    labels: ['Sound Design', 'Trending'],
    excerpt: 'How contemporary film composers pair patchable analog oscillators with quarter-inch tape saturation.',
    duration: '09:54',
    sponsorGate: false,
    sources: [
      { label: 'Server 1 · Direct MP4', type: 'mp4', url: SAMPLE_MP4_A, embedHtml: '' },
    ],
  },
  {
    id: 'post_museum_atrium',
    title: 'Concrete & Daylight: Sequencing Civic Museum Galleries',
    url: '#post/concrete-and-daylight',
    published: '2026-11-24',
    author: 'Architecture Desk',
    thumbnail: '/src/assets/images/video_urban_architecture_1797015441545.jpg',
    labels: ['Architecture', 'Trending'],
    excerpt: 'Architectural walkthrough examining poured-concrete cantilevers, dusk skylights, and acoustic stillness.',
    duration: '12:15',
    sponsorGate: false,
    sources: [
      { label: 'Server 1 · Direct MP4', type: 'mp4', url: SAMPLE_MP4_B, embedHtml: '' },
    ],
  },
  {
    id: 'post_culinary_craft',
    title: 'Single Origin & Stoneware: Rituals of Specialty Extraction',
    url: '#post/single-origin-stoneware',
    published: '2026-11-19',
    author: 'Culture Desk',
    thumbnail: '/src/assets/images/video_culinary_craft_1797015442126.jpg',
    labels: ['Culinary Craft'],
    excerpt: 'A tactile portrait of wheel-thrown ceramic vessels, water chemistry, and precision pour-over calibration.',
    duration: '07:40',
    sponsorGate: false,
    sources: [
      { label: 'Server 1 · Direct MP4', type: 'mp4', url: SAMPLE_MP4_C, embedHtml: '' },
    ],
  },
];
