# 研讨讲解稿 (Speaking Script)

## Slide 1 — Title / 开场与议程

🎙️ **EN**
Antoine, Florian, thanks a lot for making time, I'm really glad we get to do this. I'm Liu Liqiang, just call me Liqiang. I work with Professor Li Feilong at Guangdong University of Technology, and this is Lu Weijun, my senior labmate. I've got three parts today. First, the data we've already put together for China, both environment and species records. Second, whether our own machine can actually run the modelling pipeline. Short answer, it can. Third, and this is the part I most want to talk through with you, an extreme-climate dataset and what it could add to the species work. I'll go quick on the first two, they're basically settled, and slow down on the third. One thing first, my English isn't great, so please jump in anytime, and if you speak a bit slowly that helps me a lot.

🗣️ **中文**
亲爱的Antoine、Florian，谢谢抽时间，能一起聊这个我很开心。我是刘立强，叫我 Liqiang 就行，导师是广东工业大学的李飞龙教授。这位是我的师兄卢伟俊。本次讲三个部分。第一块是我们已经为中国整合好的数据，环境和物种记录都有。第二块是我们自己那台机器到底能不能跑通建模流程——简短回答：能。第三块，也是我最最近想探讨的，是一个极端气候数据集，以及它能给物种工作加什么。前两块我讲快一点，基本定了；第三块放慢。先说一句，我英语不太好，随时打断我，语速慢一点我更跟得上。

---

## Slide 2 — Environmental data overview / 环境数据总览

🎙️ **EN**
So, what do we actually have. On the left, one bar per variable family, and the length of the bar is just how many aligned 1 km layers sit in that family. Look at the long ones first: land use 540, climate 532, human pressure 237, soil 196, and the rest, hydrography, vegetation, distance, topography, adds up to 98. The big number on the right, 1,603, is the total. Of course we don't throw all of that at a model. We screen at the source-variable level first, and from there we let the model do its own learning.

🗣️ **中文**
先说我们手里到底有什么。左边这张条形图，一根条就是一族变量，条有多长就是这族里对齐好的 1 公里图层有多少。先看长的那几根——土地利用 540，气候 532，人为压力 237，土壤 196，剩下水文、植被、距离、地形加起来 98。右边那个大数字 1,603 就是总和。在SDM里应用时肯定会筛选源变量，模型也会去自己学习建模。

---

## Slide 3 — Climate / 气候（532 层）

🎙️ **EN**
Climate first. The map is just one representative climate layer sitting there, so you can see the coverage is national and the grain is 1 km. The real content is the column on the right. 532 layers, which breaks down into 28 present-day variables, plus future slices at 2030, 2055 and 2085, three SSPs, 1-2.6, 2-4.5 and 5-8.5, from one model, BCC-CSM2-MR, plus an ensemble mean. Put simply, those 28 present-day variables tell us where a species can live today, and three future years times three pathways decide how far ahead we can project.

🗣️ **中文**
气候先讲。这张图只是一个代表性气候图层放在那儿，覆盖是全国、分辨率是 1 公里。真正的内容在右边那一列：532 层，拆开是 28 个现状变量，加上 2030、2055、2085 三个未来切片，三条 SSP——1-2.6、2-4.5、5-8.5，来自一个具名模式 BCC-CSM2-MR，再加一个集合平均。说白了，现状那 28 个告诉我们物种今天能活在哪儿，三个未来年份乘三条路径决定我们能往哪儿预测。



---

## Slide 4 — Land use / 土地利用（540 层）

🎙️ **EN**
Land use, same layout as the last slide. The map is illustrative again, the 2020 land-cover baseline, and that green in the east is cropland. On the right, 540 layers: the 2020 baseline plus projections at 2030, 2050 and 2100, three SSPs, and at every time step we carry both class proportions and landscape metrics. If you remember one line from this slide, take the one at the bottom: 2030 is the only exact year that climate and land use share. Climate 2055 and 2085 have to be paired with land use 2050 and 2100, and there's no exact match there.

🗣️ **中文**
土地利用。地图还是示意用的，2020 年的土地覆被基线，东部那片绿是耕地。右边 540 层：2020 基线加上 2030、2050、2100 的预测，三条 SSP，而且每个时间点既有类别比例也有景观格局指标。这页如果只记一句话，请记底下那句：2030 是气候和土地利用唯一精确共享的年份。气候侧的 2055、2085 得配土地侧的 2050、2100，没有精确匹配。

