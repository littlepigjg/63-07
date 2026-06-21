import { Router } from 'express';
import { templateService } from '../services/TemplateService.js';
import type { TemplateItem } from '../../shared/types.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const templates = await templateService.getAllTemplates();
    res.json({ success: true, data: templates });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to fetch templates' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const template = await templateService.getTemplateById(req.params.id);
    if (!template) {
      res.status(404).json({ success: false, error: 'Template not found' });
      return;
    }
    res.json({ success: true, data: template });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to fetch template' });
  }
});

router.get('/:id/versions', async (req, res) => {
  try {
    const versions = await templateService.getTemplateVersions(req.params.id);
    if (!versions) {
      res.status(404).json({ success: false, error: 'Template not found' });
      return;
    }
    res.json({ success: true, data: versions });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to fetch template versions' });
  }
});

router.get('/:id/versions/:version/items', async (req, res) => {
  try {
    const items = await templateService.getTemplateVersionItems(req.params.id, req.params.version);
    if (!items) {
      res.status(404).json({ success: false, error: 'Template or version not found' });
      return;
    }
    res.json({ success: true, data: items });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to fetch template items' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, description, category, items, versionDescription } = req.body;
    if (!name || !items || !Array.isArray(items)) {
      res.status(400).json({ success: false, error: 'Name and items are required' });
      return;
    }
    const template = await templateService.createTemplate(
      name,
      description || '',
      category || 'general',
      items as TemplateItem[],
      versionDescription
    );
    res.status(201).json({ success: true, data: template });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to create template' });
  }
});

router.post('/from-config', async (req, res) => {
  try {
    const { name, description, category, projectId, envName, versionDescription } = req.body;
    if (!name || !projectId || !envName) {
      res.status(400).json({ success: false, error: 'Name, projectId and envName are required' });
      return;
    }
    const template = await templateService.createTemplateFromConfig(
      name,
      description || '',
      category || 'general',
      projectId,
      envName,
      versionDescription
    );
    if (!template) {
      res.status(404).json({ success: false, error: 'Project or environment not found' });
      return;
    }
    res.status(201).json({ success: true, data: template });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to create template from config' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { name, description, category } = req.body;
    const updates: Partial<Pick<import('../../shared/types.js').Template, 'name' | 'description' | 'category'>> = {};
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (category !== undefined) updates.category = category;
    
    const template = await templateService.updateTemplateMetadata(req.params.id, updates);
    if (!template) {
      res.status(404).json({ success: false, error: 'Template not found' });
      return;
    }
    res.json({ success: true, data: template });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to update template' });
  }
});

router.post('/:id/versions', async (req, res) => {
  try {
    const { items, versionDescription } = req.body;
    if (!items || !Array.isArray(items) || !versionDescription) {
      res.status(400).json({ success: false, error: 'Items and versionDescription are required' });
      return;
    }
    const template = await templateService.createNewVersion(
      req.params.id,
      items as TemplateItem[],
      versionDescription
    );
    if (!template) {
      res.status(404).json({ success: false, error: 'Template not found' });
      return;
    }
    res.status(201).json({ success: true, data: template });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to create new version' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const deleted = await templateService.deleteTemplate(req.params.id);
    if (!deleted) {
      res.status(404).json({ success: false, error: 'Template not found' });
      return;
    }
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to delete template' });
  }
});

router.post('/:id/apply/:projectId/:envName', async (req, res) => {
  try {
    const { version } = req.body;
    const items = await templateService.applyTemplateToEnvironment(
      req.params.projectId,
      req.params.envName,
      req.params.id,
      version
    );
    if (!items) {
      res.status(404).json({ success: false, error: 'Template, project or environment not found' });
      return;
    }
    res.json({ success: true, data: items });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to apply template' });
  }
});

export default router;
