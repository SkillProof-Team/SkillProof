# 错题本验收操作记录

对应 [Issue #82](https://github.com/SkillProof-Team/SkillProof/issues/82)。日期：2026-12-02；版本：`25b8a85`；环境：本地v2.0。

1. 通过真实HTTP接口为账号A提交18题后端开发测评，其中15题正确、3题错误。在浏览器登录A，从历史记录打开报告，记录总分87.5及六维分数。进入错题本，核对3条错题与答错集合一致。

   ![提交后收集的3条错题](screenshots/issue-82/02-account-a-wrongbook.jpg)

2. 打开JavaScript严格相等题，核对原答案B（`+=`）、正确答案A（`===`）和解析。点击「重练这道题」，选择A并提交，核对结果正确、累计重练1次。

   ![选择答案进行重练](screenshots/issue-82/04-practice-answer.jpg)

   ![重练提交结果](screenshots/issue-82/05-practice-result.jpg)

3. 将该题标记为已掌握。退出A，登录B，检查B错题本为空。另通过接口核对B读取或修改A错题及读取A报告均返回404。

   ![B账号的错题列表](screenshots/issue-82/08-account-b-empty.jpg)

4. 退出B并重新登录A，在「已掌握」中打开同一题，展开重练记录，核对已掌握状态、正确作答及累计1次均保留。

   ![重新登录后保留的状态](screenshots/issue-82/11-relogin-mastered-top.jpg)

   ![重新登录后保留的重练记录](screenshots/issue-82/09-relogin-persisted.jpg)

5. 从错题详情点击「查看原报告」，核对测评ID、87.5分、15/18题正确及六维分数均未变化。再比对重练前后的报告JSON和数据库测评记录，确认内容一致。

   ![从错题详情打开的原报告](screenshots/issue-82/10-report-after.jpg)
