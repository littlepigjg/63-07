import { useState, useCallback, useEffect, useRef } from 'react';
import { api } from '@/utils/api';
import type { Template, TemplateVersion, TemplateItem } from '../../shared/types';

interface UseTemplatesOptions {
  autoRefresh?: boolean;
}

export function useTemplates(options: UseTemplatesOptions = {}) {
  const { autoRefresh = true } = options;
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastFetchRef = useRef<number>(0);
  const MIN_REFRESH_INTERVAL = 2000;

  const fetchTemplates = useCallback(async () => {
    const now = Date.now();
    if (now - lastFetchRef.current < MIN_REFRESH_INTERVAL) {
      return;
    }
    lastFetchRef.current = now;

    setLoading(true);
    setError(null);
    try {
      const res = await api.get<Template[]>('/templates');
      if (res.success && res.data) {
        setTemplates(res.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch templates');
    } finally {
      setLoading(false);
    }
  }, []);

  const getTemplate = useCallback(async (id: string) => {
    const res = await api.get<Template>(`/templates/${id}`);
    return res.success && res.data ? res.data : null;
  }, []);

  const getTemplateVersions = useCallback(async (id: string) => {
    const res = await api.get<TemplateVersion[]>(`/templates/${id}/versions`);
    return res.success && res.data ? res.data : null;
  }, []);

  const getTemplateVersionItems = useCallback(async (id: string, version: string) => {
    const res = await api.get<TemplateItem[]>(`/templates/${id}/versions/${version}/items`);
    return res.success && res.data ? res.data : null;
  }, []);

  const createTemplate = useCallback(async (
    name: string,
    description: string,
    category: string,
    items: TemplateItem[],
    versionDescription?: string
  ) => {
    const res = await api.post<Template>('/templates', {
      name,
      description,
      category,
      items,
      versionDescription,
    });
    if (res.success && res.data) {
      lastFetchRef.current = 0;
      await fetchTemplates();
      return res.data;
    }
    return null;
  }, [fetchTemplates]);

  const createTemplateFromConfig = useCallback(async (
    name: string,
    description: string,
    category: string,
    projectId: string,
    envName: string,
    versionDescription?: string
  ) => {
    const res = await api.post<Template>('/templates/from-config', {
      name,
      description,
      category,
      projectId,
      envName,
      versionDescription,
    });
    if (res.success && res.data) {
      lastFetchRef.current = 0;
      await fetchTemplates();
      return res.data;
    }
    return null;
  }, [fetchTemplates]);

  const updateTemplate = useCallback(async (id: string, updates: Partial<Pick<Template, 'name' | 'description' | 'category'>>) => {
    const res = await api.put<Template>(`/templates/${id}`, updates);
    if (res.success && res.data) {
      lastFetchRef.current = 0;
      await fetchTemplates();
      return res.data;
    }
    return null;
  }, [fetchTemplates]);

  const createNewVersion = useCallback(async (id: string, items: TemplateItem[], versionDescription: string) => {
    const res = await api.post<Template>(`/templates/${id}/versions`, {
      items,
      versionDescription,
    });
    if (res.success && res.data) {
      lastFetchRef.current = 0;
      await fetchTemplates();
      return res.data;
    }
    return null;
  }, [fetchTemplates]);

  const deleteTemplate = useCallback(async (id: string) => {
    const res = await api.delete(`/templates/${id}`);
    if (res.success) {
      lastFetchRef.current = 0;
      await fetchTemplates();
      return true;
    }
    return false;
  }, [fetchTemplates]);

  const applyTemplate = useCallback(async (templateId: string, projectId: string, envName: string, version?: string) => {
    const res = await api.post<TemplateItem[]>(`/templates/${templateId}/apply/${projectId}/${envName}`, {
      version,
    });
    return res.success && res.data ? res.data : null;
  }, []);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  return {
    templates,
    loading,
    error,
    fetchTemplates,
    getTemplate,
    getTemplateVersions,
    getTemplateVersionItems,
    createTemplate,
    createTemplateFromConfig,
    updateTemplate,
    createNewVersion,
    deleteTemplate,
    applyTemplate,
  };
}
