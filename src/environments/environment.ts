export interface AppEnvironment {
  readonly production: boolean;
  readonly apiBaseUrl: string;
  readonly appName: string;
}

export const environment: AppEnvironment = {
  production: true,
  apiBaseUrl: '/api',
  appName: 'BuildZync Contractor Portal',
};
