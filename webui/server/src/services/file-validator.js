/**
 * 文件路径验证服务
 * 确保 Claude 生成的文件保存到正确的位置
 */

const fs = require('fs-extra');
const path = require('path');

class FileValidator {
  constructor() {
    this.rules = [
      {
        pattern: /styles\/.*\.json$/,
        expectedDir: 'memory/styles',
        wrongDirs: ['spec/styles'],
        description: '风格配置文件应保存在 memory/styles/'
      },
      {
        pattern: /styles\/.*-学习报告\.md$/,
        expectedDir: 'memory/styles',
        wrongDirs: ['spec/styles'],
        description: '学习报告应保存在 memory/styles/'
      }
    ];
  }

  /**
   * 验证并修正文件路径
   * @param {string} projectPath - 项目根目录
   * @returns {Promise<Object>} 验证结果
   */
  async validateAndFix(projectPath) {
    const results = {
      checked: 0,
      moved: 0,
      errors: [],
      details: []
    };

    for (const rule of this.rules) {
      // 检查错误位置
      for (const wrongDir of rule.wrongDirs) {
        const wrongPath = path.join(projectPath, wrongDir);
        
        if (!await fs.pathExists(wrongPath)) {
          continue;
        }

        const files = await fs.readdir(wrongPath);
        
        for (const file of files) {
          results.checked++;
          
          if (rule.pattern.test(file)) {
            const sourcePath = path.join(wrongPath, file);
            const targetDir = path.join(projectPath, rule.expectedDir);
            const targetPath = path.join(targetDir, file);

            try {
              // 确保目标目录存在
              await fs.ensureDir(targetDir);

              // 移动文件
              await fs.move(sourcePath, targetPath, { overwrite: true });
              
              results.moved++;
              results.details.push({
                file,
                from: path.relative(projectPath, sourcePath),
                to: path.relative(projectPath, targetPath),
                reason: rule.description
              });

              console.log(`[FileValidator] Moved: ${file}`);
              console.log(`  From: ${path.relative(projectPath, sourcePath)}`);
              console.log(`  To: ${path.relative(projectPath, targetPath)}`);
            } catch (err) {
              results.errors.push({
                file,
                error: err.message
              });
              console.error(`[FileValidator] Error moving ${file}:`, err);
            }
          }
        }
      }
    }

    return results;
  }

  /**
   * 检查文件是否在正确位置（不移动）
   * @param {string} projectPath - 项目根目录
   * @returns {Promise<Object>} 检查结果
   */
  async check(projectPath) {
    const results = {
      correct: [],
      incorrect: [],
      missing: []
    };

    for (const rule of this.rules) {
      const expectedPath = path.join(projectPath, rule.expectedDir);
      
      if (!await fs.pathExists(expectedPath)) {
        results.missing.push({
          dir: rule.expectedDir,
          description: rule.description
        });
        continue;
      }

      const files = await fs.readdir(expectedPath);
      
      for (const file of files) {
        if (rule.pattern.test(file)) {
          results.correct.push({
            file,
            path: path.join(rule.expectedDir, file)
          });
        }
      }

      // 检查错误位置
      for (const wrongDir of rule.wrongDirs) {
        const wrongPath = path.join(projectPath, wrongDir);
        
        if (!await fs.pathExists(wrongPath)) {
          continue;
        }

        const wrongFiles = await fs.readdir(wrongPath);
        
        for (const file of wrongFiles) {
          if (rule.pattern.test(file)) {
            results.incorrect.push({
              file,
              currentPath: path.join(wrongDir, file),
              expectedPath: path.join(rule.expectedDir, file),
              reason: rule.description
            });
          }
        }
      }
    }

    return results;
  }

  /**
   * 监听目录变化并自动修正
   * @param {string} projectPath - 项目根目录
   * @param {Function} callback - 修正完成后的回调
   */
  watch(projectPath, callback) {
    const chokidar = require('chokidar');
    
    const watchPaths = this.rules.flatMap(rule => 
      rule.wrongDirs.map(dir => path.join(projectPath, dir))
    );

    const watcher = chokidar.watch(watchPaths, {
      ignored: /(^|[\/\\])\../, // 忽略隐藏文件
      persistent: true,
      ignoreInitial: false,
      awaitWriteFinish: {
        stabilityThreshold: 2000,
        pollInterval: 100
      }
    });

    watcher.on('add', async (filePath) => {
      const relativePath = path.relative(projectPath, filePath);
      console.log(`[FileValidator] New file detected: ${relativePath}`);
      
      const result = await this.validateAndFix(projectPath);
      
      if (result.moved > 0 && callback) {
        callback(result);
      }
    });

    return watcher;
  }
}

let instance = null;
function getFileValidator() {
  if (!instance) {
    instance = new FileValidator();
  }
  return instance;
}

module.exports = { FileValidator, getFileValidator };
