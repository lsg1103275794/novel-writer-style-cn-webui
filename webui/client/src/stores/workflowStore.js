import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * 工作流状态管理
 * 管理 6 步风格学习工作流
 */

// 步骤定义
const WORKFLOW_STEPS = [
  {
    id: 1,
    name: '样本准备',
    description: '选择或上传风格样本文本',
    command: null,
    icon: '📁',
    requiresAI: false
  },
  {
    id: 2,
    name: '文本预处理',
    description: '清理和规范化样本文本',
    command: 'preprocess',
    icon: '🔧',
    requiresAI: false
  },
  {
    id: 3,
    name: 'NLP 分析',
    description: '提取词汇、句法、情感特征',
    command: 'analyze',
    icon: '🔬',
    requiresAI: false
  },
  {
    id: 4,
    name: '风格学习',
    description: 'AI 学习目标风格模式',
    command: null,
    icon: '🧠',
    requiresAI: true
  },
  {
    id: 5,
    name: 'AI 创作',
    description: '基于学习的风格进行创作',
    command: null,
    icon: '✍️',
    requiresAI: true
  },
  {
    id: 6,
    name: '一致性检测',
    description: '验证创作与目标风格的匹配度',
    command: 'check-style',
    icon: '✅',
    requiresAI: false
  }
];

const useWorkflowStore = create(
  persist(
    (set, get) => ({
      // 步骤定义
      steps: WORKFLOW_STEPS,

      // 当前步骤 (1-6)
      currentStep: 1,

      // 步骤状态: { stepId: 'pending' | 'active' | 'completed' | 'error' }
      stepStatus: {
        1: 'pending',
        2: 'pending',
        3: 'pending',
        4: 'pending',
        5: 'pending',
        6: 'pending'
      },

      // 步骤结果数据
      stepResults: {},

      // 输入文件配置
      inputFiles: {
        sample: '',        // Step 1: 样本文件
        preprocessed: '',  // Step 2: 预处理后文件
        analyzed: '',      // Step 3: 分析结果文件
        styleConfig: '',   // Step 4: 风格配置文件
        created: '',       // Step 5: AI 创作结果
        target: ''         // Step 6: 待检测文件
      },

      // 工作流元数据
      metadata: {
        name: '未命名工作流',
        createdAt: null,
        updatedAt: null,
        description: ''
      },

      // 设置当前步骤
      setCurrentStep: (step) => {
        set({ currentStep: step });
      },

      // 更新步骤状态
      setStepStatus: (stepId, status) => {
        const stepStatus = get().stepStatus;
        set({
          stepStatus: { ...stepStatus, [stepId]: status },
          metadata: { ...get().metadata, updatedAt: new Date().toISOString() }
        });
      },

      // 保存步骤结果
      setStepResult: (stepId, result) => {
        const stepResults = get().stepResults;
        set({
          stepResults: { ...stepResults, [stepId]: result },
          metadata: { ...get().metadata, updatedAt: new Date().toISOString() }
        });
      },

      // 设置输入文件
      setInputFile: (key, value) => {
        const inputFiles = get().inputFiles;
        set({
          inputFiles: { ...inputFiles, [key]: value }
        });
      },

      // 设置工作流名称
      setWorkflowName: (name) => {
        set({
          metadata: { ...get().metadata, name, updatedAt: new Date().toISOString() }
        });
      },

      // 前进到下一步
      nextStep: () => {
        const current = get().currentStep;
        if (current < 6) {
          set({ currentStep: current + 1 });
        }
      },

      // 后退到上一步
      prevStep: () => {
        const current = get().currentStep;
        if (current > 1) {
          set({ currentStep: current - 1 });
        }
      },

      // 重置工作流
      resetWorkflow: () => {
        set({
          currentStep: 1,
          stepStatus: {
            1: 'pending',
            2: 'pending',
            3: 'pending',
            4: 'pending',
            5: 'pending',
            6: 'pending'
          },
          stepResults: {},
          inputFiles: {
            sample: '',
            preprocessed: '',
            analyzed: '',
            styleConfig: '',
            created: '',
            target: ''
          },
          metadata: {
            name: '未命名工作流',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            description: ''
          }
        });
      },

      // 创建新工作流
      createWorkflow: (name = '未命名工作流', description = '') => {
        const now = new Date().toISOString();
        set({
          currentStep: 1,
          stepStatus: {
            1: 'pending',
            2: 'pending',
            3: 'pending',
            4: 'pending',
            5: 'pending',
            6: 'pending'
          },
          stepResults: {},
          inputFiles: {
            sample: '',
            preprocessed: '',
            analyzed: '',
            styleConfig: '',
            created: '',
            target: ''
          },
          metadata: {
            name,
            createdAt: now,
            updatedAt: now,
            description
          }
        });
      },

      // 获取步骤信息
      getStep: (stepId) => {
        return get().steps.find(s => s.id === stepId);
      },

      // 获取完成进度
      getProgress: () => {
        const status = get().stepStatus;
        const completed = Object.values(status).filter(s => s === 'completed').length;
        return Math.round((completed / 6) * 100);
      },

      // 检查步骤是否可执行
      canExecuteStep: (stepId) => {
        const status = get().stepStatus;
        // 第一步始终可执行
        if (stepId === 1) return true;
        // 其他步骤需要前一步完成
        return status[stepId - 1] === 'completed';
      },

      // 导出工作流配置
      exportWorkflow: () => {
        const state = get();
        return {
          metadata: state.metadata,
          currentStep: state.currentStep,
          stepStatus: state.stepStatus,
          stepResults: state.stepResults,
          inputFiles: state.inputFiles,
          exportedAt: new Date().toISOString()
        };
      },

      // 导入工作流配置
      importWorkflow: (data) => {
        if (data && data.metadata) {
          set({
            metadata: data.metadata,
            currentStep: data.currentStep || 1,
            stepStatus: data.stepStatus || {},
            stepResults: data.stepResults || {},
            inputFiles: data.inputFiles || {}
          });
          return true;
        }
        return false;
      }
    }),
    {
      name: 'novel-webui-workflow',
      partialize: (state) => ({
        currentStep: state.currentStep,
        stepStatus: state.stepStatus,
        stepResults: state.stepResults,
        inputFiles: state.inputFiles,
        metadata: state.metadata
      })
    }
  )
);

export default useWorkflowStore;
