// ==================== 配置与常量 ====================
const API_BASE_URL = 'https://api.kie.ai/api/v1/jobs';
const API_KEY_STORAGE_KEY = 'nano_banana_api_key';
const POLL_INTERVAL = 3000; // 轮询间隔 3 秒
const MAX_POLL_ATTEMPTS = 100; // 最大轮询次数（约 5 分钟）

// ==================== 工具函数 ====================

// 本地存储管理
const Storage = {
    saveApiKey(key) {
        localStorage.setItem(API_KEY_STORAGE_KEY, key);
    },
    getApiKey() {
        return localStorage.getItem(API_KEY_STORAGE_KEY);
    },
    clearApiKey() {
        localStorage.removeItem(API_KEY_STORAGE_KEY);
    }
};

// 状态消息显示
function showMessage(message, type = 'info') {
    const statusEl = document.getElementById('statusMessage');
    statusEl.textContent = message;
    statusEl.className = `status-message ${type}`;
    statusEl.style.display = 'block';
}

function clearMessage() {
    const statusEl = document.getElementById('statusMessage');
    statusEl.style.display = 'none';
}

// 按钮状态控制
function setButtonLoading(isLoading) {
    const btn = document.getElementById('generateBtn');
    const btnText = btn.querySelector('.btn-text');
    const btnLoading = btn.querySelector('.btn-loading');

    if (isLoading) {
        btn.disabled = true;
        btnText.style.display = 'none';
        btnLoading.style.display = 'flex';
    } else {
        btn.disabled = false;
        btnText.style.display = 'inline';
        btnLoading.style.display = 'none';
    }
}

// ==================== AI 提示词生成 ====================

// 生成识字小报的完整提示词
function generatePrompt(theme, title) {
    // 根据主题生成相关的词汇（核心功能）
    const vocabulary = generateVocabulary(theme);

    // 构建完整的提示词
    const prompt = `请生成一张儿童识字小报《${theme}》，竖版 A4，学习小报版式，适合 5–9 岁孩子 认字与看图识物。

# 一、小报标题区（顶部）

**顶部居中大标题**：《${title}》
* **风格**：十字小报 / 儿童学习报感
* **文本要求**：大字、醒目、卡通手写体、彩色描边
* **装饰**：周围添加与 ${theme} 相关的贴纸风装饰，颜色鲜艳

# 二、小报主体（中间主画面）

画面中心是一幅 **卡通插画风的「${theme}」场景**：
* **整体气氛**：明亮、温暖、积极
* **构图**：物体边界清晰，方便对应文字，不要过于拥挤。

**场景分区与核心内容**
1. **核心区域 A（主要对象）**：表现 ${theme} 的核心活动。
2. **核心区域 B（配套设施）**：展示相关的工具或物品。
3. **核心区域 C（环境背景）**：体现环境特征（如墙面、指示牌等）。

**主题人物**
* **角色**：1 位可爱卡通人物（职业/身份：与 ${theme} 匹配）。
* **动作**：正在进行与场景相关的自然互动。

# 三、必画物体与识字清单

**请务必在画面中清晰绘制以下物体，并为其预留贴标签的位置：**

**1. 核心角色与设施：**
${vocabulary.core.join('\n')}

**2. 常见物品/工具：**
${vocabulary.items.join('\n')}

**3. 环境与装饰：**
${vocabulary.environment.join('\n')}

*(注意：画面中的物体数量不限于此，但以上列表必须作为重点描绘对象)*

# 四、识字标注规则

对上述清单中的物体，贴上中文识字标签：
* **格式**：两行制（第一行拼音带声调，第二行简体汉字）。
* **样式**：彩色小贴纸风格，白底黑字或深色字，清晰可读。
* **排版**：标签靠近对应的物体，不遮挡主体。

# 五、画风参数
* **风格**：儿童绘本风 + 识字小报风
* **色彩**：高饱和、明快、温暖 (High Saturation, Warm Tone)
* **质量**：8k resolution, high detail, vector illustration style, clean lines.`;

    return prompt;
}

