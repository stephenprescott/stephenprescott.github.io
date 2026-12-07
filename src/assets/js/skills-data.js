/* Skills map data for /resume/ (skills, tools, companies and the links between them). */
window.SKDATA = {
  rings: ['Hard skills', 'Tools', 'Soft skills'],
  sectors: [
    { id: 'de', name: 'Data engineering' },
    { id: 'bi', name: 'BI & analytics' },
    { id: 'ops', name: 'Operations' },
    { id: 'ai', name: 'AI & research' }
  ],
  hard: [
    { id: 'model', label: 'Modeling', full: 'Semantic & dimensional modeling', sec: 'de' },
    { id: 'pipe', label: 'Pipelines', full: 'Data pipelines & ingestion', sec: 'de' },
    { id: 'quality', label: 'Data quality', full: 'Data quality, curation & code review', sec: 'de' },
    { id: 'docs', label: 'Requirements', full: 'Requirements & documentation', sec: 'de' },
    { id: 'reg', label: 'Regulatory', full: 'Regulatory reporting', sec: 'bi' },
    { id: 'kpi', label: 'KPI design', full: 'KPI design & lineage', sec: 'bi' },
    { id: 'dash', label: 'Dashboards', full: 'Dashboards & report automation', sec: 'bi' },
    { id: 'catalog', label: 'Report cleanup', full: 'Report catalog audit & migration', sec: 'bi' },
    { id: 'forecast', label: 'Forecasting', full: 'Statistical forecasting', sec: 'bi' },
    { id: 'lean', label: 'Lean ops', full: 'Lean inventory, warehouse & process design', sec: 'ops' },
    { id: 'ai', label: 'AI builds', full: 'AI agents & AI-directed builds', sec: 'ai' },
    { id: 'research', label: 'Research', full: 'Evidence-checked research', sec: 'ai' }
  ],
  tools: [
    { id: 'powerbi', label: 'Power BI', full: 'Power BI (Desktop, Service)', sec: 'bi' },
    { id: 'sql', label: 'SQL', full: 'SQL (SQL Server, SAP HANA, Redshift, Spark SQL)', sec: 'de' },
    { id: 'databricks', label: 'Databricks', full: 'Databricks (notebooks, Delta Lake, PySpark)', sec: 'de' },
    { id: 'python', label: 'Python', full: 'Python (pandas, numpy, SARIMAX)', sec: 'de' },
    { id: 'dbt', label: 'dbt', full: 'dbt Cloud', sec: 'de' },
    { id: 'github', label: 'GitHub', full: 'GitHub (pull requests, code review)', sec: 'de' },
    { id: 'azdo', label: 'Azure DevOps', full: 'Azure DevOps', sec: 'de' },
    { id: 'confluence', label: 'Confluence', full: 'Confluence', sec: 'de' },
    { id: 'excel', label: 'Excel & VBA', full: 'Excel (Power Query, Power Pivot, VBA)', sec: 'bi' },
    { id: 'tableau', label: 'Tableau', full: 'Tableau', sec: 'bi' },
    { id: 'sigma', label: 'Sigma', full: 'Sigma Computing', sec: 'bi' },
    { id: 'salesforce', label: 'Salesforce', full: 'Salesforce (objects, reports, dashboards)', sec: 'bi' },
    { id: 'powerplat', label: 'Power Platform', full: 'Power Automate & Power Apps', sec: 'bi' },
    { id: 'sap', label: 'SAP & scanners', full: 'SAP, MRP systems & barcode scanning', sec: 'ops' },
    { id: 'copilot', label: 'Copilot Studio', full: 'Microsoft Copilot Studio & Copilot', sec: 'ai' },
    { id: 'claude', label: 'Claude Code', full: 'Claude Code (sessions & helper agents)', sec: 'ai' },
    { id: 'taskx', label: 'Task Execution', full: 'Task Execution (sprint board)', sec: 'ai', site: 1 },
    { id: 'calx', label: 'Calendar Execution', full: 'Calendar Execution (time-block planner)', sec: 'ai', site: 1 },
    { id: 'first', label: 'First Light', full: 'First Light (morning log)', sec: 'ai', site: 1 },
    { id: 'last', label: 'Last Light', full: 'Last Light (end-of-day log)', sec: 'ai', site: 1 }
  ],
  soft: [
    { id: 'mentor', label: 'Mentoring & training', sec: 'bi' },
    { id: 'stake', label: 'Stakeholder alignment', sec: 'bi' },
    { id: 'lead', label: 'Leading without authority', sec: 'de' },
    { id: 'people', label: 'People leadership', sec: 'ops' },
    { id: 'change', label: 'Change management', sec: 'ops' },
    { id: 'vendor', label: 'Vendor & partner work', sec: 'ops' },
    { id: 'plain', label: 'Plain-language explaining', sec: 'ai' },
    { id: 'own', label: 'Ownership & initiative', sec: 'ai' }
  ],
  links: [
    ['quality','slack','s'], ['lean','crystal','s'], ['forecast','crystal','s'], ['ai','threejs','s'], ['ai','nodejs','s'], ['ai','ghpages','s'], ['research','eleventy','s'], ['model','jira','r'], ['docs','jira','r'], ['reg','jira','r'], ['mentor','jira','r'], ['lead','jira','r'], ['plain','jira','r'], ['own','jira','r'], ['model','slack','r'], ['docs','slack','r'], ['reg','slack','r'], ['mentor','slack','r'], ['lead','slack','r'], ['plain','slack','r'], ['own','slack','r'], ['model','fabric','r'], ['pipe','fabric','r'], ['quality','fabric','r'], ['docs','fabric','r'], ['reg','fabric','r'], ['kpi','fabric','r'], ['dash','fabric','r'], ['catalog','fabric','r'], ['forecast','fabric','r'], ['ai','fabric','r'], ['mentor','fabric','r'], ['stake','fabric','r'], ['lead','fabric','r'], ['vendor','fabric','r'], ['own','fabric','r'], ['model','crma','r'], ['pipe','crma','r'], ['quality','crma','r'], ['docs','crma','r'], ['reg','crma','r'], ['kpi','crma','r'], ['dash','crma','r'], ['catalog','crma','r'], ['forecast','crma','r'], ['ai','crma','r'], ['mentor','crma','r'], ['stake','crma','r'], ['lead','crma','r'], ['vendor','crma','r'], ['own','crma','r'], ['model','soql','r'], ['pipe','soql','r'], ['quality','soql','r'], ['docs','soql','r'], ['reg','soql','r'], ['kpi','soql','r'], ['dash','soql','r'], ['catalog','soql','r'], ['forecast','soql','r'], ['ai','soql','r'], ['mentor','soql','r'], ['stake','soql','r'], ['lead','soql','r'], ['vendor','soql','r'], ['own','soql','r'], ['model','sfflows','r'], ['pipe','sfflows','r'], ['quality','sfflows','r'], ['docs','sfflows','r'], ['reg','sfflows','r'], ['kpi','sfflows','r'], ['dash','sfflows','r'], ['catalog','sfflows','r'], ['forecast','sfflows','r'], ['ai','sfflows','r'], ['mentor','sfflows','r'], ['stake','sfflows','r'], ['lead','sfflows','r'], ['vendor','sfflows','r'], ['own','sfflows','r'], ['model','minitab','r'], ['pipe','minitab','r'], ['quality','minitab','r'], ['docs','minitab','r'], ['reg','minitab','r'], ['kpi','minitab','r'], ['dash','minitab','r'], ['catalog','minitab','r'], ['forecast','minitab','r'], ['ai','minitab','r'], ['mentor','minitab','r'], ['stake','minitab','r'], ['lead','minitab','r'], ['vendor','minitab','r'], ['own','minitab','r'], ['kpi','powerapps','r'], ['dash','powerapps','r'], ['stake','powerapps','r'], ['lead','powerapps','r'], ['change','powerapps','r'], ['docs','mrp','r'], ['lean','mrp','r'], ['mentor','mrp','r'],
    ['pipe', 'cosmos', 's'], ['pipe', 'boomi', 's'], ['pipe', 'snowflake', 's'], ['pipe', 'motus', 's'], ['pipe', 'nice', 's'],
    ['model', 'sqlserver', 's'], ['model', 'netsuite', 's'], ['model', 'filemaker', 's'], ['model', 'brightree', 's'],
    ['model', 'ukg', 's'], ['model', 'motus', 's'], ['model', 'nice', 's'],
    ['dash', 'netsuite', 's'], ['dash', 'filemaker', 's'],
    ['catalog', 'pbirs', 's'], ['ai', 'sharepoint', 's'],
    ['dash', 'redshift', 's'], ['quality', 'redshift', 's'], ['dash', 'dbt', 's'],
    ['model', 'hana', 's'], ['model', 'deltalake', 's'], ['pipe', 'deltalake', 's'], ['reg', 'deltalake', 's'],
    ['model', 'sparksql', 's'], ['pipe', 'sparksql', 's'], ['reg', 'sparksql', 's'],
    ['model', 'pyspark', 's'], ['pipe', 'pyspark', 's'], ['reg', 'pyspark', 's'],
    ['dash', 'powerpoint', 's'], ['lean', 'scanners', 's'], ['dash', 'batch', 's'],
    ['boomi', 'own', 's'], ['snowflake', 'own', 's'], ['hana', 'stake', 's'], ['hana', 'own', 's'],
    ['tableau', 'stake', 's'], ['excel', 'own', 's'], ['batch', 'own', 's'],
    ['model', 'powerbi', 's'], ['model', 'sql', 's'], ['model', 'databricks', 's'],
    ['pipe', 'databricks', 's'], ['pipe', 'python', 's'],
    ['quality', 'sql', 's'], ['quality', 'dbt', 's'], ['quality', 'github', 's'],
    ['docs', 'confluence', 's'], ['docs', 'azdo', 's'], ['docs', 'excel', 's'],
    ['reg', 'databricks', 's'], ['reg', 'sql', 's'], ['reg', 'excel', 's'], ['reg', 'powerbi', 's'],
    ['kpi', 'excel', 's'], ['kpi', 'sql', 's'], ['kpi', 'powerbi', 'r'], ['kpi', 'tableau', 'r'],
    ['dash', 'powerbi', 's'], ['dash', 'tableau', 's'], ['dash', 'sigma', 's'], ['dash', 'excel', 's'], ['dash', 'powerplat', 's'], ['dash', 'salesforce', 's'],
    ['catalog', 'powerbi', 's'],
    ['forecast', 'python', 's'], ['forecast', 'powerbi', 's'], ['forecast', 'excel', 's'],
    ['lean', 'sap', 's'], ['lean', 'excel', 's'],
    ['ai', 'copilot', 's'], ['ai', 'claude', 's'], ['ai', 'python', 'r'],
    ['research', 'claude', 's'],
    ['ai', 'taskx', 's'], ['research', 'taskx', 's'],
    ['ai', 'calx', 's'], ['research', 'calx', 's'],
    ['research', 'first', 's'], ['research', 'last', 's'],
    ['powerbi', 'mentor', 's'], ['powerbi', 'change', 's'], ['powerbi', 'stake', 'r'], ['powerbi', 'plain', 'r'],
    ['tableau', 'change', 's'],
    ['copilot', 'mentor', 's'], ['copilot', 'own', 's'],
    ['github', 'plain', 's'],
    ['dbt', 'own', 's'],
    ['azdo', 'lead', 's'],
    ['databricks', 'lead', 's'],
    ['sql', 'lead', 's'],
    ['python', 'vendor', 'r'],
    ['excel', 'vendor', 's'],
    ['confluence', 'own', 's'],
    ['sap', 'mentor', 's'], ['sap', 'change', 's'], ['sap', 'people', 's'],
    ['salesforce', 'own', 's'],
    ['sigma', 'stake', 's'],
    ['powerplat', 'stake', 'r'],
    ['claude', 'own', 's'], ['claude', 'plain', 's']
  ],
  ev: {
   "cosmos": [
    {
     "org": "Tactile Medical",
     "text": "Worked with the patient device data source that fed the medallion pipeline."
    }
   ],
   "boomi": [
    {
     "org": "Tactile Medical",
     "text": "Picked up Boomi on the job and used its visual connectors for vendor ingestion."
    }
   ],
   "snowflake": [
    {
     "org": "Tactile Medical",
     "text": "Learned Snowflake independently and ran scheduled Python ingestion for vendor feeds on it after Databricks."
    }
   ],
   "motus": [
    {
     "org": "Tactile Medical",
     "text": "Built nightly incremental REST API loads with token auth, timed to when the vendor's data was ready."
    }
   ],
   "nice": [
    {
     "org": "Tactile Medical",
     "text": "Loaded data nightly through incremental REST API calls, which gave managers their productivity data."
    }
   ],
   "ukg": [
    {
     "org": "Tactile Medical",
     "text": "Worked with UKG data alongside the gold-layer source builds."
    }
   ],
   "sqlserver": [
    {
     "org": "Tactile Medical",
     "text": "Built the gold layer in SQL Server, 8 to 60 tables per source, mostly as SCD Type 2."
    }
   ],
   "netsuite": [
    {
     "org": "Tactile Medical",
     "text": "Delivered the NetSuite gold-layer source behind the order operations display, refreshed every 15 minutes."
    }
   ],
   "filemaker": [
    {
     "org": "Tactile Medical",
     "text": "Created the FileMaker gold-layer source that fed the 15-minute order operations display."
    }
   ],
   "brightree": [
    {
     "org": "Tactile Medical",
     "text": "Built the Brightree gold-layer source, a data set that no one owned."
    }
   ],
   "fabric": [
    {
     "org": "Tactile Medical",
     "text": "Recommended Microsoft Fabric as the first step off the old data storage; leadership approved it, fully in place May 2025."
    }
   ],
   "minitab": [
    {
     "org": "Tactile Medical",
     "text": "Ran regression analysis for commercial operations early in the role."
    }
   ],
   "pbirs": [
    {
     "org": "Tactile Medical",
     "text": "Audited the 600+ report catalog, built a weekly usage report and carried out the server's retirement."
    }
   ],
   "crma": [
    {
     "org": "Tactile Medical",
     "text": "Led the CRM Analytics rollout as the sole Salesforce data resource."
    }
   ],
   "soql": [
    {
     "org": "Tactile Medical",
     "text": "Wrote SOQL queries as part of Salesforce development on custom fields and objects."
    }
   ],
   "sfflows": [
    {
     "org": "Tactile Medical",
     "text": "Built Salesforce Flows along with custom fields and objects."
    }
   ],
   "sharepoint": [
    {
     "org": "Tactile Medical",
     "text": "Used team SharePoint content to ground the four Copilot Studio agents."
    },
    {
     "org": "Caterpillar",
     "text": "Stored defect photos in SharePoint, where a Flow routed them automatically."
    }
   ],
   "jira": [
    {
     "org": "Bright Health",
     "text": "Tracked the team's work in Jira from 2021 to 2022."
    }
   ],
   "slack": [
    {
     "org": "Bright Health",
     "text": "Relied on Slack for day-to-day communication with the team."
    },
    {
     "org": "Mynd",
     "text": "Got GitHub pull-request alerts in Slack for code review."
    }
   ],
   "redshift": [
    {
     "org": "Mynd",
     "text": "Built Sigma dashboards on dbt models in Redshift and checked row counts against the source."
    }
   ],
   "hana": [
    {
     "org": "Caterpillar",
     "text": "Secured SAP HANA access through the corporate data team and built the reusable SQL datasets behind the first BI dashboards."
    }
   ],
   "deltalake": [
    {
     "org": "Bright Health",
     "text": "Turned raw data into report-ready compliance datasets with data models and ETL on Delta Lake."
    }
   ],
   "sparksql": [
    {
     "org": "Bright Health",
     "text": "Used Spark SQL as the primary language for the compliance data models and ETL."
    }
   ],
   "powerpoint": [
    {
     "org": "Delta Air Lines",
     "text": "Automated the monthly management deck with VBA, so the manager only had to add commentary."
    },
    {
     "org": "Caterpillar",
     "text": "Automated PowerPoint report decks at the plant with Power BI and Flow."
    }
   ],
   "crystal": [
    {
     "org": "Delta Air Lines",
     "text": "Ran existing Crystal Reports to pull parts usage and pick rates for slotting and the forecast, then exported them to Excel."
    }
   ],
   "scanners": [
    {
     "org": "Caterpillar (Joliet)",
     "text": "Barcode-scan ordering cut a half-day paper task to 30 minutes or less."
    },
    {
     "org": "Kalmar",
     "text": "Designed the barcode scheme and labels, then selected and bought the scanners."
    }
   ],
   "mrp": [
    {
     "org": "Caterpillar (Joliet)",
     "text": "Worked daily with parts and inventory data as an MRP superuser."
    }
   ],
   "threejs": [
    {
     "org": "Data Central",
     "text": "Directed Claude to build the three 3D films on one shared Three.js engine."
    }
   ],
   "nodejs": [
    {
     "org": "Data Central",
     "text": "Directed Claude in writing the build scripts for each act of the films."
    }
   ],
   "ghpages": [
    {
     "org": "Data Central",
     "text": "Published the films on GitHub Pages, with no push made without sign-off."
    }
   ],
   "eleventy": [
    {
     "org": "Data Central",
     "text": "Ran the case-study pages and their source checks on an Eleventy site."
    }
   ],
   "powerapps": [
    {
     "org": "Caterpillar",
     "text": "Built a Power Apps camera app that attaches photos to defects, with Flow sending them to SharePoint."
    }
   ],
   "batch": [
    {
     "org": "Caterpillar",
     "text": "Wrote the batch script that kept 50+ wall displays refreshing."
    }
   ],
   "model": [
    {
     "org": "Tactile Medical",
     "text": "Developed 15+ Power BI semantic models for six business units on star-schema gold tables in SQL Server."
    },
    {
     "org": "Bright Health",
     "text": "Built one modeled table per regulatory report on raw Delta Lake data."
    }
   ],
   "pipe": [
    {
     "org": "Tactile Medical",
     "text": "Created nightly incremental REST API loads from NICE CXone and Motus through bronze, silver and gold, with failure alerts."
    },
    {
     "org": "Tactile Medical",
     "text": "Ingested vendor feeds with scheduled Python scripts in Databricks."
    }
   ],
   "quality": [
    {
     "org": "Mynd",
     "text": "Reviewed dbt pull requests in GitHub, catching wrong joins and missing filters before production; review became most of the job."
    },
    {
     "org": "Mynd",
     "text": "Parsed raw JSON into clean SQL datasets for engineers to build dbt models from."
    },
    {
     "org": "Tactile Medical",
     "text": "Caught nearly all duplicates, date-format and ID mismatches in the gold build, and every gold table had peer-reviewed sign-off."
    }
   ],
   "docs": [
    {
     "org": "Tactile Medical",
     "text": "Designed the requirements document every analytics project had to use, and wrote source-to-target mappings with SQL examples."
    },
    {
     "org": "Bright Health",
     "text": "Wrote a step-by-step Confluence runbook for each compliance report so someone else could run it."
    },
    {
     "org": "Caterpillar (Joliet)",
     "text": "Wrote material handling and ordering SOPs for new assembly cells."
    }
   ],
   "reg": [
    {
     "org": "Bright Health",
     "text": "Built Commercial MLR, Part C, Part D and MCAS reporting from scratch, for up to 17 states; every submission was accepted."
    },
    {
     "org": "Tactile Medical",
     "text": "Worked under HIPAA rules every day, with PHI masked in the silver layer."
    }
   ],
   "kpi": [
    {
     "org": "Caterpillar",
     "text": "Rebuilt 48+ KPIs to corporate standard formulas and traced each one to its source with Excel data maps."
    },
    {
     "org": "Tactile Medical",
     "text": "Pushed a cross-department dispute over referral counts until leadership settled on one definition."
    }
   ],
   "dash": [
    {
     "org": "Caterpillar",
     "text": "Set up 50+ wall displays across the plant, with assembly screens refreshing every 5 minutes or less."
    },
    {
     "org": "Tactile Medical",
     "text": "Automated the CEO's nightly PDF with Power Automate and built order dashboards on 5- and 15-minute refresh."
    },
    {
     "org": "Delta Air Lines",
     "text": "Wrote a VBA button macro that produced the monthly management PowerPoint deck."
    },
    {
     "org": "Mynd",
     "text": "Delivered two Sigma dashboards that leadership requested and signed off on."
    }
   ],
   "catalog": [
    {
     "org": "Tactile Medical",
     "text": "Audited 600+ on-premises Power BI reports by usage and duplication, and began moving the 168 left onto single semantic models."
    }
   ],
   "forecast": [
    {
     "org": "Tactile Medical",
     "text": "Built a two-stage referral and order forecast (SARIMAX plus weighted cohort) with 80% prediction intervals, checked monthly for accuracy."
    },
    {
     "org": "Delta Air Lines",
     "text": "Ran a moving-average parts forecast in Excel with seasonal adjustment and error bars, sent to leadership monthly."
    }
   ],
   "lean": [
    {
     "org": "Delta Air Lines",
     "text": "Laid out a new 40,000 sq ft parts warehouse from an empty floor and set up kanban for its 3,200-SKU supermarket."
    },
    {
     "org": "Caterpillar (Joliet)",
     "text": "Restructured 30,000 parts across two cab facilities into centralized supermarkets using Lean and SAP."
    },
    {
     "org": "Smart Warehousing",
     "text": "Traced inventory discrepancies to mishandled returns and set a 2-hour returns put-away standard for the whole company."
    },
    {
     "org": "Kalmar",
     "text": "Built the department's first inventory program and led the first 5 Kaizen events of the plant's Lean transition."
    }
   ],
   "ai": [
    {
     "org": "Tactile Medical",
     "text": "Built four Copilot Studio agents for Sales, Patient Services and Customer Service, grounded in team SharePoint and email."
    },
    {
     "org": "Data Central",
     "text": "Directed Claude Code to build three short films that follow one row of synthetic patient data through the data lifecycle.",
     "links": [
      {
       "label": "Data Lifecycle",
       "href": "https://stephenprescott.github.io/data-central/journey/"
      },
      {
       "label": "AI Data Lifecycle",
       "href": "https://stephenprescott.github.io/data-central/ai-journey/"
      },
      {
       "label": "Ontology",
       "href": "https://stephenprescott.github.io/data-central/ontology-journey/"
      }
     ]
    }
   ],
   "research": [
    {
     "org": "Data Central",
     "text": "Directed agent-run research for three case studies on 87, 68 and 64 sources, with every figure checked twice against the original.",
     "links": [
      {
       "label": "The Unmonitored Lifecycle",
       "href": "/case-studies/unmonitored-lifecycle/"
      },
      {
       "label": "The AI Readiness Gap",
       "href": "/case-studies/ai-readiness-gap/"
      },
      {
       "label": "Agentic Ontology",
       "href": "/case-studies/agentic-ontology/"
      }
     ]
    }
   ],
   "powerbi": [
    {
     "org": "Tactile Medical",
     "text": "Delivered 15+ semantic models, executive dashboards, scheduled subscriptions and forecast charts, and retired the on-premises report server."
    },
    {
     "org": "Caterpillar",
     "text": "Published dashboards on SAP HANA data with scheduled refresh and subscriptions."
    },
    {
     "org": "Bright Health",
     "text": "Built compliance-results dashboards in Power BI for leadership."
    }
   ],
   "sql": [
    {
     "org": "Tactile Medical",
     "text": "Modeled gold-layer fact and dimension tables in SQL Server."
    },
    {
     "org": "Caterpillar",
     "text": "Was the only person at the plant pulling SAP HANA data, and built the curated datasets every dashboard used."
    },
    {
     "org": "Mynd",
     "text": "Wrote long curation queries over raw data in Redshift, nested JSON included."
    },
    {
     "org": "Bright Health",
     "text": "Wrote every regulatory build for the health plan mainly in Spark SQL."
    }
   ],
   "databricks": [
    {
     "org": "Bright Health",
     "text": "Did all build work in Databricks notebooks on Delta Lake tables."
    },
    {
     "org": "Tactile Medical",
     "text": "Wrote Python ingestion scripts for vendor feeds in Databricks."
    }
   ],
   "pyspark": [
    {
     "org": "Bright Health",
     "text": "Extracted data from parquet files in PySpark for the compliance data models and ETL."
    }
   ],
   "python": [
    {
     "org": "Tactile Medical",
     "text": "Wrote scheduled ingestion scripts and SARIMAX forecasts in pandas and numpy, with Copilot's help."
    }
   ],
   "dbt": [
    {
     "org": "Mynd",
     "text": "Wrote curation queries, reviewed model code in dbt Cloud and proposed persisting the curated tables."
    }
   ],
   "github": [
    {
     "org": "Mynd",
     "text": "Reviewed, commented on and approved pull requests, and fetched branches locally to test them."
    },
    {
     "org": "Data Central",
     "text": "Kept the films' code in a public GitHub repository.",
     "links": [
      {
       "label": "stephenprescott/data-central",
       "href": "https://github.com/stephenprescott/data-central"
      }
     ]
    }
   ],
   "azdo": [
    {
     "org": "Tactile Medical",
     "text": "Ran all work with the data engineer through Azure DevOps, mapping documents included."
    }
   ],
   "confluence": [
    {
     "org": "Bright Health",
     "text": "Kept a Confluence runbook for every compliance report."
    }
   ],
   "excel": [
    {
     "org": "Caterpillar",
     "text": "Created Power Query and Power Pivot dashboards and the KPI data maps."
    },
    {
     "org": "Delta Air Lines",
     "text": "Developed a VBA dangerous-goods workbook for every shipment in and out of the hub, plus the parts forecast."
    },
    {
     "org": "Valley Forge Fabrics",
     "text": "Built the company's first view of global inbound inventory, which exposed duplicate orders."
    }
   ],
   "tableau": [
    {
     "org": "Caterpillar",
     "text": "Pushed for a Tableau license and built the first dashboard on official data."
    }
   ],
   "sigma": [
    {
     "org": "Mynd",
     "text": "Built dashboards on state-by-state managed-property attrition and cash inflow from dbt models in Redshift, plus ad hoc reports."
    }
   ],
   "salesforce": [
    {
     "org": "Tactile Medical",
     "text": "Was the sole Salesforce data resource at the 2025 rollout, working in SOQL, custom fields and objects, Flows and reports."
    }
   ],
   "powerplat": [
    {
     "org": "Tactile Medical",
     "text": "Set up Power Automate to send the CEO's nightly PDF."
    },
    {
     "org": "Caterpillar",
     "text": "Created a Power Apps app for photographing defects, with a Flow filing the photos in SharePoint."
    }
   ],
   "sap": [
    {
     "org": "Caterpillar (Joliet)",
     "text": "Set up bin locations, scanners, barcodes and scan ordering as SAP superuser during the rollout."
    },
    {
     "org": "Kalmar",
     "text": "Set up the barcode scheme and labels, and chose and purchased the scanners."
    }
   ],
   "copilot": [
    {
     "org": "Tactile Medical",
     "text": "Built four Copilot Studio agents for Sales, Patient Services and Customer Service, plus personal Copilot agents shared with the team."
    }
   ],
   "taskx": [
    {
     "org": "Personal project",
     "text": "Built a sprint board with Claude, with Backlog, Committed, Now and Done columns, a daily check-in and an end-of-sprint Look Back."
    },
    {
     "org": "Case study",
     "text": "Ceremony vs. Velocity reviewed the evidence on four questions about Agile and AI tools, with every figure re-checked against its source."
    }
   ],
   "calx": [
    {
     "org": "Personal project",
     "text": "Built a time-block planner with Claude, with Day, Week, Month and Recap views, in daily use since 2 November 2026."
    },
    {
     "org": "Case study",
     "text": "The Maker Schedule Collision checked popular claims about meetings, lost focus, AI assistants and monitoring against published evidence."
    }
   ],
   "first": [
    {
     "org": "Personal project",
     "text": "Built a private three-minute morning log of seven questions, including the day's top priority and an if-then plan for a setback."
    },
    {
     "org": "Case study",
     "text": "Signal vs. Sentiment weighed morning-gratitude advice against the controlled trials."
    }
   ],
   "last": [
    {
     "org": "Personal project",
     "text": "Built a private three-minute end-of-day log of eight questions, including one win, one lesson and what's still open."
    },
    {
     "org": "Case study",
     "text": "Closing the Loop tested what journals and team retrospectives promise against the evidence."
    }
   ],
   "claude": [
    {
     "org": "Data Central",
     "text": "Directed Claude sessions and helper agents through design, proof, draft and publish gates.",
     "links": [
      {
       "label": "Data Lifecycle film",
       "href": "https://stephenprescott.github.io/data-central/journey/"
      }
     ]
    }
   ],
   "mentor": [
    {
     "org": "Bright Health",
     "text": "Mentored 8+ new data-team hires in a formal six-month program."
    },
    {
     "org": "Tactile Medical",
     "text": "Ran team Lunch-n-Learns on Power BI and Copilot, and trained users at each agent rollout."
    },
    {
     "org": "Delta Air Lines",
     "text": "Trained a dozen warehouse staff on the pick process and the two-bin system."
    },
    {
     "org": "Kalmar",
     "text": "Ran training workshops for the department's staff."
    },
    {
     "org": "Caterpillar (Joliet)",
     "text": "Trained the supermarket employee at each facility in picking and scan ordering."
    }
   ],
   "stake": [
    {
     "org": "Tactile Medical",
     "text": "Held scope to the signed-off requirements document and logged new asks as new requests."
    },
    {
     "org": "Caterpillar",
     "text": "Moved assembly screens to 5-minute refresh after line managers pushed back on stale data."
    },
    {
     "org": "Mynd",
     "text": "Produced dashboards at leadership's request and got their sign-off."
    }
   ],
   "lead": [
    {
     "org": "Tactile Medical",
     "text": "Specified the silver layer to the data engineer through mapping documents in Azure DevOps."
    },
    {
     "org": "Caterpillar",
     "text": "Designed a new station-timing table and worked with corporate IT on it and on HANA access."
    },
    {
     "org": "Bright Health",
     "text": "Flagged recurring Databricks cluster failures, and data engineering set up dedicated compute."
    }
   ],
   "people": [
    {
     "org": "Kalmar",
     "text": "Supervised 31 union direct reports and ran their annual reviews."
    },
    {
     "org": "Smart Warehousing",
     "text": "Ran 7 warehouses in 7 states as interim site manager, with teams of 2 to 20."
    }
   ],
   "change": [
    {
     "org": "Kalmar",
     "text": "Led a union workforce through a Lean transition with barcoding and kanban, and no jobs were cut."
    },
    {
     "org": "Caterpillar",
     "text": "Won adoption of Tableau first and then Power BI."
    },
    {
     "org": "Smart Warehousing",
     "text": "Rolled out a returns put-away rule across the company."
    }
   ],
   "vendor": [
    {
     "org": "Tactile Medical",
     "text": "Got vendors to supply missing data and timed loads to when their data was ready."
    },
    {
     "org": "Valley Forge Fabrics",
     "text": "Built a network of forwarders and warehouses that reported in, and talked with the customs agency almost daily."
    }
   ],
   "plain": [
    {
     "org": "Bright Health",
     "text": "Taught the compliance team what the numbers meant."
    },
    {
     "org": "Mynd",
     "text": "Wrote review feedback on a remote team clear enough that few comments needed explaining."
    },
    {
     "org": "Data Central",
     "text": "Set plain-language copy rules so non-technical readers could follow the films."
    }
   ],
   "own": [
    {
     "org": "Tactile Medical",
     "text": "Hired into a role with no defined scope and built it out, Copilot agents included."
    },
    {
     "org": "Bright Health",
     "text": "Owned compliance reporting alone for most of the tenure."
    },
    {
     "org": "Data Central",
     "text": "Set the quality bar on the films: rejected drafts and called for a rebuild from scratch."
    }
   ]
  }
};


