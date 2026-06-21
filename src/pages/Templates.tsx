import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, Eye, FileText, History, Save, X, ChevronDown, Layers, Lock } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { useTemplates, useProjects } from '@/hooks';
import PageHeader from '@/components/PageHeader';
import Badge from '@/components/Badge';
import Modal from '@/components/Modal';
import type { Template, TemplateVersion, TemplateItem } from '../../shared/types';

const DEFAULT_CATEGORIES = ['database', 'cache', 'message-queue', 'general', 'microservice'];

export default function Templates() {
  const { selectedProjectId, selectedEnv } = useAppStore();
  const { templates, loading, createTemplate, createTemplateFromConfig, updateTemplate, createNewVersion, deleteTemplate, getTemplateVersions, getTemplateVersionItems, applyTemplate } = useTemplates();
  const { projects } = useProjects();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showVersionModal, setShowVersionModal] = useState(false);
  const [showNewVersionModal, setShowNewVersionModal] = useState(false);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showFromConfigModal, setShowFromConfigModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [templateVersions, setTemplateVersions] = useState<TemplateVersion[]>([]);
  const [templateItems, setTemplateItems] = useState<TemplateItem[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<string>('');

  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formCategory, setFormCategory] = useState('general');
  const [formItems, setFormItems] = useState<TemplateItem[]>([]);
  const [formVersionDesc, setFormVersionDesc] = useState('');

  const [applyProjectId, setApplyProjectId] = useState('');
  const [applyEnvName, setApplyEnvName] = useState('development');
  const [applyVersion, setApplyVersion] = useState('');

  const [fromConfigProjectId, setFromConfigProjectId] = useState('');
  const [fromConfigEnvName, setFromConfigEnvName] = useState('development');

  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);

  const resetForm = () => {
    setFormName('');
    setFormDescription('');
    setFormCategory('general');
    setFormItems([]);
    setFormVersionDesc('');
  };

  const addFormItem = () => {
    setFormItems([...formItems, { key: '', defaultValue: '', description: '', encrypted: false }]);
  };

  const updateFormItem = (index: number, field: keyof TemplateItem, value: string | boolean) => {
    const newItems = [...formItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setFormItems(newItems);
  };

  const removeFormItem = (index: number) => {
    setFormItems(formItems.filter((_, i) => i !== index));
  };

  const handleCreateTemplate = async () => {
    if (!formName || formItems.length === 0) return;
    const validItems = formItems.filter((item) => item.key.trim() !== '');
    if (validItems.length === 0) return;
    
    const result = await createTemplate(formName, formDescription, formCategory, validItems, formVersionDesc || 'Initial version');
    if (result) {
      setShowCreateModal(false);
      resetForm();
    }
  };

  const handleCreateFromConfig = async () => {
    if (!formName || !fromConfigProjectId || !fromConfigEnvName) return;
    
    const result = await createTemplateFromConfig(
      formName,
      formDescription,
      formCategory,
      fromConfigProjectId,
      fromConfigEnvName,
      formVersionDesc || 'Created from existing config'
    );
    if (result) {
      setShowFromConfigModal(false);
      resetForm();
    }
  };

  const handleUpdateTemplate = async () => {
    if (!selectedTemplate || !formName) return;
    const result = await updateTemplate(selectedTemplate.id, {
      name: formName,
      description: formDescription,
      category: formCategory,
    });
    if (result) {
      setShowDetailModal(false);
      resetForm();
    }
  };

  const handleCreateNewVersion = async () => {
    if (!selectedTemplate || formItems.length === 0) return;
    const validItems = formItems.filter((item) => item.key.trim() !== '');
    if (validItems.length === 0 || !formVersionDesc) return;
    
    const result = await createNewVersion(selectedTemplate.id, validItems, formVersionDesc);
    if (result) {
      setShowNewVersionModal(false);
      resetForm();
    }
  };

  const handleDeleteTemplate = async (template: Template) => {
    if (!confirm(`确定删除模板 "${template.name}" 吗？`)) return;
    await deleteTemplate(template.id);
  };

  const openDetailModal = async (template: Template) => {
    setSelectedTemplate(template);
    setFormName(template.name);
    setFormDescription(template.description);
    setFormCategory(template.category);
    setShowDetailModal(true);
  };

  const openVersionModal = async (template: Template) => {
    setSelectedTemplate(template);
    const versions = await getTemplateVersions(template.id);
    if (versions) {
      setTemplateVersions(versions);
      setShowVersionModal(true);
    }
  };

  const viewVersionItems = async (version: string) => {
    if (!selectedTemplate) return;
    const items = await getTemplateVersionItems(selectedTemplate.id, version);
    if (items) {
      setTemplateItems(items);
      setSelectedVersion(version);
    }
  };

  const openNewVersionModal = async (template: Template) => {
    setSelectedTemplate(template);
    const currentVersion = template.versions.find((v) => v.version === template.currentVersion);
    if (currentVersion) {
      setFormItems([...currentVersion.items]);
    } else {
      setFormItems([]);
    }
    setFormVersionDesc('');
    setShowNewVersionModal(true);
  };

  const openApplyModal = (template: Template) => {
    setSelectedTemplate(template);
    setApplyVersion(template.currentVersion);
    setShowApplyModal(true);
  };

  useEffect(() => {
    if (showVersionModal && templateVersions.length > 0 && !selectedVersion) {
      viewVersionItems(templateVersions[templateVersions.length - 1].version);
    }
  }, [showVersionModal, templateVersions, selectedVersion]);

  const currentProject = projects.find((p) => p.id === selectedProjectId);

  return (
    <div className="animate-slide-in">
      <PageHeader title="配置模板" subtitle="管理和使用配置模板快速初始化项目环境" actions={
        <div className="flex items-center gap-2">
          <button onClick={() => { setShowFromConfigModal(true); setFromConfigProjectId(selectedProjectId || ''); setFromConfigEnvName(selectedEnv); }} className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-[#94A3B8] border border-[#334155] rounded-lg hover:bg-[#334155] transition-colors">
            <FileText className="w-4 h-4" /> 从配置创建
          </button>
          <button onClick={() => { setShowCreateModal(true); resetForm(); }} className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-emerald-500/15 text-emerald-400 rounded-lg hover:bg-emerald-500/25 transition-colors">
            <Plus className="w-4 h-4" /> 新建模板
          </button>
        </div>
      } />

      {templates.length === 0 && !loading ? (
        <div className="text-center py-16 text-[#64748B]">
          <Layers className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p className="mb-2">暂无配置模板</p>
          <p className="text-xs">点击"新建模板"或"从配置创建"开始</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates.map((template) => (
            <div key={template.id} className="bg-[#1E293B] border border-[#334155] rounded-xl p-5 hover:border-emerald-500/30 transition-colors">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-medium text-[#F1F5F9] mb-1">{template.name}</h3>
                  <p className="text-sm text-[#64748B] line-clamp-2">{template.description || '暂无描述'}</p>
                </div>
                <Badge variant="info">{template.category}</Badge>
              </div>
              <div className="flex items-center gap-4 text-xs text-[#64748B] mb-4">
                <span>版本: {template.currentVersion}</span>
                <span>共 {template.versions.length} 个版本</span>
                <span>{template.versions[0]?.items.length || 0} 个配置项</span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => openDetailModal(template)} className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 text-xs text-[#94A3B8] border border-[#334155] rounded-md hover:bg-[#334155] transition-colors">
                  <Eye className="w-3.5 h-3.5" /> 详情
                </button>
                <button onClick={() => openVersionModal(template)} className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 text-xs text-[#94A3B8] border border-[#334155] rounded-md hover:bg-[#334155] transition-colors">
                  <History className="w-3.5 h-3.5" /> 历史
                </button>
                <button onClick={() => openNewVersionModal(template)} className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 text-xs text-[#94A3B8] border border-[#334155] rounded-md hover:bg-[#334155] transition-colors">
                  <Save className="w-3.5 h-3.5" /> 更新
                </button>
                <button onClick={() => openApplyModal(template)} className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 text-xs text-emerald-400 bg-emerald-500/15 rounded-md hover:bg-emerald-500/25 transition-colors">
                  <Plus className="w-3.5 h-3.5" /> 应用
                </button>
                <button onClick={() => handleDeleteTemplate(template)} className="px-2 py-1.5 text-xs text-rose-400 hover:bg-rose-500/15 rounded-md transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={showCreateModal} onClose={() => { setShowCreateModal(false); resetForm(); }} title="新建模板">
        <div className="space-y-4 max-h-[70vh] overflow-y-auto">
          <div>
            <label className="block text-xs text-[#64748B] mb-1">模板名称</label>
            <input value={formName} onChange={(e) => setFormName(e.target.value)} className="w-full px-3 py-2 bg-[#0F172A] border border-[#334155] rounded-lg text-sm text-[#F1F5F9] focus:outline-none focus:border-emerald-500/50" placeholder="例如: MySQL 基础配置" />
          </div>
          <div>
            <label className="block text-xs text-[#64748B] mb-1">描述</label>
            <input value={formDescription} onChange={(e) => setFormDescription(e.target.value)} className="w-full px-3 py-2 bg-[#0F172A] border border-[#334155] rounded-lg text-sm text-[#F1F5F9] focus:outline-none focus:border-emerald-500/50" placeholder="模板用途描述" />
          </div>
          <div className="relative">
            <label className="block text-xs text-[#64748B] mb-1">分类</label>
            <button onClick={() => setShowCategoryDropdown(!showCategoryDropdown)} className="w-full flex items-center justify-between px-3 py-2 bg-[#0F172A] border border-[#334155] rounded-lg text-sm text-[#F1F5F9] focus:outline-none focus:border-emerald-500/50">
              <span>{formCategory}</span>
              <ChevronDown className="w-4 h-4 text-[#64748B]" />
            </button>
            {showCategoryDropdown && (
              <div className="absolute top-full left-0 mt-1 w-full bg-[#1E293B] border border-[#334155] rounded-lg shadow-xl z-20 overflow-hidden">
                {DEFAULT_CATEGORIES.map((cat) => (
                  <button key={cat} onClick={() => { setFormCategory(cat); setShowCategoryDropdown(false); }} className={`w-full text-left px-3 py-2 text-sm hover:bg-[#334155] transition-colors ${cat === formCategory ? 'text-emerald-400' : 'text-[#94A3B8]'}`}>
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs text-[#64748B] mb-1">版本描述</label>
            <input value={formVersionDesc} onChange={(e) => setFormVersionDesc(e.target.value)} className="w-full px-3 py-2 bg-[#0F172A] border border-[#334155] rounded-lg text-sm text-[#F1F5F9] focus:outline-none focus:border-emerald-500/50" placeholder="初始版本" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs text-[#64748B]">配置项</label>
              <button onClick={addFormItem} className="text-xs text-emerald-400 hover:text-emerald-300">+ 添加配置项</button>
            </div>
            <div className="space-y-2">
              {formItems.map((item, index) => (
                <div key={index} className="bg-[#0F172A] border border-[#334155] rounded-lg p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <input value={item.key} onChange={(e) => updateFormItem(index, 'key', e.target.value)} className="flex-1 px-2 py-1.5 bg-transparent border border-[#334155] rounded text-sm text-[#F1F5F9] font-mono focus:outline-none focus:border-emerald-500/50" placeholder="键名" />
                    <button onClick={() => removeFormItem(index)} className="p-1.5 text-[#64748B] hover:text-rose-400 rounded transition-colors">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <input value={item.defaultValue} onChange={(e) => updateFormItem(index, 'defaultValue', e.target.value)} className="w-full px-2 py-1.5 bg-transparent border border-[#334155] rounded text-sm text-[#94A3B8] font-mono focus:outline-none focus:border-emerald-500/50" placeholder="默认值" />
                  <input value={item.description} onChange={(e) => updateFormItem(index, 'description', e.target.value)} className="w-full px-2 py-1.5 bg-transparent border border-[#334155] rounded text-sm text-[#94A3B8] focus:outline-none focus:border-emerald-500/50" placeholder="描述" />
                  <div className="flex items-center gap-2">
                    <input type="checkbox" checked={item.encrypted} onChange={(e) => updateFormItem(index, 'encrypted', e.target.checked)} className="rounded border-[#334155] bg-[#0F172A] text-emerald-500 focus:ring-emerald-500/50" />
                    <label className="text-xs text-[#94A3B8]">加密存储</label>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => { setShowCreateModal(false); resetForm(); }} className="px-4 py-2 text-sm text-[#64748B] hover:text-[#F1F5F9] transition-colors">取消</button>
            <button onClick={handleCreateTemplate} className="px-4 py-2 text-sm bg-emerald-500/15 text-emerald-400 rounded-lg hover:bg-emerald-500/25 transition-colors">创建</button>
          </div>
        </div>
      </Modal>

      <Modal open={showFromConfigModal} onClose={() => { setShowFromConfigModal(false); resetForm(); }} title="从现有配置创建模板">
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-[#64748B] mb-1">模板名称</label>
            <input value={formName} onChange={(e) => setFormName(e.target.value)} className="w-full px-3 py-2 bg-[#0F172A] border border-[#334155] rounded-lg text-sm text-[#F1F5F9] focus:outline-none focus:border-emerald-500/50" placeholder="例如: 用户服务配置模板" />
          </div>
          <div>
            <label className="block text-xs text-[#64748B] mb-1">描述</label>
            <input value={formDescription} onChange={(e) => setFormDescription(e.target.value)} className="w-full px-3 py-2 bg-[#0F172A] border border-[#334155] rounded-lg text-sm text-[#F1F5F9] focus:outline-none focus:border-emerald-500/50" placeholder="模板用途描述" />
          </div>
          <div className="relative">
            <label className="block text-xs text-[#64748B] mb-1">分类</label>
            <button onClick={() => setShowCategoryDropdown(!showCategoryDropdown)} className="w-full flex items-center justify-between px-3 py-2 bg-[#0F172A] border border-[#334155] rounded-lg text-sm text-[#F1F5F9] focus:outline-none focus:border-emerald-500/50">
              <span>{formCategory}</span>
              <ChevronDown className="w-4 h-4 text-[#64748B]" />
            </button>
            {showCategoryDropdown && (
              <div className="absolute top-full left-0 mt-1 w-full bg-[#1E293B] border border-[#334155] rounded-lg shadow-xl z-20 overflow-hidden">
                {DEFAULT_CATEGORIES.map((cat) => (
                  <button key={cat} onClick={() => { setFormCategory(cat); setShowCategoryDropdown(false); }} className={`w-full text-left px-3 py-2 text-sm hover:bg-[#334155] transition-colors ${cat === formCategory ? 'text-emerald-400' : 'text-[#94A3B8]'}`}>
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs text-[#64748B] mb-1">版本描述</label>
            <input value={formVersionDesc} onChange={(e) => setFormVersionDesc(e.target.value)} className="w-full px-3 py-2 bg-[#0F172A] border border-[#334155] rounded-lg text-sm text-[#F1F5F9] focus:outline-none focus:border-emerald-500/50" placeholder="Created from existing config" />
          </div>
          <div>
            <label className="block text-xs text-[#64748B] mb-1">源项目</label>
            <select value={fromConfigProjectId} onChange={(e) => setFromConfigProjectId(e.target.value)} className="w-full px-3 py-2 bg-[#0F172A] border border-[#334155] rounded-lg text-sm text-[#F1F5F9] focus:outline-none focus:border-emerald-500/50">
              <option value="">选择项目</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#64748B] mb-1">源环境</label>
            <select value={fromConfigEnvName} onChange={(e) => setFromConfigEnvName(e.target.value)} className="w-full px-3 py-2 bg-[#0F172A] border border-[#334155] rounded-lg text-sm text-[#F1F5F9] focus:outline-none focus:border-emerald-500/50">
              {currentProject?.environments.map((e) => (
                <option key={e.name} value={e.name}>{e.name}</option>
              ))}
              {['development', 'testing', 'production'].map((env) => (
                !currentProject?.environments.find((e) => e.name === env) && (
                  <option key={env} value={env}>{env}</option>
                )
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => { setShowFromConfigModal(false); resetForm(); }} className="px-4 py-2 text-sm text-[#64748B] hover:text-[#F1F5F9] transition-colors">取消</button>
            <button onClick={handleCreateFromConfig} className="px-4 py-2 text-sm bg-emerald-500/15 text-emerald-400 rounded-lg hover:bg-emerald-500/25 transition-colors">创建</button>
          </div>
        </div>
      </Modal>

      <Modal open={showDetailModal} onClose={() => { setShowDetailModal(false); setSelectedTemplate(null); }} title={`编辑: ${selectedTemplate?.name}`}>
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-[#64748B] mb-1">模板名称</label>
            <input value={formName} onChange={(e) => setFormName(e.target.value)} className="w-full px-3 py-2 bg-[#0F172A] border border-[#334155] rounded-lg text-sm text-[#F1F5F9] focus:outline-none focus:border-emerald-500/50" />
          </div>
          <div>
            <label className="block text-xs text-[#64748B] mb-1">描述</label>
            <input value={formDescription} onChange={(e) => setFormDescription(e.target.value)} className="w-full px-3 py-2 bg-[#0F172A] border border-[#334155] rounded-lg text-sm text-[#F1F5F9] focus:outline-none focus:border-emerald-500/50" />
          </div>
          <div className="relative">
            <label className="block text-xs text-[#64748B] mb-1">分类</label>
            <button onClick={() => setShowCategoryDropdown(!showCategoryDropdown)} className="w-full flex items-center justify-between px-3 py-2 bg-[#0F172A] border border-[#334155] rounded-lg text-sm text-[#F1F5F9] focus:outline-none focus:border-emerald-500/50">
              <span>{formCategory}</span>
              <ChevronDown className="w-4 h-4 text-[#64748B]" />
            </button>
            {showCategoryDropdown && (
              <div className="absolute top-full left-0 mt-1 w-full bg-[#1E293B] border border-[#334155] rounded-lg shadow-xl z-20 overflow-hidden">
                {DEFAULT_CATEGORIES.map((cat) => (
                  <button key={cat} onClick={() => { setFormCategory(cat); setShowCategoryDropdown(false); }} className={`w-full text-left px-3 py-2 text-sm hover:bg-[#334155] transition-colors ${cat === formCategory ? 'text-emerald-400' : 'text-[#94A3B8]'}`}>
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => { setShowDetailModal(false); setSelectedTemplate(null); }} className="px-4 py-2 text-sm text-[#64748B] hover:text-[#F1F5F9] transition-colors">取消</button>
            <button onClick={handleUpdateTemplate} className="px-4 py-2 text-sm bg-emerald-500/15 text-emerald-400 rounded-lg hover:bg-emerald-500/25 transition-colors">保存</button>
          </div>
        </div>
      </Modal>

      <Modal open={showVersionModal} onClose={() => { setShowVersionModal(false); setSelectedTemplate(null); setTemplateVersions([]); setTemplateItems([]); setSelectedVersion(''); }} title={`版本历史: ${selectedTemplate?.name}`}>
        <div className="space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="flex flex-wrap gap-2">
            {[...templateVersions].reverse().map((version) => (
              <button key={version.version} onClick={() => viewVersionItems(version.version)} className={`px-3 py-1.5 text-xs rounded-md transition-colors ${
                selectedVersion === version.version
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : version.version === selectedTemplate?.currentVersion
                  ? 'bg-blue-500/15 text-blue-400'
                  : 'bg-[#334155] text-[#94A3B8] hover:bg-[#475569]'
              }`}>
                {version.version} {version.version === selectedTemplate?.currentVersion && '(当前)'}
              </button>
            ))}
          </div>
          {selectedVersion && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-[#64748B]">版本 {selectedVersion} 的配置项</span>
                <span className="text-xs text-[#64748B]">共 {templateItems.length} 项</span>
              </div>
              <div className="bg-[#0F172A] border border-[#334155] rounded-xl overflow-hidden">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[#334155]">
                      <th className="text-left text-xs font-medium text-[#64748B] px-3 py-2">键名</th>
                      <th className="text-left text-xs font-medium text-[#64748B] px-3 py-2">默认值</th>
                      <th className="text-left text-xs font-medium text-[#64748B] px-3 py-2">描述</th>
                      <th className="text-left text-xs font-medium text-[#64748B] px-3 py-2">状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {templateItems.map((item) => (
                      <tr key={item.key} className="border-b border-[#334155]/50">
                        <td className="px-3 py-2">
                          <span className="font-mono text-sm text-emerald-400">{item.key}</span>
                        </td>
                        <td className="px-3 py-2">
                          <span className="font-mono text-sm text-[#94A3B8]">{item.defaultValue.length > 30 ? item.defaultValue.slice(0, 30) + '...' : item.defaultValue || '-'}</span>
                        </td>
                        <td className="px-3 py-2 text-sm text-[#64748B]">{item.description || '-'}</td>
                        <td className="px-3 py-2">
                          {item.encrypted ? (
                            <Badge variant="warning">已加密</Badge>
                          ) : (
                            <Badge variant="success">明文</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 p-3 bg-[#0F172A] border border-[#334155] rounded-lg">
                <p className="text-xs text-[#64748B]">
                  <span className="text-[#94A3B8]">版本描述: </span>
                  {templateVersions.find((v) => v.version === selectedVersion)?.description || '-'}
                </p>
                <p className="text-xs text-[#64748B] mt-1">
                  <span className="text-[#94A3B8]">创建时间: </span>
                  {templateVersions.find((v) => v.version === selectedVersion)?.createdAt || '-'}
                </p>
              </div>
            </div>
          )}
          <div className="flex justify-end pt-2">
            <button onClick={() => { setShowVersionModal(false); setSelectedTemplate(null); setTemplateVersions([]); setTemplateItems([]); setSelectedVersion(''); }} className="px-4 py-2 text-sm text-[#64748B] hover:text-[#F1F5F9] transition-colors">关闭</button>
          </div>
        </div>
      </Modal>

      <Modal open={showNewVersionModal} onClose={() => { setShowNewVersionModal(false); setSelectedTemplate(null); resetForm(); }} title={`发布新版本: ${selectedTemplate?.name}`}>
        <div className="space-y-4 max-h-[70vh] overflow-y-auto">
          <div>
            <label className="block text-xs text-[#64748B] mb-1">版本描述</label>
            <input value={formVersionDesc} onChange={(e) => setFormVersionDesc(e.target.value)} className="w-full px-3 py-2 bg-[#0F172A] border border-[#334155] rounded-lg text-sm text-[#F1F5F9] focus:outline-none focus:border-emerald-500/50" placeholder="描述此版本的变更内容" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs text-[#64748B]">配置项</label>
              <button onClick={addFormItem} className="text-xs text-emerald-400 hover:text-emerald-300">+ 添加配置项</button>
            </div>
            <div className="space-y-2">
              {formItems.map((item, index) => (
                <div key={index} className="bg-[#0F172A] border border-[#334155] rounded-lg p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <input value={item.key} onChange={(e) => updateFormItem(index, 'key', e.target.value)} className="flex-1 px-2 py-1.5 bg-transparent border border-[#334155] rounded text-sm text-[#F1F5F9] font-mono focus:outline-none focus:border-emerald-500/50" placeholder="键名" />
                    <button onClick={() => removeFormItem(index)} className="p-1.5 text-[#64748B] hover:text-rose-400 rounded transition-colors">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <input value={item.defaultValue} onChange={(e) => updateFormItem(index, 'defaultValue', e.target.value)} className="w-full px-2 py-1.5 bg-transparent border border-[#334155] rounded text-sm text-[#94A3B8] font-mono focus:outline-none focus:border-emerald-500/50" placeholder="默认值" />
                  <input value={item.description} onChange={(e) => updateFormItem(index, 'description', e.target.value)} className="w-full px-2 py-1.5 bg-transparent border border-[#334155] rounded text-sm text-[#94A3B8] focus:outline-none focus:border-emerald-500/50" placeholder="描述" />
                  <div className="flex items-center gap-2">
                    <input type="checkbox" checked={item.encrypted} onChange={(e) => updateFormItem(index, 'encrypted', e.target.checked)} className="rounded border-[#334155] bg-[#0F172A] text-emerald-500 focus:ring-emerald-500/50" />
                    <label className="text-xs text-[#94A3B8]">加密存储</label>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => { setShowNewVersionModal(false); setSelectedTemplate(null); resetForm(); }} className="px-4 py-2 text-sm text-[#64748B] hover:text-[#F1F5F9] transition-colors">取消</button>
            <button onClick={handleCreateNewVersion} className="px-4 py-2 text-sm bg-emerald-500/15 text-emerald-400 rounded-lg hover:bg-emerald-500/25 transition-colors">发布新版本</button>
          </div>
        </div>
      </Modal>

      <Modal open={showApplyModal} onClose={() => { setShowApplyModal(false); setSelectedTemplate(null); }} title={`应用模板: ${selectedTemplate?.name}`}>
        <div className="space-y-4">
          <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
            <p className="text-xs text-blue-400">
              <Lock className="w-3.5 h-3.5 inline mr-1" />
              应用模板会将配置项添加到目标环境。已存在的配置项不会被覆盖。应用后，配置与模板将解除关联。
            </p>
          </div>
          <div>
            <label className="block text-xs text-[#64748B] mb-1">目标项目</label>
            <select value={applyProjectId} onChange={(e) => setApplyProjectId(e.target.value)} className="w-full px-3 py-2 bg-[#0F172A] border border-[#334155] rounded-lg text-sm text-[#F1F5F9] focus:outline-none focus:border-emerald-500/50">
              <option value="">选择项目</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#64748B] mb-1">目标环境</label>
            <select value={applyEnvName} onChange={(e) => setApplyEnvName(e.target.value)} className="w-full px-3 py-2 bg-[#0F172A] border border-[#334155] rounded-lg text-sm text-[#F1F5F9] focus:outline-none focus:border-emerald-500/50">
              {['development', 'testing', 'production'].map((env) => (
                <option key={env} value={env}>{env}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#64748B] mb-1">模板版本</label>
            <select value={applyVersion} onChange={(e) => setApplyVersion(e.target.value)} className="w-full px-3 py-2 bg-[#0F172A] border border-[#334155] rounded-lg text-sm text-[#F1F5F9] focus:outline-none focus:border-emerald-500/50">
              {selectedTemplate?.versions.map((v) => (
                <option key={v.version} value={v.version}>{v.version} {v.version === selectedTemplate.currentVersion && '(当前)'}</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => { setShowApplyModal(false); setSelectedTemplate(null); }} className="px-4 py-2 text-sm text-[#64748B] hover:text-[#F1F5F9] transition-colors">取消</button>
            <button onClick={async () => {
              if (!selectedTemplate || !applyProjectId || !applyEnvName) return;
              const result = await applyTemplate(selectedTemplate.id, applyProjectId, applyEnvName, applyVersion);
              if (result) {
                alert(`成功应用 ${result.length} 个配置项`);
                setShowApplyModal(false);
                setSelectedTemplate(null);
              }
            }} className="px-4 py-2 text-sm bg-emerald-500/15 text-emerald-400 rounded-lg hover:bg-emerald-500/25 transition-colors">应用</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