// 根据主题生成相关词汇（拼音 + 汉字）
function generateVocabulary(theme) {
    // 主题词汇映射表
    const themeVocabulary = {
        '超市': {
            core: ['shōu yín yuán 收银员', 'huò jià 货架', 'tuī chē 推车', 'shōu yín tái 收银台', 'gù kè 顾客'],
            items: ['píng guǒ 苹果', 'niú nǎi 牛奶', 'miàn bāo 面包', 'shuǐ guǒ 水果', 'shū cài 蔬菜', 'xiāng jiāo 香蕉', 'yú 鱼', 'jī 鸡'],
            environment: ['chū kǒu 出口', 'rù kǒu 入口', 'dēng 灯', 'qiáng 墙', 'zǒu láng 走廊', 'bāo zhuāng 包装']
        },
        '医院': {
            core: ['yī shēng 医生', 'hù shì 护士', 'zhěn suǒ 诊所', 'bìng chuáng 病床', 'bào gào báo 报告表'],
            items: ['yào 药', 'zhēn 针', 'shēng tí 听诊器', 'yī yī 衣医', 'wén dù jì 温度计', 'yào xiāng 药箱', 'shǒu shù dāo 手术刀', 'chuáng dān 床单'],
            environment: ['kǒu zhào 口罩', 'fáng yì shǒu 防疫手', 'huà 墙画', 'bāo zhuāng 包装', 'jiě shì 牌解释']
        },
        '公园': {
            core: ['gōng yuán 公园', 'huā 花朵', 'shù 树木', 'hé píng 河平', 'yǐ zi 椅子'],
            items: ['qí 棋', 'qiú 球', 'chuán 船', 'shuǐ tǒng 水桶', 'shuā 沙刷', 'xiǎo niǎo 小鸟', 'hú dié 蝴蝶', 'yú yú 鱼鱼'],
            environment: ['lù 路', 'dēng 灯', 'qiáng 墙', 'zhù zi 柱子', 'cǎo 草', 'tiān 天空']
        },
        '动物园': {
            core: ['shī zi 狮子', 'lǎo hǔ 老虎', 'dà xiàng 大象', 'cháng jǐng lù 长颈鹿', 'hóu zi 猴子'],
            items: ['shuí tǒng 水桶', 'guǒ zi 果子', 'lā jī 拉圾', 'zhào xiàng jī 照相机', 'qì qiú 气球', 'cài 菜'],
            environment: ['wéi lán 围栏', 'lù 路', 'shù 树', 'huā 花', 'hé píng 河平', 'tiān 天空']
        },
        '学校': {
            core: ['lǎo shī 老师', 'xué shēng 学生', 'jiào shì 教室', 'hēi bǎn 黑板', 'kè zhuō 课桌'],
            items: ['shū 书', 'bǐ 笔', 'běn 本', 'bāo 包', 'shuǐ tǒng 水桶', 'jiǎn dāo 剪刀', 'zhǐ 纸', 'chǐ 尺'],
            environment: ['chuāng hu 窗户', 'mén 门', 'qiáng 墙', 'dēng 灯', 'zǒu láng 走廊', 'tí shì 牌提示']
        },
        '餐厅': {
            core: ['fú wù yuán 服务员', 'kè rén 客人', 'cān zhuō 餐桌', 'chú shī 厨师', 'chú fáng 厨房'],
            items: ['wǎn 碗', 'kuài zi 筷子', 'pán 盘', 'bēi 杯', 'cài 菜', 'fàn 饭', 'tāng 汤', 'chā 叉'],
            environment: ['qiáng 墙', 'dēng 灯', 'chuāng hu 窗户', 'mén 门', 'zhuāng shì 装饰', 'dì 板地']
        },
        '图书馆': {
            core: ['tú shū guǎn 图书馆', 'jià yuán 馆员', 'shū jià 书架', 'kè rén 客人', 'yǐ zi 椅子'],
            items: ['shū 书', 'bǐ 笔', 'běn 本', 'bāo 包', 'diàn nǎo 电脑', 'yǎn jìng 眼镜', 'qiān 笔签', 'jì hào 号记'],
            environment: ['chuāng hu 窗户', 'mén 门', 'qiáng 墙', 'dēng 灯', 'tǐ shì 牌提示', 'zǒu láng 走廊']
        },
        '火车站': {
            core: ['huǒ chē 火车', 'liè chē 列车', 'sī jī 司机', 'chéng kè 乘客', 'zhàn 台'],
            items: ['piào 票', 'xíng li 行李', 'bāo 包', 'zhào xiàng jī 照相机', 'shuǐ tǒng 水桶', 'guāng jiǎng 光讲'],
            environment: ['qiáng 墙', 'dēng 灯', 'lù 路', 'zhǐ shì 牌指示', 'zǒu láng 走廊', 'tiān 天空']
        }
    };

    // 尝试匹配主题，如果找不到则生成通用词汇
    let vocab = themeVocabulary[theme];

    if (!vocab) {
        // 尝试模糊匹配
        for (const key in themeVocabulary) {
            if (theme.includes(key) || key.includes(theme)) {
                vocab = themeVocabulary[key];
                break;
            }
        }
    }

    // 如果仍然找不到，生成通用词汇
    if (!vocab) {
        return {
            core: generateGenericVocabulary(theme, '角色', 5),
            items: generateGenericVocabulary(theme, '物品', 8),
            environment: generateGenericVocabulary(theme, '环境', 5)
        };
    }

    return vocab;
}

