import { JsonRepository } from './JsonRepository.js';
import type { TemplatesData, Template, TemplateVersion, TemplateItem } from '../../shared/types.js';

export class TemplateRepository {
  private repo: JsonRepository<TemplatesData>;

  constructor() {
    this.repo = new JsonRepository<TemplatesData>('templates.json', {
      templates: [],
    });
  }

  async getData(): Promise<TemplatesData> {
    return this.repo.read();
  }

  async saveData(data: TemplatesData): Promise<void> {
    await this.repo.write(data);
  }

  async getAllTemplates(): Promise<Template[]> {
    const data = await this.getData();
    return data.templates;
  }

  async getTemplateById(id: string): Promise<Template | undefined> {
    const data = await this.getData();
    return data.templates.find((t) => t.id === id);
  }

  async createTemplate(template: Template): Promise<Template> {
    const data = await this.getData();
    data.templates.push(template);
    await this.saveData(data);
    return template;
  }

  async updateTemplate(id: string, updates: Partial<Template>): Promise<Template | null> {
    const data = await this.getData();
    const idx = data.templates.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    data.templates[idx] = { ...data.templates[idx], ...updates, updatedAt: new Date().toISOString() };
    await this.saveData(data);
    return data.templates[idx];
  }

  async deleteTemplate(id: string): Promise<boolean> {
    const data = await this.getData();
    const idx = data.templates.findIndex((t) => t.id === id);
    if (idx === -1) return false;
    data.templates.splice(idx, 1);
    await this.saveData(data);
    return true;
  }

  async addTemplateVersion(templateId: string, version: TemplateVersion): Promise<Template | null> {
    const data = await this.getData();
    const template = data.templates.find((t) => t.id === templateId);
    if (!template) return null;
    template.versions.push(version);
    template.currentVersion = version.version;
    template.updatedAt = new Date().toISOString();
    await this.saveData(data);
    return template;
  }

  async getTemplateVersion(templateId: string, version: string): Promise<TemplateVersion | undefined> {
    const template = await this.getTemplateById(templateId);
    if (!template) return undefined;
    return template.versions.find((v) => v.version === version);
  }

  async getCurrentTemplateItems(templateId: string): Promise<TemplateItem[] | null> {
    const template = await this.getTemplateById(templateId);
    if (!template) return null;
    const currentVersion = template.versions.find((v) => v.version === template.currentVersion);
    return currentVersion ? currentVersion.items : null;
  }

  async getTemplateItemsByVersion(templateId: string, version: string): Promise<TemplateItem[] | null> {
    const templateVersion = await this.getTemplateVersion(templateId, version);
    return templateVersion ? templateVersion.items : null;
  }
}

export const templateRepository = new TemplateRepository();
