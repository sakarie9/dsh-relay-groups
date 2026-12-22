# 发布前检查

- 确认支持的 DSH 版本、包版本与说明一致，决定代码许可和仓库可见性。
- 在安装了目标 DSH 的环境执行 README 中的三条命令；检查打包清单包含 Host、Client、推理记忆模块、补丁、图标及两种语言资源。
- 使用测试配置验证：设置页绑定 → 导入 A/B → 同模型切组 → 跨模型确认与取消 → 切回恢复推理等级 → 退出分组。检查刷新后状态、空分组和活动组删除。
- 用 `git diff --cached --check` 和 `git diff --cached` 复核暂存内容，确认没有本地凭据、日志、个人路径或真实站点信息。检查 Git 提交身份后再提交。
- 建议首次提交：`feat: add session relay groups and remember per-model reasoning effort`。核对 GitHub 远端和可见性后推送 main。