---

## Slide 5 — Human pressure / 人为压力（237 层）

🎙️ **EN**
Human pressure. The map is human-footprint intensity on a warm colour ramp, and the pattern itself is the point: high across the east and south, basically zero over the Tibetan Plateau. That gradient matters, because it shows us where species records and human pressure actually sit on top of each other, and those places are both real ecological pressure and the worst sampling bias. On the right, 237 layers from three sources: footHII from 2001 to 2020, LandScan population 2000 to 2024, and SMOD urbanisation 1975 to 2030. And the line at the bottom is a rule I'd like you to sign off on, because it quietly changes results. If a record is dated 2008, we match it to the same year, or the closest earlier layer, from that record's own dataset, and we keep a small table of which year we used for which source. It sounds like paperwork, but that's what makes the whole matching reproducible.

🗣️ **中文**
人为压力。这张地图是人类足迹强度，暖色标，格局本身就是重点——东部和南部很高，青藏高原基本是零。这个梯度重要，因为它告诉我们物种记录和人为压力到底在哪里叠在一起，而那些地方既是真实的生态压力，也是采样偏差最大的地方。右边 237 层来自三个源：footHII 足迹指数 2001 到 2020，LandScan 人口 2000 到 2024，SMOD 城市化 1975 到 2030。底下那行是我想请你们认可的一条规则，因为它会悄悄改变结果：一条记录如果是 2008 年的，我们就把它匹配到它自己那个数据源里同年或最近的前一期图层，并且留一张小表记下每个源用了哪一年。听着像走流程，但正是这个让整套匹配可复现。

---

## Slide 6 — Soil and terrain / 土壤与地形（约 200 层）

🎙️ **EN**
Soil and terrain. One soil property, one terrain variable. Put the two side by side and it comes out right away: the spatial patterns are almost the same shape. 196 soil layers, spread over seven depths plus profile summaries, and terrain is elevation, slope, aspect, plus terrain ruggedness.

🗣️ **中文**
土壤和地形，一幅土壤属性，一幅地形变量。放在一起看，信息立刻就出来了：两者的空间格局几乎是同一个形状。196 个土壤图层，铺在七个深度加剖面汇总上；地形是高程、坡度、坡向，再加地形起伏度。

---

## Slide 7 — Vegetation and distance / 植被与距离（47 层）

🎙️ **EN**
Vegetation and distance, two maps again. The green one is vegetation, so NDVI and biomass, and the orange one is a distance layer. Have a look at the rings around the water bodies and the cities on the distance map, because those rings draw an analytical problem as a picture. On the right, 47 layers, 30 vegetation plus 17 distance. NDVI is 2020 to 2022, and the distances are to water, streams, roads and cities.

🗣️ **中文**
植被和距离，又是两幅图。绿色那幅是植被，也就是 NDVI 和生物量；橙色那幅是距离图层。请看距离图上围绕水体和城市的那些环带，那些环带把一个分析难题直接画成了一张图。右边 47 层——30 个植被图层加 17 个距离图层。NDVI 是 2020 到 2022 年，距离包括到水体、河流、道路和城市。

---

## Slide 8 — Hydrography / 水文（47 层）

🎙️ **EN**
Hydrography is the last environmental family. A static network variable like flow accumulation is near zero over most cells and only lights up along the channels, so those thin bright lines you see are the river network itself. On the right, 47 static layers: flow accumulation and stream order, river segments and direction, upstream and downstream distance, channel elevation and slope.

🗣️ **中文**
水文是环境这边的最后一族。汇流量这种静态网络描述变量在大多数格点接近零，只沿着河道发亮，所以你们看到的那些细而亮的线就是河网本身。右边 47 个静态图层：汇流累积和河序、河段和流向、上下游距离、河道高程和坡度。

---

## Slide 9 — Time coverage / 时间覆盖

🎙️ **EN**
This is a timeline, one row per dataset, and the way to read it is by the overlap, not by looking at any single bar. Top to bottom: occurrences 1991 to 2026, climate baseline 1991 to 2020, climate projections as three dots at 2030, 2055 and 2085, and land-use projections as three dots at 2030, 2050 and 2100. The 2030 on the right is the conclusion. Line the rows up, and 2030 is the one year where climate and land use meet cleanly.

