export interface DevCliConfig {
	rootDir: string;
	agentBrowserStateFile: string;
	serverUrl: () => string;
}
