import type { AIAnalysisStatus } from "@shared/AIAnalysisStatus";
import type { CoverLetterStatusPayload, GenerateCoverLetterDTO } from "@shared/CoverLetter.types";
import type { Experience } from "@shared/Experience.interface";
import type { McpPermissions } from "@shared/mcp.types";
import type { JobOfferPayload } from "@shared/Extension.types";
import type { ApplicationDetailsDto, ApplicationEditDto, ApplicationsChangedEvent, CVSessionDataDTO, JobApplicationStatus, NewApplicationEventDto, PastApplicationDto } from "@shared/jobApplications.type";
import type { OnProgressCallback } from "@shared/OllamaDownloadStatus";
import type { Language } from "@shared/profile.interface";
import type { ProfilesData } from "@shared/profilesData.interface";
import type { Project } from "@shared/projects.interface";
import type { RewriteResumeOptions } from "@shared/RewriteResume.type";
import type { VaultImportPayload, VaultOffer } from "@shared/vault.types";
import type { SavedAnswerDto } from "@shared/answers.types";
import type { InterviewQuestionDto, QuestionsExportRequest } from "@shared/interviewQuestions.types";
import { CONTACTS_API_METHODS, type ContactsApi } from "@shared/contacts.types";
import type { AdzunaQuery, DiscoveredJobStatus, DiscoveryRunStatus, DiscoverySettings } from "@shared/discovery.types";