🗣️ **中文**
这页是一条时间轴，每个数据集一行，读法是看重叠，不是单看某一根条。从上往下：物种记录 1991 到 2026，气候基准 1991 到 2020，气候预测是 2030、2055、2085 三个点，土地利用预测是 2030、2050、2100 三个点。右边那个 2030 就是结论——把各行对齐，只有 2030 是气候和土地利用干净交汇的那一年。

---

## Slide 10 — Occurrence coverage / 物种记录覆盖

🎙️ **EN**
Now over to the species side. Two maps side by side plus two pairs of numbers. On the left, record density for all taxa in dark blue, concentrated in the east and south. On the right, the freshwater-fish subset as sparse points. The contrast between a saturated map and a sparse one is itself the message. The numbers: all taxa gives us 11.08 million records over 44,583 species, and the fish subset is 13,394 records over 425 species. All taxa is our national canvas, good for richness and community turnover questions. The fish subset is our quality-controlled case study, small enough that one person can go through it record by record and check both the ecology and the data quality.

🗣️ **中文**
现在跨到物种这一侧。两幅地图并排加两组数字。左边是全类群的记录密度，深蓝色，集中在东部和南部；右边是淡水鱼子集，稀疏的点。一张饱和的图和一张稀疏的图之间的对比，本身就是信息。数字是这样：全类群 1,108 万条记录、44,583 个物种；鱼类子集 13,394 条、425 个物种。全类群是我们的全国画布，适合丰富度和群落更替这种问题；鱼类子集是质量可控的案例研究，小到一个人可以逐条去看它的生态和数据质量。

---

## Slide 11 — Time coverage in the records / 记录的时间覆盖

🎙️ **EN**
This slide is honestly about cost, what our year filter throws away. Each bar splits the fish records into what survives and what we lose, and the grey cap on top is records with no year at all, 9.1 percent of the whole. Compare the size of that cap, and the pre-1991 slice, between the two bars, because that comparison is the whole argument. The two numbers on the right say it plainly: 9.1 percent of records carry no year, and after dropping missing years and everything before 1991, 11,718 records are left. And the line at the bottom is simple: every time we filter, we report the loss in records and in species, both. Because the species list changes too, and the next slide shows by how much.

🗣️ **中文**
这页说白了是讲代价的——我们的年份筛选到底扔掉了什么。每根柱把鱼类记录拆成活下来的和损失掉的，顶上那层灰色盖子是完全没有年份的记录，占整体 9.1%。请比较两根柱上盖子的大小，以及 1991 年以前那一截，这个比较就是全部论证。右边两个数字把结果说得很白：9.1% 的记录没有年份；去掉缺年份和 1991 年以前的所有记录之后，剩 11,718 条。底下那行是：每做一次筛选，就同时报告记录数和物种数两笔损失。因为物种清单也会跟着变，下一页就是变了多少。

---

## Slide 12 — Species retained / 物种存活曲线

🎙️ **EN**
Two line panels here, all taxa on the left, freshwater fish on the right, and three curves in each panel, which is the detail I want you to notice. The x-axis is the minimum number of records we ask for per species, 10, 30, 50, 100, and the y-axis is how many species still make the cut. Blue is all records, orange is 1991 onward, purple is 2000 onward. All three drop steeply at the low thresholds and flatten out later, so the honest way to read it is the gap between blue and orange at whatever threshold we pick. The right side gives it at 30 records: all taxa drops from 19,311 to 11,628 species, and fish from 92 to 78. So the time filter on its own takes out about 40 percent of the modelable all-taxa species. Cleaning and time matching aren't housekeeping, they define our study set.

❓ **The final counts still wait on the full cleaning run, so this is the moment to decide:** which threshold would you standardise on?

🗣️ **中文**
这页是两个折线面板，左边全类群、右边淡水鱼，每个面板三条曲线，这个细节请注意。横轴是我们要求每个物种至少有多少条记录——10、30、50、100；纵轴是还有多少物种够格。蓝线是全部记录，橙线是 1991 年及以后，紫线是 2000 年及以后。三条线都在低阈值处陡降、之后变平，所以诚实的读法是在选定的那个阈值上，看蓝线和橙线之间的间距。右边给的是 30 条阈值上的结果：全类群从 19,311 掉到 11,628 个物种，鱼类从 92 掉到 78。换句话说，光是时间筛选就去掉了大约四成可建模的全类群物种。清洗和时间匹配不是打杂，它们直接定义了我们的研究集合。

❓ **最终数字还要等完整清洗流程跑完，所以：** 阈值你们会统一在哪个值？

---

