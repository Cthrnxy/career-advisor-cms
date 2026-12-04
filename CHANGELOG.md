## 2026-12-03 — 网页第 32 版同步至 GitHub / Web V32

### Case 页面与独立窗口
- Case 标题固定为 30px，状态位于右侧；标题下方依次为 Overview、Enroll、Activity、Exit、Follow-up、Case Note。
- Overview 包含 Application Number、签名和 Case 文件；文件从 Profile 选入后保留独立副本。
- 从 Profile、Case 列表打开 Case 或创建 Enrollment Draft 时使用独立窗口，主窗口保留当前页面；重复打开同一 Case 会聚焦已有窗口。
- 独立窗口不显示主应用侧栏。已保存的数据在同一浏览器、同一站点的窗口间同步。

### 填表与 PDF
- 填表目录位于左侧；填写区和 PDF 预览分别滚动，预览按可用宽度适配。窄窗口下 PDF 位于填写区下方，目录仍在左侧。
- 201/501/999 检查仅在字段、审核确认和目录标红，原因位于对应字段旁；移除独立检查结果列表，保留原有校验和导出限制。
- Exit 使用原版 EV PDF，Follow-up 保留原有字段和 PDF；未签名的 EV 草稿不计入有效证据。
- Case Note 独立分栏采用左侧编辑、右侧原版 PDF，保留审核、导出、历史版本和草稿操作。

### 应用导航
- 顶部应用菜单迁移至 Settings → Application Tools；尚未接入的功能继续禁用并说明原因。
- Calendar 不再自动收起侧栏，保留用户手动选择的展开/收起状态。
- Homepage 卡片布局保持不变。

### 验证与范围
- 同步来源：Sites 第 32 版，源提交 `198a72d688ef9910ec475447a88b4c74e9c0ef90`。
- 验证：142 项测试通过，生产构建通过；实际浏览器弹窗尺寸及布局尚未完成视觉验收。
- 本次为网页版更新，未同步 Windows EXE；演示登录不是后台账号保护。数据仍为浏览器本地存储，并非跨设备/多用户数据库；同字段并发修改采用后保存覆盖。
- 预览：https://career-advisor-ui-preview.sipheyy.chatgpt.site

## 2026-12-03 — Inline form checks

- Remove the separate form issue list for 201/501/999. Highlight affected fields, review confirmations and contents entries in red; show explanations alongside fields.
- Preserve validation and export blocking. An invalid export enables inline highlights. Collapsed contents retain page numbers and error highlights.

## 2026-12-03 — Stable Case title and left contents rail

- Keep the Case heading at 30px across all Case tabs. Use the full independent window width so the form contents rail stays at the left, with fields and PDF beside it.
- Keep contents vertical and on the left at narrow widths; stack the PDF beneath fields in the right column. Preserve manual contents collapse.

## 2026-12-03 — Keep sidebar state in Calendar

- Remove automatic sidebar collapse when entering Calendar. Navigation now preserves the current expanded/collapsed state; manual toggle remains available.

## 2026-12-03 — Case Note workspace

- Add Case Note after Follow-up. Move formal notes out of Activity into the dedicated tab, retaining drafting, review, history and PDF export.
- Show note controls on the left and the original PDF template on the right; exported or historical PDFs replace the blank preview. Preserve export review requirements.

## 2026-12-03 — Case title above navigation

- Place the Case title and status before the section navigation. Keep enrollment More actions alongside status using normal layout to avoid overlap.

## 2026-12-03 — Overview includes signatures and documents

- Move Case signature selections and Case documents into Overview beneath the compact summary. Remove their separate navigation tabs. Preserve independent Case copies and existing actions.

## 2026-12-03 — Case documents tab

- Add Documents alongside Signatures in the independent Case window. Reuse original Case attachment selection, upload and package export; Profile copies remain independent.

## 2026-12-03 — Settings tools and independent enrollment windows

- Move all application menu groups into collapsible Application Tools in Settings. Preserve disabled/unconnected actions and their explanations; remove the global top menu.
- All regular Case open actions, including enrollment lists and newly created Drafts, use independent Case windows. Main window keeps its page. Detached windows omit app sidebar/menu and share saved browser-local data.
- Reclaim the former menu height for form workspaces; preserve homepage cards and existing Case section tabs.

## 2026-12-02 — Independent Case windows and fixed form workspace

