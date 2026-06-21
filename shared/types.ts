export interface ConfigItem {
  key: string;
  value: string;
  description: string;
  encrypted: boolean;
  iv?: string;
  tag?: string;
  updatedAt: string;
  updatedBy: string;
}

export interface Environment {
  name: string;
  configs: ConfigItem[];
}

export interface Project {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  environments: Environment[];
}

export interface LogEntry {
  id: string;
  timestamp: string;
  type: 'pull' | 'change' | 'encrypt' | 'decrypt' | 'client_register' | 'notify';
  clientIp: string;
  clientName: string;
  project: string;
  environment: string;
  detail: string;
}

export interface ClientInfo {
  id: string;
  name: string;
  ip: string;
  token: string;
  lastHeartbeat: string;
  online: boolean;
}

export interface ConfigData {
  encryptionKey: string;
  projects: Project[];
}

export interface LogsData {
  logs: LogEntry[];
}

export interface ClientsData {
  clients: ClientInfo[];
}

export interface PullResponse {
  configs: Record<string, string>;
  version: string;
  pulledAt: string;
}

export type LogType = LogEntry['type'];

export interface TemplateItem {
  key: string;
  defaultValue: string;
  description: string;
  encrypted: boolean;
}

export interface TemplateVersion {
  version: string;
  items: TemplateItem[];
  description: string;
  createdAt: string;
  createdBy: string;
}

export interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  currentVersion: string;
  versions: TemplateVersion[];
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface TemplatesData {
  templates: Template[];
}

export interface ApplyTemplateRequest {
  templateId: string;
  version?: string;
}

export interface CreateTemplateFromConfigRequest {
  name: string;
  description: string;
  category: string;
  projectId: string;
  envName: string;
  versionDescription?: string;
}