## Slide 13 — Species data preparation / 物种数据准备

🎙️ **EN**
Text-only slide, two columns, and what I'm trying to get is that every loss in the pipeline traces back to exactly one step. The left column is cleaning before modelling: keep only records flagged PRESENT, year from 1991, drop records with no year, coordinate uncertainty at most 5 km, then a coordinate check and deduplication. The right column is time matching inside N-SDM: match each record to the previous time slice, five-year temporal thinning, pick the future scenario, plus a few sensitivity runs, no time matching, year from 2000, thinning of zero or ten years. The structural point is that cleaning and matching stay separate, so when a number drops we know which step dropped it.

🗣️ **中文**
这页是纯文字，两栏，我想做到的是让流程里每一笔损失都能归到唯一一步。左栏是建模之前的清洗：只留标为 PRESENT 的记录、年份从 1991 起、删掉没有年份的、坐标不确定度不超过 5 公里，然后坐标审查和去重。右栏是 N-SDM 里面的时间匹配：把每条记录匹配到前一个时间切片、做五年时间抽稀、选定未来情景，再加几组敏感性运行——不做时间匹配、年份从 2000 起、抽稀改成 0 年或 10 年。结构上的要点就是清洗和匹配分开，这样数字掉的时候我们知道是哪一步掉的。

---

## Slide 14 — Antoine's global summary / 全球汇总（背景）

🎙️ **EN**
Antoine, this is the table of global data you sent me, and I worked through the numbers roughly. On the left, a bar chart of retained entries per taxon group, so you can see straight away which groups dominate the whole global dataset. The block on the right is the retained global extent. The scale: 1.21 million species rows, 1.010 billion retained entries out of 2.856 billion source records, a 1990 to 2026 summary window, and about 100 GB for the full dataset. The most useful number for us is at the bottom, 408 of our 425 current fish names match exactly. My position is that we use this global set for taxonomy checking and range context, but before we pool a single record with ours, we compare GBIF keys, synonyms and cleaning rules. Borrowing context is fine, quietly merging data is not.

🗣️ **中文**
Antoine，这页是你发给我的全球数据的表，我大致推算了一下。左边是各分类组保留记录数的条形图，一眼能看出哪些组主导了整个全球数据集；右边那块是保留数据的全球范围。量级是这样：121 万物种行，28.56 亿源记录里保留了 10.10 亿条，汇总窗口 1990 到 2026，全量大约 100 GB。对我们最有操作性的数字在底下——我们 425 个当前鱼类名称里有 408 个精确匹配。我的定位是，这个全球集我们用来做分类核对和分布范围背景；但在把任何一条记录和我们自己的合并之前，先比较 GBIF key、同物异名和清洗规则。借背景可以，悄悄合数据不行。

---

## Slide 15 — SDM applications / SDM 应用与模型选项

🎙️ **EN**
Another text-only slide, two columns, laying out the options in front of us. The left column is the science: where the current suitable areas and biodiversity hotspots are, which environmental drivers matter most across species and regions, and how ranges and community composition change under future scenarios. Those three map onto three outputs, suitability, richness and turnover, plus range shifts and uncertainty across species, scenarios and models. The right column is the tooling: N-SDM for scalable multi-species modelling, with temporal matching and future projections, then compared against MaxEnt, GAM, random forest and boosted trees. The line at the bottom is the key constraint: every model uses the same records, the same predictor groups, the same background points and the same spatial cross-validation. Because I think the differences between models are part of the result. We report them openly instead of hiding them behind one chosen model.

🗣️ **中文**
又是一页纯文字，两栏，把我们面前的选项摆出来。左栏是科学问题：今天的适生区和生物多样性热点在哪里、哪些环境驱动在不同物种和区域里最重要、未来情景下分布和群落组成怎么变。这三个问题对应三个产出——适生性、丰富度、更替，再加上跨物种、跨情景、跨模型的分布位移和不确定性。右栏是工具：用 N-SDM 做可扩展的多物种建模、时间匹配和未来预测，然后和 MaxEnt、GAM、随机森林、提升树做对比。底下那句是关键约束——每个模型都用同一批记录、同一组变量、同一套背景点、同一种空间交叉验证。因为我认为模型之间的差异本身就是结果的一部分，我们要公开报告它，而不是藏在某一个选定的模型后面。

---

## Slide 16 — Local deployment / 本机部署

