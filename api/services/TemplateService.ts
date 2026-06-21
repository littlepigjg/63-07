import { templateRepository } from '../repositories/TemplateRepository.js';
import { configRepository } from '../repositories/ConfigRepository.js';
import { encryptionService } from './EncryptionService.js';
import { logService } from './LogService.js';
import crypto from 'crypto';
import type { Template, TemplateVersion, TemplateItem, ConfigItem } from '../../shared/types.js';

export class TemplateService {
  async getAllTemplates(): Promise<Template[]> {
    return templateRepository.getAllTemplates();
  }

  async getTemplateById(id: string): Promise<Template | undefined> {
    return templateRepository.getTemplateById(id);
  }

  async getTemplateVersions(id: string): Promise<TemplateVersion[] | null> {
    const template = await templateRepository.getTemplateById(id);
    if (!template) return null;
    return template.versions;
  }

  async getTemplateVersionItems(id: string, version: string): Promise<TemplateItem[] | null> {
    return templateRepository.getTemplateItemsByVersion(id, version);
  }

  async createTemplate(
    name: string,
    description: string,
    category: string,
    items: TemplateItem[],
    versionDescription: string = 'Initial version'
  ): Promise<Template> {
    const version = this.generateVersion();
    const now = new Date().toISOString();

    const templateVersion: TemplateVersion = {
      version,
      items,
      description: versionDescription,
      createdAt: now,
      createdBy: 'admin',
    };

    const template: Template = {
      id: `tmpl_${crypto.randomUUID().slice(0, 8)}`,
      name,
      description,
      category,
      currentVersion: version,
      versions: [templateVersion],
      createdAt: now,
      updatedAt: now,
      createdBy: 'admin',
    };

    const result = await templateRepository.createTemplate(template);
    await logService.addLog('change', '', 'admin', '', '', `创建模板: ${name} (${template.id})`);
    return result;
  }

  async createTemplateFromConfig(
    name: string,
    description: string,
    category: string,
    projectId: string,
    envName: string,
    versionDescription: string = 'Created from existing config'
  ): Promise<Template | null> {
    const configs = await configRepository.getEnvironmentConfigs(projectId, envName);
    if (!configs) return null;

    const project = await configRepository.getProjectById(projectId);

    const items: TemplateItem[] = await Promise.all(
      configs
        .filter((c) => c.key !== '_init')
        .map(async (c) => {
          let defaultValue = c.value;
          if (c.encrypted && c.iv && c.tag) {
            try {
              defaultValue = await encryptionService.decrypt(c.value, c.iv, c.tag);
            } catch {
              defaultValue = '';
            }
          }
          return {
            key: c.key,
            defaultValue,
            description: c.description,
            encrypted: c.encrypted,
          };
        })
    );

    const result = await this.createTemplate(name, description, category, items, versionDescription);
    await logService.addLog(
      'change',
      '',
      'admin',
      projectId,
      envName,
      `从项目 ${project?.name || projectId} 的 ${envName} 环境创建模板: ${name}`
    );
    return result;
  }

  async updateTemplateMetadata(id: string, updates: Partial<Pick<Template, 'name' | 'description' | 'category'>>): Promise<Template | null> {
    const template = await templateRepository.getTemplateById(id);
    if (!template) return null;
    const result = await templateRepository.updateTemplate(id, updates);
    if (result) {
      await logService.addLog('change', '', 'admin', '', '', `更新模板元数据: ${result.name} (${id})`);
    }
    return result;
  }

  async createNewVersion(
    id: string,
    items: TemplateItem[],
    versionDescription: string
  ): Promise<Template | null> {
    const template = await templateRepository.getTemplateById(id);
    if (!template) return null;

    const version = this.generateVersion();
    const templateVersion: TemplateVersion = {
      version,
      items,
      description: versionDescription,
      createdAt: new Date().toISOString(),
      createdBy: 'admin',
    };

    const result = await templateRepository.addTemplateVersion(id, templateVersion);
    if (result) {
      await logService.addLog(
        'change',
        '',
        'admin',
        '',
        '',
        `模板 ${template.name} (${id}) 发布新版本: ${version}`
      );
    }
    return result;
  }

  async deleteTemplate(id: string): Promise<boolean> {
    const template = await templateRepository.getTemplateById(id);
    if (!template) return false;
    const result = await templateRepository.deleteTemplate(id);
    if (result) {
      await logService.addLog('change', '', 'admin', '', '', `删除模板: ${template.name} (${id})`);
    }
    return result;
  }

  async applyTemplateToEnvironment(
    projectId: string,
    envName: string,
    templateId: string,
    version?: string
  ): Promise<ConfigItem[] | null> {
    const template = await templateRepository.getTemplateById(templateId);
    if (!template) return null;

    const targetVersion = version || template.currentVersion;
    const items = await templateRepository.getTemplateItemsByVersion(templateId, targetVersion);
    if (!items) return null;

    const project = await configRepository.getProjectById(projectId);
    if (!project) return null;

    const createdItems: ConfigItem[] = [];
    for (const item of items) {
      let storedValue = item.defaultValue;
      let iv: string | undefined;
      let tag: string | undefined;

      if (item.encrypted) {
        const result = await encryptionService.encrypt(item.defaultValue);
        storedValue = result.encrypted;
        iv = result.iv;
        tag = result.tag;
      }

      const configItem: ConfigItem = {
        key: item.key,
        value: storedValue,
        description: item.description,
        encrypted: item.encrypted,
        iv,
        tag,
        updatedAt: new Date().toISOString(),
        updatedBy: 'admin',
      };

      const existing = await configRepository.addConfigItem(projectId, envName, configItem);
      if (existing) {
        createdItems.push(existing);
      }
    }

    await logService.addLog(
      'change',
      '',
      'admin',
      projectId,
      envName,
      `应用模板 ${template.name} (${templateId} v${targetVersion}) 到环境 ${envName}`
    );

    return createdItems;
  }

  private generateVersion(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const random = crypto.randomUUID().slice(0, 4);
    return `${year}.${month}.${day}-${random}`;
  }
}

export const templateService = new TemplateService();