(function () {
  const D = window.SKDATA, KEEP = {
    fabric: ['pipe', 'model', 'own'],
    crma: ['dash', 'change', 'stake'],
    soql: ['model', 'pipe'],
    sfflows: ['pipe', 'model'],
    minitab: ['forecast', 'kpi']
  };
  D.links = D.links.filter(l => {
    const t = KEEP[l[0]] ? l[0] : KEEP[l[1]] ? l[1] : null;
    if (!t) return true;
    return KEEP[t].includes(t === l[0] ? l[1] : l[0]);
  });
})();


(function () {
  const D = window.SKDATA, add = (soft, tools, k) => tools.forEach(t => D.links.push([soft, t, k]));
  
  add('stake', ['motus', 'nice'], 's');                         // managers got productivity data from the nightly feeds
  add('vendor', ['motus', 'nice', 'ukg', 'brightree'], 's');    // got vendors to supply the missing data
  add('mentor', ['scanners'], 's');                              // Joliet: trained the supermarket employee on scan ordering
  add('people', ['scanners'], 's');                              // Kalmar: bought the barcode equipment from the budget he ran
  add('own', ['threejs', 'ghpages'], 's');                       // set the quality bar on the films; publish on his word
  
  const TMr = ['mentor', 'stake', 'lead', 'vendor', 'own'];
  ['sqlserver', 'cosmos', 'netsuite', 'filemaker', 'pbirs', 'soql', 'sfflows', 'minitab'].forEach(t => add_r(TMr, t));
  add_r(['stake', 'plain'], 'redshift');                                     // Mynd
  ['deltalake', 'sparksql', 'pyspark'].forEach(t => add_r(['mentor', 'lead', 'plain', 'own'], t)); // Bright Health
  add_r(['mentor'], 'crystal');                                              // Delta
  add_r(['mentor', 'stake', 'lead', 'change'], 'powerpoint');                // Delta, Caterpillar
  add_r(['mentor', 'stake', 'lead', 'vendor', 'own', 'change'], 'sharepoint'); // Tactile, Caterpillar
  add_r(['change'], 'scanners');                                             // Smart Warehousing (People is already 's')
  ['nodejs', 'eleventy', 'taskx', 'calx', 'first', 'last'].forEach(t => add_r(['plain', 'own'], t)); // Data Central / projects
  function add_r(softs, t) { softs.forEach(s => { if (!D.links.some(l => l[0] === s && l[1] === t)) D.links.push([s, t, 'r']); }); }
})();