🎙️ **EN**
Deployment status, text only, and this slide exists to make one sentence true: computing is no longer our bottleneck. The left column is the machine, an Intel Xeon w7-3455, 24 cores and 48 threads, 128 GB of RAM, 2 TB NVMe plus 8 TB HDD, Windows 10 running WSL2 Ubuntu 24.04. The right column is what runs on it: N-SDM 2.0.2, R 4.3.x, a single-node Slurm 23.11.4 with 48 CPUs and RealMemory 60 GB, and no external cluster available to us. The line in the middle is something I learned the hard way, keep working data inside WSL ext4, because reading the same files through /mnt/e is much slower. That's the whole slide. Its job is to let you stop worrying about our infrastructure and start worrying about the science.

🗣️ **中文**
部署状态，纯文字。这页存在的目的就是让一句话成立：算力不再是我们的阻碍。左栏是机器——Intel Xeon w7-3455，24 核 48 线程，128 GB 内存，2 TB NVMe 加 8 TB 机械盘，Windows 10 上跑 WSL2 的 Ubuntu 24.04。右栏是上面跑的东西：N-SDM 2.0.2、R 4.3.x、单节点 Slurm 23.11.4，配 48 个 CPU、RealMemory 60 GB，而且我们没有外部集群可用。中间那行是我踩坑学到的——工作数据一定要放在 WSL 的 ext4 里，走 /mnt/e 读同样的文件慢得多。这页就这些，目的是让你们不用再替我们担心基础设施，可以直接担心科学。

---

## Slide 17 — Test run / 测试运行

🎙️ **EN**
This is the test run, and I'll read it as two columns, what we saw and what it actually proves. What we saw: 3.1 GB of input, about one hour, 3 to 4 GB peak RAM, 234 GeoTIFF outputs, no failed Slurm jobs, every stage from pre_A to sce_D finished, and five methods across three species formed the final nested ensembles. What it proves: deployment, scheduling and input-output all work end to end. What it doesn't prove is national runtime and memory. Three species on a subset is not a national run, and I don't want to be vague about that. So the next benchmark is written at the bottom, five to ten species with a mix of low and high record counts. This slide is also the hinge of my whole talk, because the first part ends here.

🗣️ **中文**
这是测试运行，我按两栏读：观测到了什么，以及它到底证明了什么。观测到的——3.1 GB 输入、大约一小时、峰值内存 3 到 4 GB、234 个 GeoTIFF 输出、没有失败的 Slurm 作业、pre_A 到 sce_D 每个阶段都跑完了，五种方法在三个物种上形成了最终的嵌套集成。它证明的是——部署、调度、输入输出端到端都通。它没证明的是全国尺度要花多少时间和内存：三个物种的子集不是全国运行，这一点我不想含糊。所以下一个基准我明确写在底下，挑 5 到 10 个记录量高低不同的物种再跑一次。这页也是我整个汇报的枢纽，因为第一部分到这里就完成了。

---

## Slide 18 — Bridge to climate extremes / 过渡页

> 这页是转折，语速放慢，把"我想加一件事"讲清楚。

🎙️ **EN**
This is the bridge slide, and this is where I ask you to let me widen the project. The left column sums up what's settled in three lines: 1,603 aligned 1 km environmental layers, screened into interpretable variable groups; occurrence records cleaned and time-filtered to 1991 onward; and N-SDM deployed locally with the three-species smoke test passed. Environment, records and computing are all ready, and the first part of the deck ends here. The right column is the question I want to add, in three parts. How have climate extremes changed across China since 1950? Where are extremes strongest today, and where did they intensify fastest? And can annual extremes explain species distributions beyond long-term mean climate? What we use to answer them is the complete ERA5-EX collection, 1950 to 2025. The slides after this go in three steps, the dataset, then which years were extreme, then those years on a map.

🗣️ **中文**
这是过渡页，也是我请你们允许我把项目做宽的地方。左栏用三句话概括已经定下来的事：1,603 层对齐好的 1 公里环境图层，已经归入可解释的变量组；物种记录清洗完、时间筛到 1991 年以后；N-SDM 在本机装好，三物种的冒烟测试通过。环境、记录、算力都齐了，第一部分到这里结束。右栏是我想新加的问题，三条：1950 年以来中国的极端气候怎么变；今天极端最强的地方在哪里、哪里增强得最快；逐年极端能不能在长期平均气候之外解释物种分布。我们用来回答这些的是完整的 ERA5-EX 数据集，1950 到 2025。后面的片子就三步走——先讲数据集，再讲哪些年份是极端的，然后把极端年份放到地图上。

