export type Genre = 'history' | 'whatif' | 'experiment' | 'legend' | 'other'
export type MovieStatus = 'draft' | 'rendering' | 'done' | 'failed'
export type TimeOfDay = 'dawn' | 'day' | 'evening' | 'night'

export interface Movie {
  id: string
  title: string
  genre: Genre
  status: MovieStatus
  duration: number // seconds
  shots: number
  updated: string
  from: string
  to: string
  emoji: string
}

export interface Character {
  id: string
  name: string
  category: string
  emoji: string
  note?: string
}

export interface Scene {
  id: string
  name: string
  category: string
  time: TimeOfDay
  from: string
  to: string
}

export interface Shot {
  id: string
  say: string
  bg: string
  items: string[]
  view: 'wide' | 'mid' | 'close' | 'face'
  cam: 'static' | 'push' | 'pull' | 'pan'
}

export interface Draft {
  title: string
  genre: Genre
  topic: string
  hook: string
  tone: string
  duration: number
  voice: 'male' | 'female'
  music: string
  brand: string
  caption: string
  hashtags: string[]
  shots: Shot[]
}

export interface RenderJob {
  id: string
  title: string
  quality: '720p' | '1080p'
  progress: number
  status: 'queued' | 'rendering' | 'done' | 'failed'
  stage: string
  eta: string
}
