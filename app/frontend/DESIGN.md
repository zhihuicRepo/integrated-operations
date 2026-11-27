# 运维一体化平台 DESIGN

## Direction & Layout
- 定位：面向企业客户的运维一体化平台原型，以"客户"为载体整合工具。气质：可信、冷静、专业；不花哨、不霓虹科技风。
- 首屏视觉信号：左侧深炭色（#12120F）导航栏 + 白色工作区，顶部客户切换器以黄色(#FBEB9E)标记当前客户——这是唯一强调色。参考：企业服务型站点的"白底 + 深炭带 + 稀缺黄色"风格。
- 布局：侧栏 248px 固定；内容区最大宽 1440px，padding 24px（移动端 16px）；卡片网格 gap 16px；页面标题区下方 24px。
- 断点：<768 侧栏变抽屉；768–1280 两列网格；≥1280 三/四列。
- Do：强调色仅用于主按钮、当前客户、导航激活项；深色大屏页独立全黑底。Don't：不用蓝紫渐变、发光卡片、彩色左边框卡片。

## Tokens
- 颜色：背景 #FFFFFF；前景 #110F0D(60 13% 6%)；muted #F3F3EF；边框 #E2E2DE；主色 #FBEB9E（深色字）；炭色 #12120F/#1E1F1A；状态：严重 #DC2626、警告 #D97706、正常 #16A34A、信息 #2563EB（仅状态徽章）。
- 字体：Roboto（正文/标题），Roboto Mono（数字、ID）。页面标题 26px/700；卡片标题 15px/600；正文 14px/1.6；微标签 12px 大写 tracking 0.08em。
- 圆角：卡片 16px、输入/按钮 12px、徽章 full。间距 4/8/12/16/24/32。
- 阴影：卡片 shadow-sm，悬浮 shadow-md，弹窗 shadow-xl；边框弱化。

## Shared Patterns & States
- PageHeader（微标签 + 标题 + 描述 + 操作）、StatCard（大号 mono 数字 + 大写标签）、SectionCard、StatusBadge、数据表（行 hover muted）、Tabs 子模块切换、Dialog 新建/详情。
- 状态：空列表显示安静提示；按钮 hover 加深，disabled 50% 透明；操作完成 toast 提示。
- 动效：仅 200ms 颜色过渡，无弹跳。
- 无障碍：控件≥36px，focus 2px ring（黄色 ring + 深色 offset），图标按钮加 aria-label。

## Media
运维操作界面，无需摄影图片；以图表（recharts）、拓扑示意和状态色块承载信息。