---

## Slide 19 — ERA5-EX dataset / ERA5-EX 数据集

🎙️ **EN**
Before any result, the dataset, and I'm putting its flaws on the same slide on purpose. ERA5-EX is a global 0.1-degree annual collection from 1950 to 2025 with 34 indices: 26 standard temperature, rainfall and wet-dry indices, plus 8 compound indices that combine temperature and rainfall on the same day. The bar chart on the left counts indices per family, temperature duration 2, wet and dry spells 5, temperature intensity 5, precipitation intensity 6, temperature frequency 8, and compound events 8 in orange. So compound events are first-class here, not an afterthought. The right side gives the total, about 5.24 GiB. Then the three caveats I insist on saying out loud. R95p and R99p stop at 2024. Twenty-five files have no units attribute, so we rebuilt the units from the index definitions. And the percentile reference period behind several indices simply isn't documented anywhere. Because of those, every number after this slide was re-checked against the raw annual series, and one index is left out of my conclusions.

🗣️ **中文**
在任何结果之前，先讲数据集，而且我刻意把它的缺陷一起讲。ERA5-EX 是全球 0.1 度的年度数据集，1950 到 2025，34 个指标：26 个常规的温度、降水、干湿指标，加 8 个把温度和降水在同一天组合起来的复合指标。左边那张条形图是按族数指标个数——温度持续 2 个、干湿过程 5 个、温度强度 5 个、降水强度 6 个、温度频率 8 个，复合事件 8 个是橙色的。所以复合事件在这个数据集里是一等公民，不是事后补的。右边给总量，一共约 5.24 GiB。然后是我坚持要当面说的三点保留：R95p 和 R99p 只到 2024 年；25 个文件没有单位属性，单位是我们按指标定义重建的；好几个百分位指标背后的百分位参考期，元数据里根本没记录。正因为这几点，这页之后每一个数字都跟原始年度序列重新核对过，也有一个指标被我排除在结论之外。

---

## Slide 20 — Which years were most extreme / 哪些年份最极端

🎙️ **EN**
This slide answers a very simple question objectively, index by index: which years were actually extreme. On the left, one bar per year, the China mean of dry-hot days, all 76 years drawn out. The four dark red bars are 2022 to 2025, and they're the highest four in the entire series, so this recent record isn't one lucky year. On the right, a dot plot, one row per index, and the dot sits at the year of that index's 76-year national maximum, coloured by family. I want to read the colour split out loud, because it's the cleanest result in this whole talk. Every heat and compound index sets its record in 2010, 2022 or 2024, while every rainfall index sets its record in 1954, 1956, 1964 or 1998, decades ago. So heat extremes are breaking records right now, and rainfall intensity extremes aren't. One honest caveat, TX90p isn't in the right panel, because its 2025 national mean jumps from 25.0 to 75.5 percent, which isn't credible, so I don't build anything on it.

🗣️ **中文**
这页客观回答一个很简单的问题：到底哪些年份是极端的，逐指标看。左边那张图，一根柱是一年，画的是全国平均的干热日数，76 年全画出来；深红色那四根是 2022 到 2025，它们是整条序列里最高的四根，所以近期这个纪录不是某一年运气好。右边是点图，每个指标一行，点落在这个指标 76 年里全国最大值出现的那一年，按族着色。我想把这个颜色分界念出来，因为它是整场里最干净的结果：所有高温和复合指标的纪录年都落在 2010、2022 或 2024，而所有降水指标的纪录年落在 1954、1956、1964 或 1998，几十年前。也就是说，高温极端正在刷新纪录，降水强度极端没有。一个诚实的保留：TX90p 没有进右边这张图，因为它 2025 年的全国均值从 25.0% 跳到 75.5%，不可信，所以我不基于它做任何结论。

---

## Slide 21 — One map, four years / 一张地图四个年份

🎙️ **EN**
Same variable, four years, one shared colour bar. This slide is four small copies of the identical map, 1976, the lowest year in the series, then 1992, 2008, and 2024, the highest. All four read off that single 0 to 50 day scale on the right, and that matters, because nothing is rescaled between panels. So the brightening you see from left to right is real change in the data, not a colour-bar trick. The panel titles carry the China means, 13.1, 15.7, 23.6 and 31.4 days, so the big number on top, plus 18.3 days, is just 2024 minus 1976. Walking through the geography, the north and the east brighten first, and by 2024 the dry-hot belt covers most of eastern China. If you ask why I built the whole map section this way, that's the answer. One shared scale is the only honest way to put one year and several years side by side.

