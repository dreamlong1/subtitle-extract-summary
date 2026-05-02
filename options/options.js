/**
 * Options 设置页面逻辑
 * 适配新的 HTML 结构，实现所有功能
 */

document.addEventListener('DOMContentLoaded', () => {
    // ===== 元素引用 =====
    // 主题切换
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    
    // 导航
    const navItems = document.querySelectorAll('.nav-item');
    const pageProviders = document.getElementById('page-providers');
    const pageTemplates = document.getElementById('page-templates');
    const pageGeneral = document.getElementById('page-general');
    const pageBackup = document.getElementById('page-backup');
    const pageAbout = document.getElementById('page-about');

    // 服务提供商页面
    const addProviderBtn = document.getElementById('add-provider-btn');
    const providersList = document.getElementById('providers-list');
    const providersListCard = document.getElementById('providers-list-card');
    const noProvidersEmpty = document.getElementById('no-providers-empty');
    const configEmpty = document.getElementById('config-empty');
    const providerFormWrapper = document.getElementById('provider-form-wrapper');
    const configEditTitle = document.getElementById('config-edit-title');
    const providerName = document.getElementById('provider-name');
    const apiUrl = document.getElementById('api-url');
    const apiKey = document.getElementById('api-key');
    const apiModel = document.getElementById('api-model');
    const toggleKeyVisibility = document.getElementById('toggle-key-visibility');
    const systemPrompt = document.getElementById('system-prompt');
    const customPrompt = document.getElementById('custom-prompt');
    const maxTokens = document.getElementById('max-tokens');
    const maxTokensValue = document.getElementById('max-tokens-value');
    const temperature = document.getElementById('temperature');
    const temperatureValue = document.getElementById('temperature-value');
    const promptCollapsible = document.getElementById('prompt-collapsible');
    const advancedCollapsible = document.getElementById('advanced-collapsible');
    const testConnectionBtn = document.getElementById('test-connection-btn');
    const saveProviderBtn = document.getElementById('save-provider-btn');
    const deleteProviderBtn = document.getElementById('delete-provider-btn');
    const providerStatusMsg = document.getElementById('provider-status-msg');

    // 提示词模板页面
    const addTemplateBtn = document.getElementById('add-template-btn');
    const templatesGrid = document.getElementById('templates-grid');

    // 常规设置页面
    const debugModeToggle = document.getElementById('debug-mode-toggle');
    const autoSummarizeToggle = document.getElementById('auto-summarize-toggle');
    const languagePriority = document.getElementById('language-priority');

    // 备份与恢复页面
    const exportBtn = document.getElementById('export-btn');
    const importBtn = document.getElementById('import-btn');
    const importFileInput = document.getElementById('import-file-input');
    const resetBtn = document.getElementById('reset-btn');

    // 关于页面
    const readmeContent = document.getElementById('readme-content');

    // Toast
    const toast = document.getElementById('toast');

    // 模板编辑弹窗
    const templateModalOverlay = document.getElementById('template-modal-overlay');
    const templateModalTitle = document.getElementById('template-modal-title');
    const templateNameInput = document.getElementById('template-name-input');
    const templateSystemInput = document.getElementById('template-system-input');
    const templateUserInput = document.getElementById('template-user-input');
    const templateModalClose = document.getElementById('template-modal-close');
    const templateModalCancel = document.getElementById('template-modal-cancel');
    const templateModalSave = document.getElementById('template-modal-save');

    // 确认弹窗
    const confirmModalOverlay = document.getElementById('confirm-modal-overlay');
    const confirmTitle = document.getElementById('confirm-title');
    const confirmDesc = document.getElementById('confirm-desc');
    const confirmCancel = document.getElementById('confirm-cancel');
    const confirmConfirm = document.getElementById('confirm-confirm');

    // ===== 状态变量 =====
    let providers = [];
    let activeProviderId = null;
    let editingProviderId = null;
    let templates = [];
    let activeTemplateId = null;
    let editingTemplateId = null;
    let confirmCallback = null;

    // ===== 预设提示词模板
    const DEFAULT_TEMPLATES = [
        {
            id: 'default_summary',
            name: '结构化总结',
            systemPrompt: '你是一个专业且高效的内容分析师。你的任务是阅读视频的完整字幕，并将其提炼为结构清晰、易于阅读的总结笔记。请保持客观中立，使用 Markdown 格式排版。',
            userPrompt: '请根据以下视频字幕，完成结构化总结：\n视频标题：{title}\n语言：{lang}\n\n请包含以下四个部分进行输出：\n1. 🎯 【一句话总结】：用 50 字以内概括视频的最核心主旨。\n2. 📝 【核心要点】：分点列出 3-5 个最重要的信息或观点。\n3. 💡 【深度解析】：简述视频中提到的关键案例、技术细节或论证过程。\n4. 思考/启示：这期视频能给我们带来什么价值或反思。\n\n字幕内容：\n{subtitle}'
        },
        {
            id: 'default_learning',
            name: '费曼学习笔记',
            systemPrompt: '你是一位顶尖的常青藤名校教授助理，擅长从长篇大论中萃取知识精髓，将其转化为高质量的学习笔记。',
            userPrompt: '这篇字幕来自视频《{title}》，语言为 {lang}。请阅读后为我生成一份高质量的"费曼技巧学习笔记"：\n\n1. 不要只是转述，请**重构内容的逻辑结构**，按主题分类输出。\n2. 提取出字幕中出现的所有**专有名词/核心概念**，并给出简明解释。\n3. 如果演讲者提出了某个问题，请明确写出对应的问题和解决思路。\n4. 请用清晰的 Markdown 层级标题进行组织编排。\n\n以下是字幕内容：\n{subtitle}'
        },
        {
            id: 'default_interview',
            name: '访谈/Q&A 整理',
            systemPrompt: '你是一位资深的记者与播客编辑，擅长捕捉多方对话中的思维火花，剔除寒暄和口水话，提炼出最有价值的 Q&A（问答）或观点碰撞。',
            userPrompt: '以下是视频《{title}》的字幕提取文本。这通常是一个访谈或播客节目：\n\n请你帮我整理出：\n1. 访谈的核心议题是什么？\n2. 以【Q&A问答】的形式，列出对话中抛出的核心问题，以及被采访者的详细回答观点。\n3. 提炼出采访中令人印象深刻的金句（如果有的话）。\n\n对话记录：\n{subtitle}'
        },
        {
            id: 'default_quick',
            name: '快速摘要',
            systemPrompt: '你是一个无情的摘要机器，你需要用最少的字数传递最大密度的信息。',
            userPrompt: '请快速阅读《{title}》的字幕，并告诉我：\n\n1. 这个视频到底在讲什么？\n2. 最终得出的结论是什么？\n3. 这个视频适合什么样的人看？\n\n内容：\n{subtitle}'
        }
    ];

    // ===== 主题功能 =====
    function initTheme() {
        const savedTheme = localStorage.getItem('subtitleTheme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
    }

    function toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('subtitleTheme', newTheme);
        showToast(`已切换到${newTheme === 'dark' ? '深色' : '浅色'}模式`, 'success');
    }

    // ===== Toast 功能 =====
    function showToast(message, type = 'success') {
        const toastContent = toast.querySelector('.toast-content');
        const toastIcon = toast.querySelector('.toast-icon');
        const toastText = toast.querySelector('.toast-text');

        let iconSvg = '';
        if (type === 'success') {
            iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>';
        } else if (type === 'error') {
            iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>';
        } else if (type === 'warning') {
            iconSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>';
        }

        toastIcon.innerHTML = iconSvg;
        toastText.textContent = message;
        toast.className = `toast ${type}`;

        setTimeout(() => toast.classList.add('show'), 10);

        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    // ===== 确认弹窗 =====
    function showConfirm(title, desc, callback) {
        confirmTitle.textContent = title;
        confirmDesc.textContent = desc;
        confirmCallback = callback;
        confirmModalOverlay.classList.add('show');
    }

    function hideConfirm() {
        confirmModalOverlay.classList.remove('show');
        confirmCallback = null;
    }

    // ===== 导航功能 =====
    function switchPage(pageName) {
        navItems.forEach(item => {
            const isActive = item.dataset.page === pageName;
            item.classList.toggle('active', isActive);
        });

        pageProviders.style.display = pageName === 'providers' ? 'block' : 'none';
        pageTemplates.style.display = pageName === 'templates' ? 'block' : 'none';
        pageGeneral.style.display = pageName === 'general' ? 'block' : 'none';
        pageBackup.style.display = pageName === 'backup' ? 'block' : 'none';
        pageAbout.style.display = pageName === 'about' ? 'block' : 'none';

        if (pageName === 'about') {
            loadReadme();
        }
    }

    // ===== 加载 README =====
    async function loadReadme() {
        if (readmeContent.dataset.loaded) return;
        try {
            const response = await fetch(chrome.runtime.getURL('../README.md'));
            const text = await response.text();
            readmeContent.innerHTML = markdownToHtml(text);
            readmeContent.dataset.loaded = 'true';
        } catch (e) {
            readmeContent.innerHTML = '<p style="color: var(--text-muted);">无法加载 README 文件</p>';
        }
    }

    // ===== 生成唯一 ID =====
    function generateId() {
        return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    // ===== 服务提供商管理 =====
    function loadProviders() {
        chrome.storage.local.get(['aiProviders', 'activeProviderId', 'aiConfig'], (result) => {
            providers = result.aiProviders || [];
            activeProviderId = result.activeProviderId || null;

            if (providers.length === 0 && result.aiConfig && result.aiConfig.key) {
                const migrated = {
                    id: generateId(),
                    name: '默认配置',
                    url: result.aiConfig.url || '',
                    key: result.aiConfig.key || '',
                    model: result.aiConfig.model || '',
                    systemPrompt: '',
                    customPrompt: result.aiConfig.prompt || '',
                    maxTokens: 4000,
                    temperature: 0.7
                };
                providers = [migrated];
                activeProviderId = migrated.id;
                saveProviders();
            }

            renderProviderList();
        });
    }

    function saveProviders() {
        chrome.storage.local.set({
            aiProviders: providers,
            activeProviderId: activeProviderId
        });
    }

    function renderProviderList() {
        providersList.innerHTML = '';

        if (providers.length === 0) {
            noProvidersEmpty.style.display = 'flex';
            configEmpty.style.display = 'flex';
            providerFormWrapper.style.display = 'none';
            return;
        }

        noProvidersEmpty.style.display = 'none';

        providers.forEach(provider => {
            const item = document.createElement('div');
            item.className = 'provider-item' + (editingProviderId === provider.id ? ' selected' : '');
            item.innerHTML = `
                <div class="provider-radio ${activeProviderId === provider.id ? 'active' : ''}" data-id="${provider.id}"></div>
                <div class="provider-info">
                    <div class="provider-name">${provider.name || '未命名'}</div>
                    <div class="provider-model">${provider.model || '未设置模型'}</div>
                </div>
            `;

            item.addEventListener('click', (e) => {
                if (e.target.closest('.provider-radio')) return;
                editProvider(provider.id);
            });

            item.querySelector('.provider-radio').addEventListener('click', (e) => {
                e.stopPropagation();
                activateProvider(provider.id);
            });

            providersList.appendChild(item);
        });

        if (!editingProviderId && providers.length > 0) {
            editProvider(providers[0].id);
        }
    }

    function editProvider(id) {
        editingProviderId = id;
        const provider = providers.find(p => p.id === id);
        if (!provider) return;

        configEmpty.style.display = 'none';
        providerFormWrapper.style.display = 'block';
        configEditTitle.textContent = provider.name || '编辑配置';

        providerName.value = provider.name || '';
        apiUrl.value = provider.url || '';
        apiKey.value = provider.key || '';
        apiModel.value = provider.model || '';
        systemPrompt.value = provider.systemPrompt || '';
        customPrompt.value = provider.customPrompt || '';

        const tokens = provider.maxTokens || 4000;
        const temp = provider.temperature !== undefined ? provider.temperature : 0.7;
        maxTokens.value = tokens;
        maxTokensValue.textContent = tokens;
        temperature.value = temp;
        temperatureValue.textContent = temp;

        deleteProviderBtn.style.display = providers.length > 1 ? 'flex' : 'none';
        hideStatusMessage();

        renderProviderList();
    }

    function activateProvider(id) {
        activeProviderId = id;
        saveProviders();
        renderProviderList();
        showToast('已切换到该配置', 'success');
    }

    function addNewProvider() {
        const newProvider = {
            id: generateId(),
            name: '新配置 ' + (providers.length + 1),
            url: '',
            key: '',
            model: '',
            systemPrompt: '',
            customPrompt: '',
            maxTokens: 4000,
            temperature: 0.7
        };
        providers.push(newProvider);

        if (providers.length === 1) {
            activeProviderId = newProvider.id;
        }

        saveProviders();
        editProvider(newProvider.id);
        renderProviderList();
        showToast('已创建新配置', 'success');
    }

    function saveCurrentProvider() {
        if (!editingProviderId) return;

        const provider = providers.find(p => p.id === editingProviderId);
        if (!provider) return;

        provider.name = providerName.value.trim() || '未命名';
        provider.url = apiUrl.value.trim();
        provider.key = apiKey.value.trim();
        provider.model = apiModel.value.trim();
        provider.systemPrompt = systemPrompt.value.trim();
        provider.customPrompt = customPrompt.value.trim();
        provider.maxTokens = parseInt(maxTokens.value, 10) || 4000;
        provider.temperature = parseFloat(temperature.value) || 0.7;

        configEditTitle.textContent = provider.name;
        saveProviders();
        renderProviderList();
        showStatusMessage('配置已保存', 'success');
        showToast('配置已保存', 'success');
    }

    function deleteCurrentProvider() {
        if (!editingProviderId) return;
        if (providers.length <= 1) {
            showToast('至少需要保留一个配置', 'warning');
            return;
        }

        showConfirm('删除配置', '确定要删除这个配置吗？此操作不可撤销。', () => {
            providers = providers.filter(p => p.id !== editingProviderId);

            if (activeProviderId === editingProviderId) {
                activeProviderId = providers.length > 0 ? providers[0].id : null;
            }

            editingProviderId = providers.length > 0 ? providers[0].id : null;

            saveProviders();
            renderProviderList();

            if (editingProviderId) {
                editProvider(editingProviderId);
            }

            showToast('配置已删除', 'success');
        });
    }

    function showStatusMessage(text, type) {
        providerStatusMsg.textContent = text;
        providerStatusMsg.className = 'status-message ' + type;
        providerStatusMsg.style.display = 'block';
    }

    function hideStatusMessage() {
        providerStatusMsg.style.display = 'none';
    }

    // ===== 连接测试 =====
    function testConnection() {
        const url = apiUrl.value.trim();
        const key = apiKey.value.trim();
        const model = apiModel.value.trim();

        if (!url || !key) {
            showStatusMessage('请先填写 API 地址和密钥', 'error');
            return;
        }

        hideStatusMessage();
        testConnectionBtn.disabled = true;
        testConnectionBtn.innerHTML = `
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="spinner">
                <circle cx="12" cy="12" r="10"></circle>
            </svg>
            测试中...
        `;

        chrome.runtime.sendMessage({
            action: 'testConnection',
            config: { url, key, model }
        }, (response) => {
            testConnectionBtn.disabled = false;
            testConnectionBtn.innerHTML = `
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                    <polyline points="22 4 12 14.01 9 11.01"></polyline>
                </svg>
                连接测试
            `;

            if (chrome.runtime.lastError) {
                showStatusMessage(`通信错误: ${chrome.runtime.lastError.message}`, 'error');
                return;
            }

            if (response && response.success) {
                const latency = response.latency || 0;
                let msg = `连接成功！延迟: ${latency}ms`;

                if (response.aiConnectionContent && response.aiConnectionContent.trim().length > 0) {
                    if (response.aiConnectionContent.startsWith('RAW:')) {
                        msg += ` (格式异常)`;
                    }
                } else {
                    msg += ' (AI无回复内容)';
                }

                showStatusMessage(msg, 'success');
            } else {
                let errorDetails = (response && (response.data || response.error)) || 'Unknown Error';
                try {
                    const json = JSON.parse(errorDetails);
                    errorDetails = JSON.stringify(json, null, 2);
                } catch (e) {}
                if (errorDetails.length > 300) errorDetails = errorDetails.substring(0, 300) + '...';
                showStatusMessage(`连接失败: ${errorDetails}`, 'error');
            }
        });
    }

    // ===== 提示词模板管理 =====
    function loadTemplates() {
        chrome.storage.local.get(['promptTemplates', 'activeTemplateId'], (result) => {
            templates = result.promptTemplates || [];
            activeTemplateId = result.activeTemplateId || null;

            if (templates.length === 0) {
                templates = DEFAULT_TEMPLATES.map(t => ({ ...t, id: generateId() }));
                activeTemplateId = templates[0].id;
                saveTemplates();
            }

            renderTemplates();
        });
    }

    function saveTemplates() {
        chrome.storage.local.set({
            promptTemplates: templates,
            activeTemplateId: activeTemplateId
        });
    }

    function renderTemplates() {
        templatesGrid.innerHTML = '';

        templates.forEach(template => {
            const card = document.createElement('div');
            card.className = 'template-card' + (activeTemplateId === template.id ? ' active' : '');
            card.innerHTML = `
                <div class="template-header">
                    <div class="template-name">${template.name || '未命名'}</div>
                    <div class="template-actions">
                        <button class="icon-btn edit-template" data-id="${template.id}" title="编辑">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                            </svg>
                        </button>
                        <button class="icon-btn delete-template" data-id="${template.id}" title="删除">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    </div>
                </div>
                <div class="template-preview">${template.userPrompt ? escapeHtml(template.userPrompt.substring(0, 150)) + '...' : '无内容'}</div>
                <span class="template-badge">${activeTemplateId === template.id ? '当前使用' : '点击激活'}</span>
            `;

            card.addEventListener('click', (e) => {
                if (e.target.closest('.edit-template') || e.target.closest('.delete-template')) return;
                activateTemplate(template.id);
            });

            card.querySelector('.edit-template').addEventListener('click', (e) => {
                e.stopPropagation();
                openTemplateEditor(template.id);
            });

            card.querySelector('.delete-template').addEventListener('click', (e) => {
                e.stopPropagation();
                deleteTemplate(template.id);
            });

            templatesGrid.appendChild(card);
        });
    }

    function activateTemplate(id) {
        activeTemplateId = id;
        saveTemplates();
        renderTemplates();
        showToast('已切换到该模板', 'success');
    }

    function openTemplateEditor(id = null) {
        editingTemplateId = id;

        if (id) {
            const template = templates.find(t => t.id === id);
            if (template) {
                templateModalTitle.textContent = '编辑模板';
                templateNameInput.value = template.name || '';
                templateSystemInput.value = template.systemPrompt || '';
                templateUserInput.value = template.userPrompt || '';
            }
        } else {
            templateModalTitle.textContent = '新建模板';
            templateNameInput.value = '';
            templateSystemInput.value = '';
            templateUserInput.value = '';
        }

        templateModalOverlay.classList.add('show');
    }

    function saveTemplate() {
        const name = templateNameInput.value.trim();
        if (!name) {
            showToast('请输入模板名称', 'warning');
            return;
        }

        if (editingTemplateId) {
            const template = templates.find(t => t.id === editingTemplateId);
            if (template) {
                template.name = name;
                template.systemPrompt = templateSystemInput.value.trim();
                template.userPrompt = templateUserInput.value.trim();
            }
        } else {
            const newTemplate = {
                id: generateId(),
                name: name,
                systemPrompt: templateSystemInput.value.trim(),
                userPrompt: templateUserInput.value.trim()
            };
            templates.push(newTemplate);
            if (!activeTemplateId) {
                activeTemplateId = newTemplate.id;
            }
        }

        saveTemplates();
        closeTemplateEditor();
        renderTemplates();
        showToast('模板已保存', 'success');
    }

    function closeTemplateEditor() {
        templateModalOverlay.classList.remove('show');
        editingTemplateId = null;
    }

    function deleteTemplate(id) {
        if (templates.length <= 1) {
            showToast('至少需要保留一个模板', 'warning');
            return;
        }

        showConfirm('删除模板', '确定要删除这个模板吗？此操作不可撤销。', () => {
            templates = templates.filter(t => t.id !== id);

            if (activeTemplateId === id) {
                activeTemplateId = templates.length > 0 ? templates[0].id : null;
            }

            saveTemplates();
            renderTemplates();
            showToast('模板已删除', 'success');
        });
    }

    // ===== 常规设置 =====
    function loadGeneralSettings() {
        chrome.storage.local.get(['debugMode', 'autoSummarize', 'languagePriority'], (result) => {
            debugModeToggle.checked = result.debugMode || false;
            autoSummarizeToggle.checked = result.autoSummarize !== false;
            if (result.languagePriority) {
                languagePriority.value = result.languagePriority;
            }
        });
    }

    function saveGeneralSettings() {
        chrome.storage.local.set({
            debugMode: debugModeToggle.checked,
            autoSummarize: autoSummarizeToggle.checked,
            languagePriority: languagePriority.value
        });
    }

    // ===== 备份与恢复 =====
    function exportConfig() {
        chrome.storage.local.get(null, (allData) => {
            const exportData = {
                version: '1.0',
                exportDate: new Date().toISOString(),
                aiProviders: allData.aiProviders || [],
                activeProviderId: allData.activeProviderId || null,
                promptTemplates: allData.promptTemplates || [],
                activeTemplateId: allData.activeTemplateId || null,
                debugMode: allData.debugMode || false,
                autoSummarize: allData.autoSummarize !== false,
                languagePriority: allData.languagePriority || 'zh'
            };

            const blob = new Blob(['\ufeff', JSON.stringify(exportData, null, 2)], { type: 'application/json;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `subtitle-config-backup-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            showToast('配置已导出', 'success');
        });
    }

    function importConfig(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                let content = e.target.result;
                if (content.startsWith('\ufeff')) {
                    content = content.substring(1);
                }
                const data = JSON.parse(content);

                if (!data.aiProviders || !Array.isArray(data.aiProviders)) {
                    throw new Error('无效的备份文件格式');
                }

                showConfirm('导入配置', '导入将覆盖现有配置，确定继续吗？', () => {
                    const toSave = {};

                    if (data.aiProviders) {
                        toSave.aiProviders = data.aiProviders;
                    }
                    if (data.activeProviderId) {
                        toSave.activeProviderId = data.activeProviderId;
                    }
                    if (data.promptTemplates) {
                        toSave.promptTemplates = data.promptTemplates;
                    }
                    if (data.activeTemplateId) {
                        toSave.activeTemplateId = data.activeTemplateId;
                    }
                    if (data.debugMode !== undefined) {
                        toSave.debugMode = data.debugMode;
                    }
                    if (data.autoSummarize !== undefined) {
                        toSave.autoSummarize = data.autoSummarize;
                    }
                    if (data.languagePriority) {
                        toSave.languagePriority = data.languagePriority;
                    }

                    chrome.storage.local.set(toSave, () => {
                        loadProviders();
                        loadTemplates();
                        loadGeneralSettings();
                        showToast('配置已导入', 'success');
                    });
                });
            } catch (error) {
                showToast('导入失败：无效的备份文件', 'error');
            }
        };
        reader.readAsText(file);
    }

    function resetAllConfig() {
        showConfirm('重置所有配置', '此操作将清除所有配置数据，恢复到初始状态。确定继续吗？', () => {
            chrome.storage.local.clear(() => {
                providers = [];
                activeProviderId = null;
                editingProviderId = null;
                templates = [];
                activeTemplateId = null;

                loadProviders();
                loadTemplates();
                loadGeneralSettings();

                showToast('配置已重置', 'success');
            });
        });
    }

    // ===== 事件监听 =====
    themeToggleBtn.addEventListener('click', toggleTheme);

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            switchPage(item.dataset.page);
        });
    });

    addProviderBtn.addEventListener('click', addNewProvider);
    saveProviderBtn.addEventListener('click', saveCurrentProvider);
    deleteProviderBtn.addEventListener('click', deleteCurrentProvider);
    testConnectionBtn.addEventListener('click', testConnection);

    toggleKeyVisibility.addEventListener('click', () => {
        const isPassword = apiKey.type === 'password';
        apiKey.type = isPassword ? 'text' : 'password';
        toggleKeyVisibility.classList.toggle('showing', !isPassword);
    });

    maxTokens.addEventListener('input', () => {
        maxTokensValue.textContent = maxTokens.value;
    });

    temperature.addEventListener('input', () => {
        temperatureValue.textContent = temperature.value;
    });

    promptCollapsible.addEventListener('click', () => {
        promptCollapsible.classList.toggle('open');
    });

    advancedCollapsible.addEventListener('click', () => {
        advancedCollapsible.classList.toggle('open');
    });

    addTemplateBtn.addEventListener('click', () => openTemplateEditor(null));
    templateModalClose.addEventListener('click', closeTemplateEditor);
    templateModalCancel.addEventListener('click', closeTemplateEditor);
    templateModalSave.addEventListener('click', saveTemplate);

    confirmCancel.addEventListener('click', hideConfirm);
    confirmConfirm.addEventListener('click', () => {
        if (confirmCallback) {
            confirmCallback();
        }
        hideConfirm();
    });
    confirmModalOverlay.addEventListener('click', (e) => {
        if (e.target === confirmModalOverlay) {
            hideConfirm();
        }
    });

    debugModeToggle.addEventListener('change', saveGeneralSettings);
    autoSummarizeToggle.addEventListener('change', saveGeneralSettings);
    languagePriority.addEventListener('change', saveGeneralSettings);

    exportBtn.addEventListener('click', exportConfig);
    importBtn.addEventListener('click', () => importFileInput.click());
    importFileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            importConfig(file);
            importFileInput.value = '';
        }
    });
    resetBtn.addEventListener('click', resetAllConfig);

    templateModalOverlay.addEventListener('click', (e) => {
        if (e.target === templateModalOverlay) {
            closeTemplateEditor();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            hideConfirm();
            closeTemplateEditor();
        }
    });

    // ===== 初始化 =====
    initTheme();
    loadProviders();
    loadTemplates();
    loadGeneralSettings();
    switchPage('providers');
});
