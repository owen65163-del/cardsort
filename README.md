# CardSort Studio

A static, dependency-free UX card-sorting and analysis web application. No Node.js installation, build command, backend, or API key is required for deployment.

## Deploy on GitHub Pages

1. Extract the ZIP.
2. Create a GitHub repository (for example, `cardsort-studio`).
3. Upload the extracted files to the **root** of the repository. Make sure `index.html` is at the root, not in an extra folder. Include the empty `.nojekyll` file if possible.
4. In the repository, open **Settings → Pages**.
5. Under **Build and deployment**, select **Deploy from a branch**, then choose the `main` branch and `/ (root)`. Save the settings.
6. After GitHub finishes deployment, open the Pages URL shown in the settings. For a project site, it is usually `https://YOUR-USERNAME.github.io/cardsort-studio/`.

GitHub official documentation: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## What is included

- `index.html`: page layout and interface
- `style.css`: responsive, accessible visual design
- `app.js`: study creation, card sorting, local response storage, sharing, JSON/CSV export
- `analysis-core.js`: similarity, category counts, agreement, hierarchical cluster calculations and import validation
- `analysis-ui.js`: analysis workspace, batch JSON import, upper-triangular similarity heatmap, card × category counts matrix, cluster analysis and exports
- `.nojekyll`: tells GitHub Pages to serve the static files without Jekyll processing

## Use the app

1. Create or import a study in **Study setup** (or select **Load sample study**).
2. Complete a participant sort in **Sort cards**.
3. Select **Finish sorting**. Download JSON or CSV and optionally **Save to analysis**.
4. In **Analysis results**, import multiple JSON responses from the same study. You can also load a clearly marked synthetic example dataset.

## Data and privacy

This package contains the app source and built-in sample study/synthetic demonstration data only. It does not contain any actual participant responses or hosting credentials.

Study progress and saved analysis responses are stored in the browser's localStorage. Data does not automatically sync between browsers, devices, or different website origins. Export analysis JSON backups regularly. To move existing results to GitHub Pages, download their JSON files or an analysis JSON backup from the original website and import them on the new website.

A public static site does not automatically make locally stored participant responses public, but anyone who can access the site can use its interface. Do not commit real response files, private study links, or identifying information to a public repository.

## 中文快速部署

解压后，把全部文件上传至 GitHub 仓库根目录。进入 Settings → Pages，选择 Deploy from a branch → main → / (root)，保存并等待部署完成。无需安装任何依赖，也无需后端服务器。

旧网站的研究结果不会随源码迁移；请先导出 JSON，再导入新网站。