🗣️ **中文**
同一个变量、四个年份、一根共用的色标。这页是同一张地图的四幅小拷贝——1976 是序列最低年，然后 1992、2008，2024 是最高年。四幅全部读右边那一根 0 到 50 天的色标，这一点很重要，因为面板之间没有任何重缩放，所以你们看到的从左到右越来越亮，是数据的真实变化，不是色标的把戏。面板标题给出各自的全国均值——13.1、15.7、23.6、31.4 天，所以上面那个大数字 +18.3 天就是 2024 减 1976。走一遍地理：北方和东部最先变亮，到 2024 年干热带已经覆盖中国东部大部分。如果你们问我为什么整段地图都这么做，答案就是这句——共用一个色标，是把一个年份和几个年份并排比较的唯一诚实方式。

---

## Slide 22 — 2024 on four measures / 2024 年的四个维度

🎙️ **EN**
2024 wasn't extreme on just one variable, and this slide shows it with a two-by-two anomaly grid. All four panels are 2024 minus the 1951 to 1980 mean, for dry-hot days, tropical nights, summer days and wet-hot days. They share one diverging colour bar, blue negative, orange positive, so the panels compare directly. Each panel title carries its China-mean anomaly, plus 15.3, plus 12.6, plus 15.8 and plus 8.0 days, which is where the plus 8 to plus 16 on the left comes from. And one number really matters here, the dry-hot anomaly is positive over 99.2 percent of the mapped area. In plain words, in 2024 record heat and record dry-hot stress showed up almost everywhere in the country at the same time, while the night-time and summer-day signals are strong but more regional. If anyone asks me whether 2024 was genuinely exceptional, this is the slide I go to.

🗣️ **中文**
2024 年不是只在一个变量上极端，这页用一个 2 乘 2 的距平网格来证明。四幅图都是 2024 年减 1951 到 1980 年的均值，变量分别是干热日、热带夜 TR、夏季日 SU、湿热日。四幅共用一根发散色标，蓝色是负、橙色是正，所以面板之间可以直接比较。每幅的全国均值距平写在标题上——+15.3、+12.6、+15.8、+8.0 天，所以左边那个 +8 到 +16 就是这个区间。还有一个数字很关键：干热日的距平在 99.2% 的制图面积上都是正的。用大白话说，2024 年创纪录的高温和创纪录的干热压力几乎在全国同时出现，而夜间和夏季日的信号虽然强，但更区域化。如果有人问我 2024 年是不是真的异常，我就拿这一页回答。

---

## Slide 23 — Where each cell set its record / 格点纪录年

🎙️ **EN**
This slide asks a different question from the national record. For every single 0.1-degree cell, which year did that cell set its own dry-hot maximum? The map colours each cell by its record year on a time ramp, pale for 1950 and dark for 2025, so a dark country means recent records, and the bars underneath give the share of land area per record year, where you can see the clear pile-up at the end. The numbers: 63.2 percent of the mapped area set its record in 2016 or later, 86.5 percent since 2000, and the area-weighted mean record year is 2012. Two method notes in case you ask, cells with no year-to-year variation are excluded, and where years tie we keep the earliest, so this map is conservative rather than inflated.

❓ **The reading I care about:** for most of China, the worst dry-hot year a local population has lived through is inside the last decade, and that's exactly the window our dated occurrence records cover. Is that overlap where we should point the species analysis?

🗣️ **中文**
这页问的是一个跟全国纪录不一样的问题：对每一个 0.1 度格点，它自己的干热最大值是在哪一年创下的。地图按纪录年给每个格点着色，用时间色标——1950 年浅、2025 年深，所以整个国家偏深就意味着纪录偏新；下面那排柱子是每个纪录年占陆地面积的份额，能看到末端明显堆积。数字：63.2% 的制图面积在 2016 年或之后创下自己的纪录，86.5% 在 2000 年或之后，面积加权的平均纪录年是 2012 年。两点方法说明，以防你们追问——没有年际变化的格点被排除了；年份并列时保留最早的那一年，所以这张图是偏保守的，不是夸大的。

❓ **我在意的解释是：** 对中国大部分地区来说，当地种群经历过的最差干热年就在最近十年里，而这恰好是我们带年份的物种记录覆盖的窗口。这个重叠是不是我们物种分析该指的地方？