- Profile Case clicks request a separate named browser window; parent remains on Profile. Repeat clicks focus the existing window without resetting drafts. The opener relationship is severed; no parent-close dependency is used.
- Detached Case routes use stable client/Case IDs, hide the app sidebar/menu/breadcrumbs, and show client/form in the window title. Missing records show an unavailable state. Existing demo sign-in applies independently in each window.
- Shared browser-local records refresh on storage events/focus. Writes merge only changed fields/ID-keyed records against the latest saved snapshot, preserving unrelated Profile/Case edits and avoiding resurrection of removed Cases. This is same-browser demo synchronization, not multi-user server synchronization; simultaneous edits to the same field remain last-save-wins.
- Enroll/Exit/Follow-up fill available window height on desktop, with independent field/PDF scrolling. PDF default scale fits the preview width; zoom remains relative to that fit. Secondary enrollment actions and attachments move behind More. Narrow screens stack panes.
- Overview edits now participate in navigation/unload draft guards. Homepage layout and Windows EXE unchanged.
- Validation: 142 tests pass, including actual App component detached routing, popup reuse, independent state and interleaved saves. Production build passes. Browser inspection reached the demo login page; popup geometry and visual scrolling remain unverified in the browser.

## 2026-12-02 — Case top navigation and Overview

- Move Case navigation to the top of the content area: Overview, Enroll, Activity, Exit, Follow-up, Signatures.
- Open cases on Overview, showing Application Number and its existing CA edit flow. Remove the client/ID subtitle from Overview.
- Use client name + form number + Application as the page title, with status aligned at the right and no subtitle.
- Move existing signature selection into its own visible section; enrollment editor keeps its original layout.
- Homepage and Windows EXE unchanged.

## 2026-12-02 — Case workspace navigation

- Compact Case Summary renamed Overview, with six key fields and inline edit action.
- Case workspace uses exactly Enroll, Activity, Exit, Follow-up navigation. Enroll opens the existing 201/501/999 editor in place; existing tools remain inside their relevant section.
- Exit uses the original Employment and Education Verification PDF, editable fields, live preview, draft persistence and PDF export. Unsigned exports cannot satisfy enrollment or Exit evidence.
- Follow-up retains round selection, evidence, contact attempts and history with its verification fields and live PDF alongside. Saving an embedded round does not disable subsequent unsaved-change protection.
- Original enrollment/Exit/Follow-up completion rules and homepage layout preserved. Windows EXE not changed in this iteration.
- Verification: production build; 136 existing/model tests plus workspace interaction test. Browser visual verification unavailable in this environment.

# 更新日志 / Changelog

## UI V1.2 · 原版顶部菜单 — 2026-12-01

### 新增

- 网页工作区顶部加入原版五组菜单：**File、Batch、Appearance、Navigate、Encrypted library**。
- 支持点击展开、展开后悬停切换、方向键导航、Escape 关闭及点击外部关闭。
- File 接通新增客户、CSV/JSON 导入、保存当前编辑中的客户、保存当前表格、导出当前 Case Note PDF，以及查看浏览器存储说明。
- Navigate 接通客户搜索、Workday 迁移审核、导入历史、共享 CA 签名，以及当前客户／Case 的概要、笔记、计划、历史、文件与表格。
- Encrypted library 的 Lock app 接通 demo 锁定；保留当前标签中的工作内容。
- 菜单依据当前页面启用；不会因为内存里还留有上一个客户，就在 Home 上启用保存或导出。
- 首页各内容板块、全局原有样式及左侧导航保持原样；只在工作区顶部增加独立菜单条。

### 功能边界

- 原版尚未移植的菜单项保留名称，灰色显示并附原因：批量 PDF、深色模式、原版工作量摘要、保存筛选视图、完整资料库导入导出、加密备份恢复、真实账号和密码管理、WFC 临时副本等。
- 不模拟已经完成备份、加密、账号授权或政府系统上传。
- 浏览器存储说明不是原版的文件夹选择器；账号依然采用既定 demo 登录。
- 没有绑定会与浏览器冲突的 Ctrl+N、Ctrl+F 等全局快捷键。

### 验证

- 134 项自动化测试通过，生产构建通过；尚未进行本版浏览器视觉验收。
- 新增菜单状态与组件交互测试，覆盖禁用项、页面上下文、菜单关闭、实际 App 搜索／导入历史／共享签名跳转及锁定事件。
- 保留原有未保存提醒；表格导出期间阻止菜单重复保存，Case Note 导出期间阻止离开。