export const api = {
    minimize: () => window.api.minimize(),
    maximize: () => window.api.maximize(),
    close: () => window.api.close(),
    openFolder: async (folderPath: string) => await window.api.openFolder(folderPath),
    getProfilesList: async () => await window.api.getProfilesList(),
    addProfile: async (firstname: string, lastname: string, language: Language) => await window.api.addProfile(firstname, lastname, language),
    loadProfile: async (id: string) => await window.api.loadProfile(id),
    checkAIAvailability: async () => await window.api.checkAIAvailability(),
    updateSection: async (id: string, section: keyof ProfilesData, newData: ProfilesData[keyof ProfilesData]) => await window.api.updateSection(id, section, newData),
    generatePDF: async (html: string, fileName: string, applicationId?: string) => await window.api.generatePDF(html, fileName, applicationId),
    syncDb: async (profileId: string, experiences: Experience[], projects: Project[]) => await window.api.syncDb(profileId, experiences, projects),
    analyseMandate: async (rawMandate: string, language: Language, useAi: boolean, jobTitle?: string) => await window.api.analyseMandate(rawMandate, language, useAi, jobTitle),
    onAnalysisStatus: (callback: (data: { status: AIAnalysisStatus; message?: string; data?: unknown }) => void) => window.api.onAnalysisStatus(callback),
    reduceKeywordCount: (keyword: string, amount?: number) => window.api.reduceKeywordCount(keyword, amount),
    getOllamaInfos: async () => await window.api.getOllamaInfos(),
    detectOllama: async (uri: string) => await window.api.detectOllama(uri),
    getAvailableOllamaModels: async () => await window.api.getAvailableOllamaModels(),
    setPreferredOllamaModel: async (modelName: string) => await window.api.setPreferredOllamaModel(modelName),
    getOllamaSystemRecommendations: async () => await window.api.getOllamaSystemRecommendations(),
    installOllama: async (modelName: string) => await window.api.installOllama(modelName),
    onOllamaProgress: (callback: (status: Parameters<OnProgressCallback>[0]) => void) => window.api.onOllamaProgress(callback),
    getApiKey: async () => await window.api.getApiKey(),
    setupGemini: async (apiKey: string) => await window.api.setupGemini(apiKey),
    onError: (callback: (error: string) => void) => window.api.onError(callback),
    getDefaultExportPath: async () => { return await window.api.getDefaultExportPath() },
    selectExportFolder: async () => { return await window.api.selectExportFolder() },
    setDefaultExportPath: async (path: string) => { return await window.api.setDefaultExportPath(path) },
    rewriteResume: async (options: RewriteResumeOptions) => { return await window.api.rewriteResume(options) },
    getTopKeywords: async (limit: number = 10) => { return await window.api.getTopKeywords(limit) },
    saveCVSession: async (data: Partial<CVSessionDataDTO>) => { return await window.api.saveCVSession(data) },
    getKeyStats: async () => { return await window.api.getKeyStats() },
    getApplications: async () => { return await window.api.getApplications() },
    addPastApplication: (dto: PastApplicationDto) => window.api.addPastApplication(dto),
    updateApplicationStatus: async (id: string, newStatus: JobApplicationStatus) => { return await window.api.updateApplicationStatus(id, newStatus) },
    getApplicationWithTimeline: async (applicationId: string) => { return await window.api.getApplicationWithTimeline(applicationId) },
    setEditorSession: (applicationId: string | null) => window.api.setEditorSession(applicationId),
    getCVSession: async (applicationId: string) => { return await window.api.getCVSession(applicationId) },
    openResumeFolder: async (applicationId: string) => { return await window.api.openResumeFolder(applicationId) },
    getResumePdf: async (applicationId: string) => { return await window.api.getResumePdf(applicationId) },
    generateCoverLetter: async (options: GenerateCoverLetterDTO) => { return await window.api.generateCoverLetter(options) },
    onCoverLetterStatusUpdate: (callback: (payload: CoverLetterStatusPayload) => void) => window.api.onCoverLetterStatusUpdate(callback),
    deleteApplication: async (applicationId: string) => { return await window.api.deleteApplication(applicationId) },
    addApplicationEvent: async (applicationId: string, dto: NewApplicationEventDto) => { return await window.api.addApplicationEvent(applicationId, dto) },
    deleteApplicationEvent: async (eventId: number) => { return await window.api.deleteApplicationEvent(eventId) },
    updateApplicationDetails: async (applicationId: string, details: ApplicationDetailsDto) => { return await window.api.updateApplicationDetails(applicationId, details) },
    editApplication: async (applicationId: string, dto: ApplicationEditDto) => { return await window.api.editApplication(applicationId, dto) },
    getReminders: async (limit?: number) => { return await window.api.getReminders(limit) },
    getSilentApplications: async () => { return await window.api.getSilentApplications() },
    markNoResponse: async (ids: string[]) => { return await window.api.markNoResponse(ids) },
    undoNoResponse: async (ids: string[]) => { return await window.api.undoNoResponse(ids) },
    onJobReceived: (callback: (jobData: JobOfferPayload) => void) => window.api.onJobReceived(callback),
    onApplicationsChanged: (callback: (event: ApplicationsChangedEvent) => void) => window.api.onApplicationsChanged(callback),
    vault: {
        list: () => window.api.vault.list(),
        import: (payload: VaultImportPayload) => window.api.vault.import(payload),
        rename: (id: string, name: string) => window.api.vault.rename(id, name),
        remove: (id: string) => window.api.vault.remove(id),
        open: (id: string) => window.api.vault.open(id),
        reveal: (id: string) => window.api.vault.reveal(id),
        match: (offer: VaultOffer, limit?: number) => window.api.vault.match(offer, limit),
    },
    mcp: {
        status: () => window.api.mcp.status(),
        setPermissions: (changes: Partial<McpPermissions>) => window.api.mcp.setPermissions(changes),
        connectClaudeDesktop: () => window.api.mcp.connectClaudeDesktop(),
        disconnectClaudeDesktop: () => window.api.mcp.disconnectClaudeDesktop(),
    },
    templates: {
        list: () => window.api.templates.list(),
        import: (reservedIds: string[]) => window.api.templates.import(reservedIds),
        remove: (fileName: string) => window.api.templates.remove(fileName),
        export: (source: string, suggestedName: string) => window.api.templates.export(source, suggestedName),
        openFolder: () => window.api.templates.openFolder(),
    },
    answers: {
        list: () => window.api.answers.list(),
        add: (dto: SavedAnswerDto) => window.api.answers.add(dto),
        update: (id: string, dto: SavedAnswerDto) => window.api.answers.update(id, dto),
        remove: (id: string) => window.api.answers.remove(id),
    },
    // read window.api on each call, like the rest of this file: it does not exist when tests import api.ts
    contacts: Object.fromEntries(CONTACTS_API_METHODS.map((method) =>
        [method, (...args: unknown[]) => (window.api.contacts[method] as (...values: unknown[]) => unknown)(...args)])) as unknown as ContactsApi,
    interviewQuestions: {
        list: () => window.api.interviewQuestions.list(),
        forApplication: (applicationId: string) => window.api.interviewQuestions.forApplication(applicationId),
        add: (dto: InterviewQuestionDto) => window.api.interviewQuestions.add(dto),
        update: (id: string, dto: InterviewQuestionDto) => window.api.interviewQuestions.update(id, dto),
        remove: (id: string) => window.api.interviewQuestions.remove(id),
        export: (request: QuestionsExportRequest) => window.api.interviewQuestions.export(request),
        openExport: () => window.api.interviewQuestions.openExport(),
        onChanged: (callback: () => void) => window.api.interviewQuestions.onChanged(callback),
    },
    discovery: {
        listSources: () => window.api.discovery.listSources(),
        addSource: (input: string) => window.api.discovery.addSource(input),
        removeSource: (id: number) => window.api.discovery.removeSource(id),
        setSourceEnabled: (id: number, enabled: boolean) => window.api.discovery.setSourceEnabled(id, enabled),
        getSettings: () => window.api.discovery.getSettings(),
        saveSettings: (settings: DiscoverySettings) => window.api.discovery.saveSettings(settings),
        suggestFilters: () => window.api.discovery.suggestFilters(),
        addSearch: (query: AdzunaQuery) => window.api.discovery.addSearch(query),
        adzunaStatus: () => window.api.discovery.adzunaStatus(),
        connectAdzuna: (appId: string, appKey: string) => window.api.discovery.connectAdzuna(appId, appKey),
        disconnectAdzuna: () => window.api.discovery.disconnectAdzuna(),
        listJobs: () => window.api.discovery.listJobs(),
        setJobStatus: (id: number, status: DiscoveredJobStatus) => window.api.discovery.setJobStatus(id, status),
        prepareJob: (id: number) => window.api.discovery.prepareJob(id),
        markOpened: (id: number) => window.api.discovery.markOpened(id),
        start: () => window.api.discovery.start(),
        cancel: () => window.api.discovery.cancel(),
        getStatus: () => window.api.discovery.getStatus(),
        onStatus: (callback: (status: DiscoveryRunStatus) => void) => window.api.discovery.onStatus(callback),
        onJobsChanged: (callback: () => void) => window.api.discovery.onJobsChanged(callback),
    },
}