---

## Slide 24 — Closing: three questions ❓❓❓ / 收尾：三个问题

> 这页是研讨的重头戏，慢一点、留白多一点，把话真正交给对方。

🎙️ **EN**
Last slide, and it ties the extremes back to the species work, because that's the point of the second half. The left column is what the extremes show: heat intensified in every dimension, peaks, warm nights and long warm spells; compound events shifted toward dry-hot and warm day-and-night; and extreme rainfall split into opposite regional signals. So the two lines in the middle are what I really want to stress, national means hide the spatial contrast, and what drives species responses is local exposure, not one national number. The concrete next step is at the bottom, match dated occurrences to local extreme-exposure windows, which the maps in this half now make possible. And here are the three questions I'd like us to rank together.

**Question 1 — What do annual extremes actually add?** Can year-to-year extreme exposure explain distributions beyond long-term mean climate? If the answer is no, the whole second half becomes context rather than a predictor set.

**Question 2 — Which dimension matters most?** Intensity, duration, or compound events? I kept several heat measures on purpose, but I don't want to carry eight correlated extremes into a model if two honest ones do the job.

**Question 3 — Where do we point the analysis?** Range edges and turnover should be strongest where exposure changed fastest, which is the north and the east. Do we focus there, or keep it national and let the model find it?

🗣️ **中文**
最后一页，把极端气候拉回物种工作，因为这才是后半部分的意义。左栏是极端气候告诉我们的：高温在每个维度都增强了，峰值、暖夜、长暖期都是；复合事件向干热和昼夜同暖转变；极端降水分裂成方向相反的区域信号。所以中间那两句是我真正想强调的——全国均值会把空间反差抹掉，真正驱动物种响应的是当地的暴露，不是一个全国数字。具体的下一步写在底下：把带年份的物种记录匹配到当地的极端暴露窗口，这半场的地图现在让这件事变得可做了。下面是我想请你们一起排序的三个问题。

**问题一 —— 逐年极端到底加了什么？** 逐年极端暴露能不能在长期平均气候之外解释分布？如果答案是不能，整个后半部分就变成背景而不是预测变量集。

**问题二 —— 哪个维度最重要？** 强度、持续，还是复合事件？我是故意保留多个高温指标的，但如果两个老实的指标就够用，我也不想把八个相关的极端变量都塞进模型。

**问题三 —— 分析往哪儿指？** 分布边缘和群落更替应该在暴露变化最快的地方最强，也就是北方和东部。我们是聚焦那里，还是保持全国尺度、让模型自己去找？

---

> **收尾建议 (spoken)**：
> EN: "That's the whole tour, data, deployment, then extremes. I'm really keen to hear where you'd push back, and I'm sure Feilong will have plenty to add. Thanks again for doing this."
> 中文："整体就是这些——数据、部署，然后是极端气候。特别想听你们会在哪些地方提出不同意见，Feilong 老师肯定也有很多要补充的。再次感谢你们今天的时间。"

---

## 附：数字从哪来 / Appendix: where the numbers come from

讲稿里所有数字都可追溯，不是口头估计；会后要核对，从这里入手最快。
Every number in this talk is traceable; these are the fastest entry points for checking one afterwards.

- 环境库清点与时间覆盖 / environment inventory and time coverage: `N-SDM/00_docs/variable_dictionary.csv`, `Meeting20260910/scripts/analyze_and_plot.R`
- 物种清洗与存活 / species cleaning and survival: `MeetingSpecies/tables/key_results.txt`, `MeetingSpecies/tables/species_sample_survival.csv`, `N-SDM/species_prep/docs/species_prep_decision.md`
- 全球汇总背景 / global summary context: `MeetingSpecies/species_summary_1990_2026.csv`
- 部署与测试运行 / deployment and test run: `CHnsdm/Reply_to_Antoine_Computing_Environment.md`
- ERA5-EX 数据集与审计 / dataset and audit: ERA5-EX (doi 10.6084/m9.figshare.31812172), `Meeting20260910/extremes_full/era5ex_audit.md`, `era5ex_inventory.csv`
- 纪录年与极端年份 / record years and extreme years: `record_years_fig16.csv`, `china_annual_means_34_indices.csv`, `extreme_year_map_stats.csv`（均在 `Meeting20260910/extremes_full/`），制图脚本在 `Meeting20260910/scripts/`