## UI V1.1 · 原版功能接入（第一批）— 2026-12-01

当前工作分支：`ui-redesign`。
功能代码：[d4e603b](https://github.com/Cthrnxy/career-advisor-cms/commit/d4e603bde06e492c49d07d666afa00017257ac85)。
[私有预览](https://career-advisor-ui-preview.sipheyy.chatgpt.site)。

### 新增功能

| 位置 | 功能 |
| --- | --- |
| Clients / Settings → Import Clients | 独立导入页面；CSV/JSON 字段对应；新增、更新、无变化、无效审核；疑似重复客户匹配；选择更新内容；批次历史。空白值不覆盖已有资料。 |
| Client Profile → Record Details | 客户编号、历史 intake 标记及日期、公民身份和修改记录。客户编号与政府 Application Number 分开。 |
| Case → Enrollment Form → Version History | 保存表格答案版本；查看旧答案和已保留的导出 PDF；填写原因后恢复为新的待审核草稿。 |
| Case → Enrollment Form → Signed Copies | 上传完整已签表格 PDF、预览、下载、历史副本恢复，以及针对当前表格版本的审核。 |
| Documents → Review & History | 文件及签名审核、替换记录、历史文件预览和恢复。替换或修改证据分类后重新审核。 |
| Case → Formal Case Notes → Draft from Activity | 根据事实起草通用及 NJC Case Note，可编辑后保存为待审核笔记；不自动完成任务或更改 enrollment。 |
| Case → Formal Case Notes → Move Note to Another Case | 同一客户不同 Case 之间转移笔记，保留原因和历史，转移后重新审核。 |
| Case → Task Schedule & History → Open Task History | 查看任务历史，重开已完成或取消的独立导入提醒，保留原来的操作记录并重新安排日期。 |

### 保持的设计与业务规则

- 首页组件、首页设置和全局样式保持原样；新增操作通过按钮进入独立页面。
- 成功导出 enrollment 表格包对应 In Process；CA 手动补充政府生成的 Application Number 后为 Enrolled。
- 不根据导出或编号自动推断政府提交日期、审批日期。
- Case 文件为独立副本，Profile 文件变化不自动替换 Case 文件。
- 999 保留一次 follow-up；201/501 保留四次。
- 恢复表格答案不会撤销 Case 状态、政府编号或已保存的导出记录。
- 修改仅在 `ui-redesign`，不合并 main。

### 验证

- 130 项自动化测试通过，生产构建通过。
- 通用及 NJC 起草文字通过原版 Python 生成的 26 组样例对照。
- 之前的 975 组 WFC JSON 样例仍通过原版扩展校验器；不代表已验证真实 WFC 提交。
- 构建仍有较大 JavaScript 文件的提示；本批未进行新的浏览器视觉验收。

### 尚未完成／待定

- CNA/HHA 专项培训叙述、结构化培训与考试管理。
- 原版 XLSX 导入、完整客户资料迁移、批量 PDF 队列、保留期限／hold 管理。
- 原版加密资料库、真实账号权限、密码／密钥管理、备份与恢复；当前仍为 browser demo。
- 用户指定待定的附加表格、完整 501 流程和全部原版校验规则。
- 旧版已丢弃的文件或未保存的表格版本无法追回；新的历史保留从接入后开始。

## UI V1 · 原版接入前 — 2026-12-01

保存名称：**CA CRM · UI V1｜原版接入前**。

- [固定快照分支](https://github.com/Cthrnxy/career-advisor-cms/tree/snapshot/ui-v1-before-original-integration-2026-12-01)
- 对应提交：`08d50e7fb890c9e4024685e1107c7e015e7c4012`。
- 保留当时的首页、客户资料、201/999 填表、文件与签名、Case、Follow-up、Workday 和 demo 登录功能。
- 此快照保存源代码，不包含用户浏览器中的客户记录或上传文件。

## 原版对照基线

原版仓库：`DevLance112/Client-Management-System-SHE`。
本轮核对提交：`80231cc6b3182657c115b4bde6658e3c95f536f5`。
详细功能边界见 [FEATURE_PORT_STATUS.md](docs/FEATURE_PORT_STATUS.md)。
