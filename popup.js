document.addEventListener('DOMContentLoaded', () => {
    const themeToggle = document.getElementById('theme-toggle');
    const settingsBtn = document.getElementById('settings-btn');
    const statusIndicator = document.getElementById('status-indicator');
    const statusText = document.getElementById('status-text');
    const emptyState = document.getElementById('empty-state');
    const loadingState = document.getElementById('loading-state');
    const contentArea = document.getElementById('content-area');

    const subtitleSelect = document.getElementById('subtitle-select');
    const selectTrigger = document.getElementById('select-trigger');
    const selectValue = document.getElementById('select-value');
    const selectDropdown = document.getElementById('select-dropdown');

    const subtitleContent = document.getElementById('subtitle-content');
    const subtitleSearch = document.getElementById('subtitle-search');
    const searchClear = document.getElementById('search-clear');
    const searchNoResults = document.getElementById('search-no-results');
    const selectAllBtn = document.getElementById('select-all-btn');
    const copySubtitleBtn = document.getElementById('copy-subtitle-btn');
    const subtitleMeta = document.getElementById('subtitle-meta');
    const subtitleCount = document.getElementById('subtitle-count');
    const subtitleCharCount = document.getElementById('subtitle-char-count');
    const highlightCount = document.getElementById('highlight-count');
    const matchCount = document.getElementById('match-count');

    const summaryStatus = document.getElementById('summary-status');
    const summaryResultWrapper = document.getElementById('summary-result-wrapper');
    const summaryResult = document.getElementById('summary-result');
    const summaryError = document.getElementById('summary-error');
    const errorText = document.getElementById('error-text');
    const step1 = document.getElementById('step-1');
    const step2 = document.getElementById('step-2');
    const step3 = document.getElementById('step-3');
    const summaryLength = document.getElementById('summary-length');
    const summaryStyle = document.getElementById('summary-style');

    const summarizeBtn = document.getElementById('summarize-btn');
    const downloadBtn = document.getElementById('download-btn');
    const downloadGroup = document.querySelector('.download-group');
    const formatDropdown = document.getElementById('format-dropdown');
    const copySummaryBtn = document.getElementById('copy-summary-btn');

    const toast = document.getElementById('toast');
    const modalOverlay = document.getElementById('modal-overlay');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    const modalClose = document.getElementById('modal-close');
    const modalCancel = document.getElementById('modal-cancel');
    const modalConfirm = document.getElementById('modal-confirm');

    let subtitles = [];
    let selectedIndex = 0;
    let isSummaryRunning = false;
    let cachedSummaryState = null;
    let currentTab = null;
    let currentSubtitleData = null;
    let currentSubtitleText = '';
    let searchTimeout = null;

    function initTheme() {
        const savedTheme = localStorage.getItem('subtitleTheme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
    }

    function toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('subtitleTheme', newTheme);
    }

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

    function showModal(title, body, onConfirm) {
        modalTitle.textContent = title;
        modalBody.innerHTML = body;
        modalOverlay.classList.add('show');

        const confirmHandler = () => {
            if (onConfirm) onConfirm();
            hideModal();
            modalConfirm.removeEventListener('click', confirmHandler);
        };

        modalConfirm.addEventListener('click', confirmHandler);
    }

    function hideModal() {
        modalOverlay.classList.remove('show');
    }

    function setStatus(status, text) {
        statusIndicator.className = 'status-indicator';
        if (status === 'success') {
            statusIndicator.classList.add('success');
        } else if (status === 'error') {
            statusIndicator.classList.add('error');
        }
        statusText.textContent = text;
    }

    function showEmptyState() {
        emptyState.style.display = 'flex';
        loadingState.style.display = 'none';
        contentArea.style.display = 'none';
        setStatus('error', '暂未检测到字幕');
    }

    function showContent() {
        emptyState.style.display = 'none';
        loadingState.style.display = 'none';
        contentArea.style.display = 'flex';
        setStatus('success', '检测成功');
    }

    function getSubtitleDisplay(sub) {
        let langDisplay = sub.lang || 'Unknown';
        if (sub.url.includes('api/timedtext')) {
            langDisplay += ' (YouTube)';
        } else if (sub.url.includes('bilibili') || sub.url.includes('hdslb.com')) {
            langDisplay += ' (Bilibili)';
        }
        return langDisplay;
    }

    function normalizeSubtitleUrl(url) {
        if (!url) return '';
        return url.startsWith('//') ? `https:${url}` : url;
    }

    function updateStep(stepEl, status, text) {
        const stepText = stepEl.querySelector('.step-text');
        if (text) stepText.textContent = text;

        stepEl.classList.remove('active', 'done', 'error');
        if (status === 'active') {
            stepEl.classList.add('active');
        } else if (status === 'done') {
            stepEl.classList.add('done');
        } else if (status === 'error') {
            stepEl.classList.add('error');
        }
    }

    function resetSteps() {
        updateStep(step1, 'pending', '发送请求中...');
        updateStep(step2, 'pending', '等待响应...');
        updateStep(step3, 'pending', '输出内容...');
    }

    function showSummaryContent(content) {
        summaryStatus.style.display = 'none';
        summaryError.style.display = 'none';
        summaryResultWrapper.style.display = 'block';
        summaryResult.innerHTML = markdownToHtml(content || '');
        summaryResult.scrollTop = 0;
        copySummaryBtn.style.display = 'flex';
    }

    function showSummaryError(message) {
        summaryStatus.style.display = 'none';
        summaryResultWrapper.style.display = 'none';
        summaryError.style.display = 'flex';
        errorText.textContent = message;
    }

    function renderCachedSummary(summaryState) {
        if (!summaryState) return;

        summaryError.style.display = 'none';
        summaryStatus.style.display = 'none';
        summaryResultWrapper.style.display = 'none';

        if (summaryState.content) {
            showSummaryContent(summaryState.content);
        }

        if (summaryState.status === 'done' && summaryState.content) {
            setStatus('success', '总结成功');
        } else if (summaryState.status === 'streaming') {
            if (!summaryState.content) {
                summaryStatus.style.display = 'flex';
                resetSteps();
                updateStep(step1, 'done', '请求已发送');
                updateStep(step2, 'done', '收到响应');
                updateStep(step3, 'active', '输出中...');
            }
        } else if (summaryState.status === 'error') {
            if (summaryState.content) {
                showSummaryContent(summaryState.content);
            }
            if (summaryState.error) {
                showSummaryError(summaryState.error);
            }
        }
    }

    function syncSummaryView() {
        const hasReusableSummary = cachedSummaryState
            && (cachedSummaryState.status === 'streaming' || Boolean(cachedSummaryState.content));

        if (hasReusableSummary) {
            renderCachedSummary(cachedSummaryState);
            return;
        }

        summaryStatus.style.display = 'none';
        summaryResultWrapper.style.display = 'none';
        summaryError.style.display = 'none';
        copySummaryBtn.style.display = 'none';
        if (!isSummaryRunning) {
            setStatus('success', '检测成功');
        }
    }

    async function resolveActiveProviderConfig(openSettingsOnMissing) {
        return new Promise((resolve) => {
            chrome.storage.local.get(['aiProviders', 'activeProviderId', 'aiConfig'], (res) => {
                let activeConfig = null;

                if (res.aiProviders && res.activeProviderId) {
                    activeConfig = res.aiProviders.find((provider) => provider.id === res.activeProviderId);
                }

                if (!activeConfig && res.aiConfig && res.aiConfig.key) {
                    activeConfig = res.aiConfig;
                }

                if ((!activeConfig || !activeConfig.key) && openSettingsOnMissing) {
                    if (chrome.runtime.openOptionsPage) {
                        chrome.runtime.openOptionsPage();
                    } else {
                        window.open(chrome.runtime.getURL('options/options.html'));
                    }
                }

                resolve(activeConfig);
            });
        });
    }

    function parseSubtitleData(data, url) {
        try {
            let parsedData = [];
            
            if (url.includes('bilibili') || url.includes('hdslb.com')) {
                const json = JSON.parse(data);
                if (json.body && Array.isArray(json.body)) {
                    parsedData = json.body.map(item => ({
                        from: item.from || 0,
                        to: item.from + (item.duration || 0),
                        content: item.content
                    }));
                }
            }
            else if ((url.includes('youtube') || url.includes('timedtext')) && !data.trim().startsWith('{')) {
                const parser = new DOMParser();
                const xmlDoc = parser.parseFromString(data, 'text/xml');
                const textNodes = xmlDoc.querySelectorAll('text');
                textNodes.forEach(node => {
                    const start = parseFloat(node.getAttribute('start') || '0');
                    const dur = parseFloat(node.getAttribute('dur') || '0');
                    const text = node.textContent.trim();
                    if (text) {
                        parsedData.push({
                            from: start,
                            to: start + dur,
                            content: text
                        });
                    }
                });
            }
            
            return parsedData;
        } catch (e) {
            console.error('[Popup] Failed to parse subtitle data:', e);
            return [];
        }
    }

    function formatTime(seconds) {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = Math.floor(seconds % 60);
        const ms = Math.floor((seconds % 1) * 1000);
        
        if (h > 0) {
            return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')},${ms.toString().padStart(3, '0')}`;
        }
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')},${ms.toString().padStart(3, '0')}`;
    }

    function formatTimeVTT(seconds) {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = Math.floor(seconds % 60);
        const ms = Math.floor((seconds % 1) * 1000);
        
        if (h > 0) {
            return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
        }
        return `00:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
    }

    function convertToSRT(parsedData) {
        if (!parsedData || parsedData.length === 0) return '';
        
        let srt = '';
        parsedData.forEach((item, index) => {
            srt += `${index + 1}\n`;
            srt += `${formatTime(item.from)} --> ${formatTime(item.to)}\n`;
            srt += `${item.content}\n\n`;
        });
        return srt.trim();
    }

    function convertToVTT(parsedData) {
        if (!parsedData || parsedData.length === 0) return '';
        
        let vtt = 'WEBVTT\n\n';
        parsedData.forEach((item, index) => {
            vtt += `${index + 1}\n`;
            vtt += `${formatTimeVTT(item.from)} --> ${formatTimeVTT(item.to)}\n`;
            vtt += `${item.content}\n\n`;
        });
        return vtt.trim();
    }

    function convertToMD(parsedData, title) {
        if (!parsedData || parsedData.length === 0) return '';
        
        let md = `# ${title || '字幕内容'}\n\n`;
        md += `> 共 ${parsedData.length} 条字幕\n\n`;
        md += `---\n\n`;
        
        parsedData.forEach((item, index) => {
            const timeStr = `${formatTimeVTT(item.from)} --> ${formatTimeVTT(item.to)}`;
            md += `**[${timeStr}]**\n\n`;
            md += `${item.content}\n\n`;
        });
        
        return md.trim();
    }

    function generateWordContent(parsedData, title) {
        const content = convertToMD(parsedData, title);
        
        const htmlContent = `
<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>${title || '字幕内容'}</title>
<style>
    body { font-family: "Microsoft YaHei", Arial, sans-serif; font-size: 14px; line-height: 1.8; padding: 20px; }
    h1 { font-size: 20px; color: #333; border-bottom: 2px solid #6366f1; padding-bottom: 10px; }
    .subtitle-item { margin-bottom: 16px; padding: 12px; background: #f8f9fa; border-radius: 4px; }
    .timecode { color: #6366f1; font-weight: bold; font-size: 12px; font-family: Consolas, monospace; }
    .content { margin-top: 8px; color: #333; }
    blockquote { border-left: 3px solid #6366f1; padding-left: 15px; color: #666; font-style: italic; margin: 16px 0; }
</style>
</head>
<body>
    <h1>${title || '字幕内容'}</h1>
    <blockquote>共 ${parsedData.length} 条字幕</blockquote>
    ${parsedData.map(item => `
    <div class="subtitle-item">
        <div class="timecode">[${formatTimeVTT(item.from)} --> ${formatTimeVTT(item.to)}]</div>
        <div class="content">${item.content}</div>
    </div>
    `).join('')}
</body>
</html>
        `;
        
        return htmlContent;
    }

    function downloadFile(content, filename, mimeType, isWord = false) {
        let blob;
        if (isWord) {
            blob = new Blob(['\ufeff', content], { type: 'application/msword;charset=utf-8' });
        } else {
            blob = new Blob(['\ufeff', content], { type: `${mimeType};charset=utf-8` });
        }
        
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    function downloadSubtitle(format) {
        if (!currentSubtitleData || !subtitles[selectedIndex]) {
            showToast('无法获取字幕内容', 'error');
            return;
        }

        const sub = subtitles[selectedIndex];
        const parsedData = parseSubtitleData(currentSubtitleData, sub.url);
        const safeTitle = (sub.title || 'subtitle').replace(/[<>:"/\\|?*]+/g, '_').trim();
        const langSuffix = sub.lang ? `_${sub.lang}` : `_${selectedIndex + 1}`;

        let content = '';
        let filename = '';
        let mimeType = 'text/plain';

        switch (format) {
            case 'srt':
                content = convertToSRT(parsedData);
                if (!content) content = currentSubtitleText;
                filename = `${safeTitle}${langSuffix}.srt`;
                break;
            case 'vtt':
                content = convertToVTT(parsedData);
                if (!content) content = currentSubtitleText;
                filename = `${safeTitle}${langSuffix}.vtt`;
                mimeType = 'text/vtt';
                break;
            case 'txt':
                content = currentSubtitleText;
                filename = `${safeTitle}${langSuffix}.txt`;
                break;
            case 'md':
                content = convertToMD(parsedData, sub.title);
                if (!content) content = currentSubtitleText;
                filename = `${safeTitle}${langSuffix}.md`;
                break;
            case 'word':
                content = generateWordContent(parsedData, sub.title);
                filename = `${safeTitle}${langSuffix}.doc`;
                downloadFile(content, filename, 'application/msword', true);
                showToast('Word 文档已导出', 'success');
                return;
            default:
                content = currentSubtitleText;
                filename = `${safeTitle}${langSuffix}.txt`;
        }

        if (!content) {
            showToast('字幕内容为空', 'error');
            return;
        }

        downloadFile(content, filename, mimeType);
        showToast(`已下载 ${format.toUpperCase()} 格式`, 'success');
    }

    function highlightText(text, keyword) {
        if (!keyword || keyword.trim() === '') {
            return { html: escapeHtml(text), count: 0 };
        }

        const escapedKeyword = escapeHtml(keyword.trim());
        const regex = new RegExp(escapedKeyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
        const matches = text.match(regex);
        const count = matches ? matches.length : 0;

        const escapedText = escapeHtml(text);
        const highlightedHtml = escapedText.replace(regex, '<span class="highlight">$&</span>');

        return { html: highlightedHtml, count };
    }

    function performSearch(keyword) {
        if (!currentSubtitleText) {
            searchNoResults.style.display = 'none';
            highlightCount.style.display = 'none';
            return;
        }

        const trimmedKeyword = keyword.trim();

        if (!trimmedKeyword) {
            subtitleContent.innerHTML = escapeHtml(currentSubtitleText);
            searchNoResults.style.display = 'none';
            highlightCount.style.display = 'none';
            searchClear.style.display = 'none';
            return;
        }

        const { html, count } = highlightText(currentSubtitleText, trimmedKeyword);
        subtitleContent.innerHTML = html;

        if (count === 0) {
            searchNoResults.style.display = 'flex';
            subtitleContent.style.display = 'none';
            highlightCount.style.display = 'none';
        } else {
            searchNoResults.style.display = 'none';
            subtitleContent.style.display = 'block';
            highlightCount.style.display = 'inline-flex';
            matchCount.textContent = count;
        }

        searchClear.style.display = 'flex';
    }

    async function startSummary(options = {}) {
        const { openSettingsOnMissing = false } = options;
        if (isSummaryRunning || subtitles.length === 0) {
            return;
        }

        const activeConfig = await resolveActiveProviderConfig(openSettingsOnMissing);
        if (!activeConfig || !activeConfig.key) {
            showToast('请先配置 AI 服务', 'warning');
            return;
        }

        const selectedSub = subtitles[selectedIndex];
        if (!selectedSub) {
            return;
        }

        isSummaryRunning = true;
        summarizeBtn.disabled = true;
        summarizeBtn.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="spinner">
                <circle cx="12" cy="12" r="10"></circle>
            </svg>
            总结中...
        `;

        summaryError.style.display = 'none';
        summaryResultWrapper.style.display = 'none';
        summaryStatus.style.display = 'flex';
        resetSteps();
        updateStep(step1, 'active', '发送请求中...');

        const sub = await ensureSubtitleData(selectedSub, currentTab.id);
        if (!sub.data) {
            updateStep(step1, 'error', '字幕获取失败');
            updateStep(step2, 'error', '请求失败');
            showSummaryError('无法获取字幕内容，请刷新页面后重试');
            isSummaryRunning = false;
            summarizeBtn.disabled = false;
            summarizeBtn.innerHTML = `
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 19l7-7 3 3-7 7-3-3z"></path>
                    <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path>
                    <path d="M2 2l7.586 7.586"></path>
                    <circle cx="11" cy="11" r="2"></circle>
                </svg>
                AI 总结
            `;
            return;
        }

        const plainText = extractSubtitleText(sub.data, sub.url);
        if (!plainText.trim()) {
            updateStep(step1, 'error', '字幕内容为空');
            updateStep(step2, 'error', '请求失败');
            showSummaryError('字幕解析后为空，无法总结');
            isSummaryRunning = false;
            summarizeBtn.disabled = false;
            summarizeBtn.innerHTML = `
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 19l7-7 3 3-7 7-3-3z"></path>
                    <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path>
                    <path d="M2 2l7.586 7.586"></path>
                    <circle cx="11" cy="11" r="2"></circle>
                </svg>
                AI 总结
            `;
            return;
        }

        const length = summaryLength.value;
        const style = summaryStyle.value;

        let maxTokensMultiplier = 1;
        let lengthInstruction = '';
        if (length === 'short') {
            maxTokensMultiplier = 0.5;
            lengthInstruction = '请用非常简洁的语言总结，控制在200字以内。';
        } else if (length === 'long') {
            maxTokensMultiplier = 1.5;
            lengthInstruction = '请进行详细的总结，包含所有重要细节。';
        } else {
            lengthInstruction = '请进行中等详细程度的总结。';
        }

        let styleInstruction = '';
        if (style === 'bullet') {
            styleInstruction = '请使用要点列表格式输出，使用 "- " 或数字序号开头。';
        } else if (style === 'narrative') {
            styleInstruction = '请用连贯的段落式叙事风格输出，不要使用列表格式。';
        } else {
            styleInstruction = '请使用结构化格式输出，可以使用标题和列表进行组织。';
        }

        const port = chrome.runtime.connect({ name: 'summarize-stream' });
        let streamedContent = '';
        let hasScrolledToBottom = false;
        let finished = false;

        port.onMessage.addListener((msg) => {
            if (msg.type === 'chunk') {
                if (streamedContent === '') {
                    updateStep(step1, 'done', '请求已发送');
                    updateStep(step2, 'done', '收到响应');
                    updateStep(step3, 'active', '输出中...');
                    summaryStatus.style.display = 'none';
                    summaryResultWrapper.style.display = 'block';
                    summaryResult.innerHTML = '';
                    summaryResult.scrollTop = 0;
                }

                streamedContent += msg.content;
                summaryResult.innerHTML = markdownToHtml(streamedContent);

                if (!hasScrolledToBottom && summaryResult.scrollHeight >= 200) {
                    hasScrolledToBottom = true;
                    setTimeout(() => {
                        summaryResult.scrollTop = summaryResult.scrollHeight;
                    }, 50);
                }
            } else if (msg.type === 'done') {
                finished = true;
                isSummaryRunning = false;
                updateStep(step3, 'done', '输出完成');
                summaryStatus.style.display = 'none';
                summaryResultWrapper.style.display = 'block';
                copySummaryBtn.style.display = 'flex';
                setStatus('success', '总结成功');
                showToast('总结完成', 'success');
                cachedSummaryState = {
                    status: 'done',
                    content: streamedContent,
                    error: '',
                    subtitleUrl: sub.url,
                    providerId: activeConfig.id || '',
                    title: sub.title || '',
                    lang: sub.lang || ''
                };
                summarizeBtn.disabled = false;
                summarizeBtn.innerHTML = `
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M12 19l7-7 3 3-7 7-3-3z"></path>
                        <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path>
                        <path d="M2 2l7.586 7.586"></path>
                        <circle cx="11" cy="11" r="2"></circle>
                    </svg>
                    AI 总结
                `;
                port.disconnect();
            } else if (msg.type === 'error') {
                finished = true;
                isSummaryRunning = false;
                updateStep(step1, 'done', '请求已发送');
                updateStep(step2, 'error', '请求失败');
                if (streamedContent) {
                    showSummaryContent(streamedContent);
                }
                showSummaryError(msg.error);
                showToast(msg.error, 'error');
                cachedSummaryState = {
                    status: 'error',
                    content: streamedContent,
                    error: msg.error,
                    subtitleUrl: sub.url,
                    providerId: activeConfig.id || '',
                    title: sub.title || '',
                    lang: sub.lang || ''
                };
                summarizeBtn.disabled = false;
                summarizeBtn.innerHTML = `
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M12 19l7-7 3 3-7 7-3-3z"></path>
                        <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path>
                        <path d="M2 2l7.586 7.586"></path>
                        <circle cx="11" cy="11" r="2"></circle>
                    </svg>
                    AI 总结
                `;
                port.disconnect();
            }
        });

        port.onDisconnect.addListener(() => {
            if (!finished) {
                isSummaryRunning = false;
            }
        });

        const modifiedConfig = {
            ...activeConfig,
            maxTokens: Math.round((activeConfig.maxTokens || 4000) * maxTokensMultiplier)
        };

        let customPrompt = '';
        if (activeConfig.prompt && activeConfig.prompt.trim()) {
            customPrompt = activeConfig.prompt
                .replace(/{title}/g, sub.title || '未知')
                .replace(/{lang}/g, sub.lang || '未知');
        } else {
            customPrompt = `以下是视频《${sub.title || '未知'}》的字幕提取文本。

${lengthInstruction}
${styleInstruction}

字幕内容：
${plainText}`;
        }

        port.postMessage({
            action: 'start',
            tabId: currentTab.id,
            subtitleUrl: sub.url,
            subtitle: plainText,
            lang: sub.lang,
            title: sub.title,
            config: modifiedConfig,
            customPrompt: customPrompt
        });
    }

    function setSelectedIndex(nextIndex) {
        selectedIndex = nextIndex;
        Array.from(selectDropdown.children).forEach((child, index) => {
            child.classList.toggle('selected', index === selectedIndex);
        });
        if (selectDropdown.children[selectedIndex]) {
            selectValue.textContent = selectDropdown.children[selectedIndex].textContent;
            selectValue.classList.remove('placeholder');
        }
        subtitleSearch.value = '';
        searchClear.style.display = 'none';
        loadSubtitleContent(selectedIndex);
        syncSummaryView();
    }

    async function loadSubtitleContent(index) {
        const selectedSub = subtitles[index];
        if (!selectedSub) return;

        const subWithData = await ensureSubtitleData(selectedSub, currentTab.id);
        if (!subWithData.data) {
            subtitleContent.textContent = '无法加载字幕内容';
            return;
        }

        currentSubtitleData = subWithData.data;
        currentSubtitleText = extractSubtitleText(subWithData.data, selectedSub.url);

        const parsedData = parseSubtitleData(subWithData.data, selectedSub.url);
        const lineCount = parsedData.length > 0 ? parsedData.length : (currentSubtitleText.split('\n').length || 0);
        const charCount = currentSubtitleText.length;

        subtitleCount.textContent = lineCount;
        subtitleCharCount.textContent = charCount;
        subtitleMeta.style.display = 'flex';

        subtitleContent.innerHTML = escapeHtml(currentSubtitleText);
        searchNoResults.style.display = 'none';
        highlightCount.style.display = 'none';
    }

    function sendRuntimeMessage(message) {
        return new Promise((resolve, reject) => {
            try {
                chrome.runtime.sendMessage(message, (response) => {
                    if (chrome.runtime.lastError) {
                        reject(new Error(chrome.runtime.lastError.message));
                        return;
                    }
                    resolve(response);
                });
            } catch (error) {
                reject(error);
            }
        });
    }

    async function getSummaryState(tabId) {
        try {
            const response = await sendRuntimeMessage({ action: 'get-summary-state', tabId });
            return response && response.summary ? response.summary : null;
        } catch (error) {
            console.warn('[Popup] 获取总结缓存失败:', error.message);
            return null;
        }
    }

    function loadSubtitlesForTab(tabId, storageKey, callback) {
        sendRuntimeMessage({ action: 'get-subtitles', tabId })
            .then((response) => {
                if (response && Array.isArray(response.subtitles)) {
                    callback(response.subtitles);
                    return;
                }

                chrome.storage.local.get([storageKey], (result) => {
                    callback(result[storageKey] || []);
                });
            })
            .catch(() => {
                chrome.storage.local.get([storageKey], (result) => {
                    callback(result[storageKey] || []);
                });
            });
    }

    async function ensureSubtitleData(sub, tabId) {
        if (!sub || !sub.url) return sub;
        if (typeof sub.data === 'string' && sub.data.length > 0) return sub;

        try {
            const response = await sendRuntimeMessage({
                action: 'get-subtitle-data',
                tabId,
                url: sub.url
            });
            if (response && typeof response.data === 'string' && response.data.length > 0) {
                return { ...sub, data: response.data };
            }
        } catch (error) {
            console.warn('[Popup] 从 background 获取字幕数据失败:', error.message);
        }

        try {
            const subtitleUrl = sub.url.startsWith('//') ? `https:${sub.url}` : sub.url;
            const response = await fetch(subtitleUrl);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const data = await response.text();
            if (data) {
                return { ...sub, url: subtitleUrl, data };
            }
        } catch (error) {
            console.error('[Popup] 直连拉取字幕失败:', error);
        }

        return { ...sub, data: '' };
    }

    themeToggle.addEventListener('click', toggleTheme);

    settingsBtn.addEventListener('click', () => {
        if (chrome.runtime.openOptionsPage) {
            chrome.runtime.openOptionsPage();
        } else {
            window.open(chrome.runtime.getURL('options/options.html'));
        }
    });

    selectTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        subtitleSelect.classList.toggle('open');
    });

    document.addEventListener('click', (event) => {
        if (!subtitleSelect.contains(event.target)) {
            subtitleSelect.classList.remove('open');
        }
        if (!downloadGroup.contains(event.target)) {
            downloadGroup.classList.remove('open');
        }
    });

    subtitleSearch.addEventListener('input', (e) => {
        if (searchTimeout) {
            clearTimeout(searchTimeout);
        }
        searchTimeout = setTimeout(() => {
            performSearch(e.target.value);
        }, 200);
    });

    searchClear.addEventListener('click', () => {
        subtitleSearch.value = '';
        performSearch('');
    });

    selectAllBtn.addEventListener('click', () => {
        if (!currentSubtitleText) return;
        
        const range = document.createRange();
        range.selectNodeContents(subtitleContent);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        
        showToast('已全选字幕内容', 'success');
    });

    copySubtitleBtn.addEventListener('click', async () => {
        if (!currentSubtitleText) {
            showToast('没有可复制的字幕内容', 'warning');
            return;
        }

        try {
            await navigator.clipboard.writeText(currentSubtitleText);
            showToast('字幕已复制到剪贴板', 'success');
        } catch (e) {
            const textarea = document.createElement('textarea');
            textarea.value = currentSubtitleText;
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
            showToast('字幕已复制到剪贴板', 'success');
        }
    });

    copySummaryBtn.addEventListener('click', async () => {
        const summaryText = summaryResult.innerText || summaryResult.textContent;
        if (!summaryText || summaryText.trim() === '') {
            showToast('没有可复制的总结内容', 'warning');
            return;
        }

        try {
            await navigator.clipboard.writeText(summaryText);
            showToast('总结已复制到剪贴板', 'success');
        } catch (e) {
            const textarea = document.createElement('textarea');
            textarea.value = summaryText;
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
            showToast('总结已复制到剪贴板', 'success');
        }
    });

    downloadBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        downloadGroup.classList.toggle('open');
    });

    formatDropdown.querySelectorAll('.format-option').forEach(option => {
        option.addEventListener('click', () => {
            const format = option.dataset.format;
            downloadSubtitle(format);
            downloadGroup.classList.remove('open');
        });
    });

    summarizeBtn.addEventListener('click', async () => {
        await startSummary({ openSettingsOnMissing: true });
    });

    modalClose.addEventListener('click', hideModal);
    modalCancel.addEventListener('click', hideModal);
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) {
            hideModal();
        }
    });

    initTheme();

    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
        currentTab = tabs[0];
        if (!currentTab || !Number.isInteger(currentTab.id)) {
            showEmptyState();
            return;
        }

        const key = `subtitles_${currentTab.id}`;
        cachedSummaryState = await getSummaryState(currentTab.id);

        loadSubtitlesForTab(currentTab.id, key, async (loadedSubtitles) => {
            subtitles = loadedSubtitles;

            if (subtitles.length === 0) {
                showEmptyState();
                return;
            }

            console.log('[Popup] 加载字幕:', JSON.stringify(subtitles));
            showContent();

            subtitles.sort((a, b) => {
                const getScore = (item) => {
                    const lang = (item.lang || '').toLowerCase();
                    if (lang.includes('中文') || lang.includes('zh') || lang.includes('chinese')) return 3;
                    if (lang.includes('english') || lang.includes('en')) return 2;
                    return 1;
                };
                return getScore(b) - getScore(a);
            });

            if (cachedSummaryState && cachedSummaryState.subtitleUrl) {
                const normalizedCachedUrl = normalizeSubtitleUrl(cachedSummaryState.subtitleUrl);
                const cachedIndex = subtitles.findIndex((sub) => normalizeSubtitleUrl(sub.url) === normalizedCachedUrl);
                if (cachedIndex !== -1) {
                    selectedIndex = cachedIndex;
                }
            }

            selectDropdown.innerHTML = '';
            subtitles.forEach((sub, index) => {
                const option = document.createElement('div');
                option.className = 'select-option';
                if (index === selectedIndex) {
                    option.classList.add('selected');
                }

                option.textContent = getSubtitleDisplay(sub);
                option.dataset.value = index;

                option.addEventListener('click', (e) => {
                    e.stopPropagation();
                    setSelectedIndex(index);
                    subtitleSelect.classList.remove('open');
                });

                selectDropdown.appendChild(option);
            });

            setSelectedIndex(selectedIndex);

            syncSummaryView();

            const hasReusableSummary = cachedSummaryState
                && (cachedSummaryState.status === 'streaming' || Boolean(cachedSummaryState.content));
            const shouldAutoStart = !hasReusableSummary;

            if (shouldAutoStart) {
                await startSummary({ openSettingsOnMissing: false });
            }
        });
    });
});
