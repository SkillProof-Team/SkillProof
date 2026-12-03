# 错题本验收结果

对应 [Issue #82](https://github.com/SkillProof-Team/SkillProof/issues/82)。验收日期：2026-12-02；版本：`25b8a85`；环境：本地v2.0。

1. **错题收集与账号隔离：通过。** 账号A完成18题测评，答对15题、答错3题，错题本仅收集对应的3道错题。账号B的错题本为0条，读取或修改A的错题、重练记录及原报告均被拒绝。

   ![账号A的3条错题](screenshots/issue-82/02-account-a-wrongbook.jpg)

   ![账号B的空错题列表](screenshots/issue-82/08-account-b-empty.jpg)

2. **重练与状态保存：通过。** 一道错题重练后显示回答正确，累计重练1次。标记为已掌握后，退出并重新登录，错题、重练记录、次数和掌握状态均保留。

   ![重练结果与累计次数](screenshots/issue-82/05-practice-result.jpg)

   ![重新登录后保留已掌握状态](screenshots/issue-82/11-relogin-mastered-top.jpg)

   ![重新登录后保留的重练记录](screenshots/issue-82/09-relogin-persisted.jpg)

3. **原测评与报告保留：通过。** 从错题详情可打开原报告。重练前后总分均为87.5，正确题数均为15/18；程序设计、算法基础、数据库均为66.67，计算机网络、操作系统、软件工程均为100。原答案、报告内容和整条测评记录均未改变。

   ![重练前的原报告](screenshots/issue-82/01-report-before.jpg)

   ![重练后打开的原报告](screenshots/issue-82/10-report-after.jpg)

4. **测试检查：通过。** 错题本后端专项测试12项、前端测试6项、真实接口集成测试6项全部通过。7项必跑用例核对、前端类型检查、生产构建和差异格式检查通过。浏览器验收期间未捕获控制台错误。
