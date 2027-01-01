import { create } from 'zustand'
import type { JobOfferPayload } from '@shared/Extension.types'

export enum Tabs {
  PROFILE_SELECTOR = 'profile_selector', // first tab when opening the app
  WELCOME = 'welcome',
  PERSONAL = 'personal',
  EXPERIENCE = 'experience',
  EDUCATION = 'education',
  PROJECTS = 'projects',
  SKILLS = 'skills',
  CVMAKER = 'cv_maker',
  SETTINGS = "SETTINGS",
  DASHBOARD = "DASHBOARD",
  RESUME_LIBRARY = "RESUME_LIBRARY",
  OPPORTUNITIES = "OPPORTUNITIES",
  CONTACTS = "CONTACTS",
  QUESTIONS_LIBRARY = "QUESTIONS_LIBRARY", // interview questions + saved form answers
  TIMELINE = "TIMELINE"
}

type UiState = {
  aiAvailable: boolean
  setAiAvailable: (available: boolean) => void
  selectedTab: Tabs
  setSelectedTab: (tab: Tabs) => void
  activeCvSessionId: string | null;
  loadCvSession: (id: string) => void;
  /** An application to open in the dashboard, asked for from another page. */
  applicationToOpen: string | null;
  showApplication: (id: string) => void;
  // extension management
  incomingJob: JobOfferPayload & { id: string } | null;
  setIncomingJob: (job: JobOfferPayload & { id: string } | null) => void;
}

export const useUiStore = create<UiState>((set) => ({
  aiAvailable: false,
  setAiAvailable: (available: boolean) => {
    set({ aiAvailable: available })
  },
  selectedTab: Tabs.PROFILE_SELECTOR,
  setSelectedTab: (tab: Tabs) => {
    set({ selectedTab: tab })
  },
  activeCvSessionId: null,
  loadCvSession: (id: string) => {
    set({ activeCvSessionId: id || null })
  },
  applicationToOpen: null,
  showApplication: (id) => set({ selectedTab: Tabs.DASHBOARD, applicationToOpen: id }),
  incomingJob: null,
  setIncomingJob: (job) => set({ incomingJob: job }),
}))