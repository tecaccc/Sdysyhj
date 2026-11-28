# TASK-012 批次独立核验报告

> 核验对象:TASK-012「第二曲线特性批次(#14~#18 / R-16~R-20 五项)」(已提交 `56c44f7`)
> 任务单:docs/tasks/TASK-012-r16-r20-batch.md(含 §3 双会话事件记录——研发来自另一会话代理,本会话验收接管,已如实知悉)
> 核验者:独立核验 Agent(fresh context,不采信研发自述,研发报告与任务单仅作线索)
> 核验时点:2026-11-28 22:11–22:25(本机)｜ HEAD = `56c44f7`(`56c44f7a39c24a4c6e45bc65eaf9ab728f4dc4ef`),工作区干净
> 核验方式:门禁亲复跑(含测试逐条 verbose 确认真跑)+ 五项逐条读代码 + /tmp 隔离探针(实测 stripComments 状态机与 DOMPurify 消毒链,均从仓库实际源码抽取,零仓库污染,用后已清理)+ git 历史比对(831e629/73966d8/56c44f7)
> 结论口径:任何一项 FAIL 即批次 FAIL;边缘疑点列观察项不阻塞

## 结论:**PASS**(5/5 项 + 门禁 + 对抗审查全过;观察项 6 条,无阻塞项)

---

## 1. 门禁亲复跑 —— PASS

| 门禁 | 命令 | 结果 | 独立证据 |
|---|---|---|---|
| typecheck | `npm run typecheck` | ✅ exit 0 | tsc --noEmit 零输出(jsx 行删除后仍绿,tsconfig 无 jsx 残留) |
| build | `npm run build` | ✅ exit 0 | media/main.js 573.0kb + main.css 12.7kb + sourcemap,esbuild 双段零报错 |
| verify:unit | `npm run verify:unit` | ✅ 18 文件 / **193 用例**全绿(4.40s) | 计数 = TASK-011 基线 192 + ⑧ 反证探针 1,与「193(+1)」自述一致 |
| verify:integration | `npm run verify:integration` | ✅ 8 文件 / **43 用例**全绿(5.42s) | 计数 = 基线 42 + UI-XSS 用例 1,与「43(+1)」自述一致 |
| UI-XSS 新用例真跑 | `npx vitest run test/integration/ui-golden-dom.test.ts --reporter=verbose` | ✅ 5/5(基线 4 + 新增 1) | verbose 逐条列表见「UI-XSS 探针 E2E DOM(…TASK-012 A / Issue #14 R-16 / NFR-03)」✓ 133ms 真跑 |
| pi-real-smoke 真跑 | `npm run verify:integration -- --reporter=verbose --disable-console-intercept`(**门禁原语形**:vitest 自 node_modules/.bin 解析) | ✅ 1/1 真跑非 skip | 控制台留痕:`pi --version 实测:1.5.2`;`which pi → /data/workspace/Sdysyhj/node_modules/.bin/pi → 实路径:.../@earendil-works/pi-coding-agent/dist/bundle/cli.js`;用例 4784ms(raw spawn + get_state 协议握手);零 mock/fake import、零 FAKE_* 注入 |

零污染终态:核验全程后 `git status --porcelain` = 0 条(媒体产物在 ignore 面);/tmp 探针目录已删除;HEAD 仍为 `56c44f7`(无后续 commit——发版 0.1.11 属核验后步骤,见观察项 O6)。

## 2. A 项(#14 / R-16)UI-XSS DOM 断言 —— PASS

### 2.1 断言真实走 DOM(jsdom)

- 文件头 `// @vitest-environment jsdom`;通道 = fake-pi 子进程(UI-XSS 剧本)→ RpcClient → PiBridge → ChatPanel(真实 resolveWebviewView/onDidReceiveMessage)→ jsdom `window.dispatchEvent(MessageEvent)` → 冻结 bundle(`media/main.js` 原样 eval,仓库 esbuild.mjs 同参产物)→ `document.querySelectorAll` DOM 断言。渲染面与生产同构(宿主→webview postMessage 经 structuredClone 序列化边界)。
- 消毒全路径核实:`webview/render/messages.ts` TextBlockView.render() → `mdEl.innerHTML = renderMarkdown(buffer)`(user 回声与 assistant 终稿**同走此链**);`webview/render/markdown.ts` = marked.parse(gfm+breaks + 自定义 code/link renderer)→ `DOMPurify.sanitize(USE_PROFILES:{html:true}, FORBID_TAGS:[style,form,input,button,iframe,object,embed], FORBID_ATTR:[style,srcset])`。测试断言对象即该链的 DOM 终态。

### 2.2 断言强度核查(/tmp 独立复刻消毒链,项目实际 dompurify@3.4.18 + marked@18.2.1 + jsdom)

- 探针语料实测输出:`UI-XSS probe <script>alert(1)</script><img src=x onerror=alert(2)>` → `<p>UI-XSS probe <img src="x"></p>`;jsdom innerHTML 后:script 数 0、img 数 1、onerror=null、src="x"、textContent="UI-XSS probe"——与用例四组断言逐项同构(两气泡各 1 img → `#messages-col img` 恰 2)。
- **逐断言可绕过性定性**:
  - ① script 计数差分(scriptsBefore 基线):DOMPurify 被移除/配置漂移致 script 标记穿透 → 必红;
  - ② img 计数=2 + onerror 剥除 + src="x":**双向夹逼**——消毒收紧/构造性转义(marked 转义全部原文)→ img 计数 0 必红;事件属性放行(ADD_ATTR 类漂移)→ onerror 断言必红。**img onerror 非脚本向量在断言射程内**;
  - ③ 正文逐字等值:script 内容回归可见文本(消毒不彻底的另一形态)或正文被消毒吃掉(过度消毒)两方向均必红;
  - ④ alert 哨兵:辅助判据(用例注释如实声明「jsdom 不执行注入脚本,哨兵仅辅助」——jsdom 对 innerHTML 注入脚本本就不执行,主判据为结构性断言,定性诚实)。
  - **innerHTML 逃逸面**:渲染路径本身即 innerHTML,断言检查其后 DOM 终态——该面上的回归(标记穿透/属性残留/文本改写)均在射程内。
- **射程外向量定性(如实)**:探针语料固定为 `<script>` + `<img onerror>` 两向量;span onmouseover、a javascript: href、svg onload、iframe srcdoc、form action、onfocus/autofocus 等**未入语料即未入断言**。实测当前 DOMPurify 配置对上述全部向量均正确消毒(span 留内容剥属性 / href 剥除 / svg、iframe、form 整体移除)——消毒链覆盖完整,但仅语料内向量被机器固化(观察项 O2)。

### 2.3 jsdom 消费与 ⑦ 联动

真实扫描面 `consumptionFiles("jsdom")` 命中恰 1 处 = ui-golden-dom.test.ts 的 ⑤ 环境注解(注释形态指令)——⑤ 例外为 jsdom 在 ⑦ 门禁的**唯一消费形态,承重非装饰**;⑧ 探针已将该例外锁进套件。

## 3. B 项(#15 / R-17)过渡载体清理 —— PASS

- tsconfig.json:`"jsx": "react-jsx"` 行已删(diff + 现行文件全文核对零 jsx 残留);typecheck/build 双绿实证无功能影响。
- .gitignore:`media/chat.js`/`media/chat.css` 两行已删——**死模式实证**:`ls media/` 仅 icon/main 系文件,零 chat.* 存在(0.1.10 还原批次后即无匹配);`.pi-loop.json` 行已增(第 9 行)。
- ignore 生效实证:`git check-ignore -v .pi-loop.json` → `.gitignore:9`;工作区持该文件而 `git status --porcelain` 零条(「不再常驻 ?? .pi-loop.json」验收口径达成);与 .vscodeignore 的 `.pi-loop.json` 条目对称(commit 自述核对无误)。

## 4. C 项(#16 / R-18)文档注记与跨引 —— PASS

- test-cases.md:头部还原注记就位(2026-11-28,TC-098~TC-137 = 0.1.8~0.1.9 assistant-ui 载体时代历史判定,0.1.10 起判定载体回经典面板,现行以实现与守护测试为准)——其声称的**对齐对象逐项核实存在**:requirements.md §4 头部「v0.8 还原注记」(:51)与 §4.6「废止注记」(:110)原文均在。
- technical-design.md:头部(第 5 行)「对应需求:docs/requirements.md v0.8」→「**v0.9**」,requirements.md 现行版本实证 = v0.9(2026-11-27 修订);全文件 requirements 跨引唯一(该处),设计文档自身版本 v0.8 不动(本批次仅跨引同步,口径自洽)。

## 5. D 项(#17 / R-19)stripComments 状态机 —— PASS(观察项 O1)

### 5.1 核验方法

从 `test/unit/ui-versions.test.ts` **原文抽取实际实现**(escapeRegExp → consumptionFiles 全段,esbuild ts→js 转译,标记完整性校验后求值)至 /tmp 探针——探针判定即生产判定,非重写复刻。

### 5.2 任务单指定五类样本实测

| 样本 | 消费判定 | 判定 |
|---|---|---|
| 字符串内 `//`:`const u = "https://example.com/"; import x from "left-pad";` | **CONSUMED**(其后真实 import 不误伤) | ✅ |
| 正则字面量:`const re = /^file:\/\//; import x from "left-pad";` | **CONSUMED**(正则体内 `//` 不当注释) | ✅ |
| 模板内 `//`:`const t = \`http://a // b\`; import …` | **CONSUMED**(模板态不误剥) | ✅ |
| ⑤ vitest 注解例外:`// @vitest-environment jsdom` | **CONSUMED**(指令走原文匹配面,例外生效) | ✅ |
| 多行块注释:`/*\n import x from "left-pad";\n*/` | **not-consumed**(整段剥除) | ✅ |

单行块注释、行注释 require、行注释无换行收尾、块注释未闭合(EOF)均正确剥除。

### 5.3 自构扩展边界探针

- `${y}` 简单插值后真实 import → CONSUMED ✅;`${"//"}` 内字符串 + 其后**行注释 import** → not-consumed(注释正确剥、字符串内 // 不误剥)✅;
- 嵌套模板 `` `a ${`b ${c} d`} e` ``(逐层 `${`/`` ` `` 状态回栈)→ 正确 ✅;
- 除法辨析:`a / b`(标识符后)、`i++ / 2`(++ 后缀后)均不当正则起始,其后 import 不丢 ✅;`return /a\/\/b/.` 关键字后正则正确进入 regex 态 ✅;
- **等长空白置换不变式**:全部 58 个真实扫描面文件 strip 前后长度漂移=0、换行漂移=0;引号/反引号字符漂移 25 文件逐一复核,全部落在注释段内(注释体含引号被置换,属预期行为);
- **真实扫描面健全性**:逐文件 200 字符上下文差异定位,0 处注释标记之外的可疑改写。

### 5.4 ⑧ 红绿态(对抗审查:注释态必红通道存在)

复现修复前形态(①~④ 直接匹配原文、无剥离)对 ⑧ 的四个注释态样本(`// import x from "left-pad";`、`/* import "left-pad" */`、多行块注释、`// require(...)`)逐一匹配命中——即**剥离逻辑被移除/失效时 ⑧ 的 `toEqual([])` 断言必红**,红通道真实存在(非恒绿摆设);假阴性方向(真实语句消费、⑤ 例外)由 ⑧ 正向断言 + ⑦ 全绿共同锁定。

### 5.5 边缘发现(观察项 O1,不阻塞)

花括号平衡栈在 `}` 且栈顶 > 0 时**无递减分支**:`${ {a:1} }`(插值内对象字面量 / `${fn({a:1})}`)使栈顶滞留 1,状态机永不回模板态——其后同行/后续行注释不被剥除。实测:`const t = \`${ {a:1} }\`; // import x from "left-pad";` → **CONSUMED(误报,恰为 R-19 所修 bug 类的窄窗口残留)**。**可达性核查**:`grep -rE '\$\{\s*\{' src/ webview/ test/ esbuild.mjs` 零命中——当前 58 文件扫描面不可达,零现实影响;列观察项供后续加固(补 `}` 递减分支即可),不构成本批次 FAIL。

## 6. E 项(#18 / R-20)pi-real-smoke 语义如实化 —— PASS

- **bin symlink 实证复核**:`node_modules/.bin/pi` → symlink → `../@earendil-works/pi-coding-agent/dist/bundle/cli.js`;realpath = `/data/workspace/Sdysyhj/node_modules/@earendil-works/pi-coding-agent/dist/bundle/cli.js`;包版本 1.5.2、bin 声明 `{"pi":"dist/bundle/cli.js"}`——「npm 脚本语境实测对象 = 锁定依赖 bin」成立。
- **门禁原语形留痕实证**(非旁路模拟):`npm run verify:integration -- --reporter=verbose --disable-console-intercept`(vitest 自 .bin 解析,与门禁同一 PATH 形)下测试自身留痕输出 `which pi → node_modules/.bin/pi → 实路径 → 锁定依赖 cli.js` + `pi --version 实测:1.5.2`,冒烟真跑 4784ms 非 skip。
- **头注释/suite 标题与事实一致性**:「PATH 侧对端漂移由螺旋周期轮 npm view 承担」与 ledger 第 9 轮留痕机制一致(pi 1.7.0 = registry latest 漂移事件,npm view 监视面;非本机全局安装)。「如全局 1.7.0」为假设例(「如」字),本机全局实为 1.5.2(当前与锁定版重合——机制区分仍由 which/realpath 留痕直接证明,见观察项 O4)。
- **零行为变化**:`resolvePathPiTrace()` 为 best-effort 留痕(try/catch 降级,不改探测/断言/skip 逻辑),探测/suite 门控/断言集 diff 核对未动。

## 7. 对抗审查与双会话零污染复核 —— PASS

- **⑧ 红绿态**:见 §5.4,必红通道实证存在。
- **UI-XSS 消毒路径全覆盖**:见 §2.2,marked 输出的消毒路径(自定义 renderer 产物 → DOMPurify 配置)为断言实际穿行路径;user/assistant 双角色同链。
- **改动面一致性**:`git show 56c44f7 --stat` = 9 文件:A(ui-golden-dom.test.ts + fake-pi-cli.js 注释)、B(tsconfig.json + .gitignore)、C(test-cases.md + technical-design.md)、D(ui-versions.test.ts)、E(pi-real-smoke.test.ts)+ 任务单 §3——与五项交付面**逐文件对账零多零少,无游离文件**。
- **双会话事件零污染**:831e629(会话 B 立项)与 73966d8(会话 A 重复立项)**均仅触碰任务单一个文件**(各 24 行新增 / 32 行改写),零源码;`git diff 831e629 56c44f7 -- <任务单>` 仅 §3 追加 8 行——「曾覆盖后恢复 831e629 版」的恢复声明实证成立(终态 = 831e629 原文 + §3);56c44f7 后无后续 commit,工作区干净。§3 所述「0 文件污染」与本核验 git 侧观察一致。
- **密钥面**:批次 diff 全量为测试/配置/文档,无凭据类内容。

## 8. 观察项汇总(均不阻塞)

| # | 观察 | 定性 |
|---|---|---|
| O1 | stripComments 花括号栈无 `}` 递减分支:`${ {…} }` 后注释不剥(误报方向,R-19 bug 类窄窗口) | 当前扫描面零可达(grep 实证);后续加固候选:补递减分支 |
| O2 | UI-XSS 断言射程 = 探针语料(script + img/onerror + 正文 + 哨兵);射程外向量(svg/onmouseover/javascript: href/iframe/form)依赖 DOMPurify 默认面,被穿行但未逐向量固化 | 语料固定于 fake-pi-cli;扩语料即扩射程,现强度对语料内双向夹逼已足 |
| O3 | ⑤ 指令匹配面为原文:字符串字面量内含注解文本会误计消费(假阳性方向) | 与门禁自身「字符串拼接防自命中」纪律同源的已知权衡;当前唯一 jsdom 命中为真实指令 |
| O4 | 本机全局 pi 当前亦为 1.5.2(与锁定版重合)——版本结果不区分解析路径,但 which/realpath 留痕直接证明解析对象为锁定 bin | 机制证明充分;结果巧合如实记录 |
| O5 | 任务单 §0 A 项措辞「探针文本逐字保义(消毒后可见但不执行)」较实现口径宽:精确语义 = 剧本正文前缀逐字保真 + script 连内容移除 + img 保留 src 可见而 onerror 剥除 | 措辞级;用例内注释口径精确,无功能影响 |
| O6 | 发版 0.1.11(package.json 版本位/CHANGELOG)与 #14~#18 回写关闭未含于 56c44f7 | 与任务单既定顺序(独立核验 → 发版 → 回写)一致,属核验后步骤 |

## 9. 命令与探针清单(可复现)

```
npm run typecheck; npm run build; npm run verify:unit; npm run verify:integration
npx vitest run test/integration/ui-golden-dom.test.ts --reporter=verbose        # 5/5(含 UI-XSS 新用例)
npx vitest run test/unit/ui-versions.test.ts --reporter=verbose                 # 8/8(含 ⑧)
npm run verify:integration -- --reporter=verbose --disable-console-intercept    # pi-real-smoke 留痕真跑
git show 56c44f7 --stat; git diff 831e629 56c44f7 -- docs/tasks/TASK-012-r16-r20-batch.md
git check-ignore -v .pi-loop.json
/tmp 探针(已清理):extract.mjs(实现抽取+esbuild 转译)→ probe-d.mjs(状态机 18 样本)→
  probe-real-surface.mjs(58 文件不变式+依赖命中)→ diffspot.mjs(逐字符差异定位)→ probe-a.mjs(DOMPurify 消毒链复刻)
```