// 生成通用词汇（当主题不在预定义列表中时）
function generateGenericVocabulary(theme, type, count) {
    const commonItems = {
        角色: ['rén 人', 'péng yǒu 朋友', 'bà ba 爸爸', 'mā ma 妈妈', 'xiǎo péng yǒu 小朋友', 'gōng rén 工人'],
        物品: ['bēi zi 杯子', 'zhuō zi 桌子', 'yǐ zi 椅子', 'hé zi 盒子', 'bāo 包', 'qiú 球', 'huā 花', 'shù 树'],
        环境: ['qiáng 墙', 'dì 地', 'tiān 天', 'dēng 灯', 'chuāng hu 窗户', 'lù 路', 'shuǐ 水', 'huā 花']
    };

    const result = [];
    const sourceList = commonItems[type] || commonItems['物品'];

    for (let i = 0; i < count; i++) {
        const idx = (i + theme.length) % sourceList.length;
        result.push(sourceList[idx]);
    }

    return result;
}

// ==================== API 调用 ====================

// 创建生成任务
async function createTask(apiKey, prompt, options = {}) {
    const response = await fetch(`${API_BASE_URL}/createTask`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: 'nano-banana-pro',
            input: {
                prompt: prompt,
                image_input: [],
                aspect_ratio: options.aspectRatio || '1:1',
                resolution: options.resolution || '1K',
                output_format: options.outputFormat || 'png'
            }
        })
    });

    return await response.json();
}

// 查询任务状态
async function queryTaskStatus(apiKey, taskId) {
    const response = await fetch(`${API_BASE_URL}/recordInfo?taskId=${taskId}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${apiKey}`
        }
    });

    return await response.json();
}

// 轮询任务状态直到完成
async function pollTaskUntilComplete(apiKey, taskId) {
    let attempts = 0;

    while (attempts < MAX_POLL_ATTEMPTS) {
        const result = await queryTaskStatus(apiKey, taskId);

        if (result.code !== 200) {
            throw new Error(`查询任务状态失败: ${result.msg}`);
        }

        const state = result.data.state;

        if (state === 'success') {
            // 解析 resultJson 获取图片 URL
            const resultJson = JSON.parse(result.data.resultJson);
            if (resultJson.resultUrls && resultJson.resultUrls.length > 0) {
                return resultJson.resultUrls[0];
            }
            throw new Error('任务成功但未返回图片 URL');
        }

        if (state === 'fail') {
            throw new Error(`任务失败: ${result.data.failMsg || '未知错误'}`);
        }

        // waiting 状态，继续轮询
        attempts++;
        await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL));
    }

    throw new Error('任务超时，请稍后重试');
}

// ==================== 主流程 ====================

async function generatePoster() {
    // 清除之前的消息
    clearMessage();

    // 获取用户输入
    const apiKey = document.getElementById('apiKey').value.trim();
    const theme = document.getElementById('theme').value.trim();
    const title = document.getElementById('title').value.trim();
    const aspectRatio = document.getElementById('aspectRatio').value;
    const resolution = document.getElementById('resolution').value;

    // 验证输入
    if (!apiKey) {
        showMessage('请输入 API 密钥', 'error');
        return;
    }
    if (!theme) {
        showMessage('请输入主题/场景', 'error');
        return;
    }
    if (!title) {
        showMessage('请输入小报标题', 'error');
        return;
    }

    // 保存 API Key 到本地
    Storage.saveApiKey(apiKey);

    // 显示加载状态
    setButtonLoading(true);

    // 隐藏之前的结果
    document.getElementById('promptPreview').style.display = 'none';
    document.getElementById('resultSection').style.display = 'none';
    document.getElementById('emptyState').style.display = 'flex';

    try {
        // 第一步：生成提示词
        showMessage('正在生成提示词...', 'info');
        const prompt = generatePrompt(theme, title);

        // 显示提示词预览
        document.getElementById('promptContent').textContent = prompt;
        document.getElementById('promptPreview').style.display = 'block';
        document.getElementById('emptyState').style.display = 'none';

        // 第二步：创建生成任务
        showMessage('正在创建生成任务...', 'info');
        const taskResponse = await createTask(apiKey, prompt, {
            aspectRatio,
            resolution,
            outputFormat: 'png'
        });

        if (taskResponse.code !== 200) {
            throw new Error(`创建任务失败: ${taskResponse.msg}`);
        }

        const taskId = taskResponse.data.taskId;

        // 第三步：轮询任务状态
        showMessage('正在生成图片，请稍候...', 'info');
        const imageUrl = await pollTaskUntilComplete(apiKey, taskId);

        // 第四步：显示结果
        document.getElementById('resultImage').src = imageUrl;
        document.getElementById('downloadBtn').href = imageUrl;
        document.getElementById('resultSection').style.display = 'block';

        showMessage('小报生成成功！', 'success');

    } catch (error) {
        console.error('生成失败:', error);
        showMessage(`生成失败: ${error.message}`, 'error');
        document.getElementById('emptyState').style.display = 'flex';
    } finally {
        setButtonLoading(false);
    }
}

// ==================== 初始化 ====================

// 页面加载时恢复 API Key
document.addEventListener('DOMContentLoaded', () => {
    const savedApiKey = Storage.getApiKey();
    if (savedApiKey) {
        document.getElementById('apiKey').value = savedApiKey;
    }
});
