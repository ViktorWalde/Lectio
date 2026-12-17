import { PaletteMeta } from '../models';

export const PALETTES: readonly PaletteMeta[] = [
  {
    id: 'amber_paper',
    name: 'Papel Âmbar',
    desc: 'Diurno quente',
    bg: '#F4EDE1',
    surface: '#EFE5D5',
    text: '#2E2419',
    accent: '#B5621E',
  },
  {
    id: 'papyrus',
    name: 'Papiro Suave',
    desc: 'Baixo reflexo',
    bg: '#EAE1CE',
    surface: '#E2D6BE',
    text: '#2B2318',
    accent: '#8E5A2B',
  },
  {
    id: 'deep_amber',
    name: 'Âmbar Profundo',
    desc: 'Crepúsculo',
    bg: '#1F1A15',
    surface: '#2A231C',
    text: '#E9DCC9',
    accent: '#D98E45',
  },
  {
    id: 'night_sepia',
    name: 'Sépia Noturno',
    desc: 'Zero azul',
    bg: '#15120F',
    surface: '#1F1A15',
    text: '#DCCBB4',
    accent: '#C9823E',
  },
];
