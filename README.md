# RAG Demo

這是一個基於 Retrieval-Augmented Generation (RAG) 架構的展示專案。專案包含使用 FastAPI 與 LangChain 實作的後端，以及使用 Next.js 實作的前端介面。允許使用者上傳 PDF 文件並針對其內容詢問 LLM (預設使用 OpenAI)。

## 專案結構

- `/backend` - 後端 API 服務 (Python, FastAPI, LangChain, ChromaDB)
- `/frontend` - 前端網頁介面 (Next.js, React, Tailwind CSS)

## 系統需求

在本地端執行此專案前，請確認你的電腦已安裝：
- [Python 3.9+](https://www.python.org/downloads/)
- [Node.js 18+](https://nodejs.org/) (建議使用 LTS 版本)
- [Git](https://git-scm.com/)

---

## 🚀 快速開始

### 1. 取得程式碼

首先，將本專案複製 (Clone) 到你的本地開發環境：

```bash
git clone https://github.com/liuc7721/RAG-Demo.git
cd RAG-Demo
```

### 2. 啟動後端服務 (Backend)

後端負責處理文件解析、向量資料庫 (ChromaDB) 儲存以及與 OpenAI API 的溝通。

開啟一個終端機，執行以下指令：

```bash
# 進入後端目錄
cd backend

# 建立虛擬環境 (建議)
python -m venv venv

# 啟動虛擬環境 (Windows)
venv\Scripts\activate
# 若是 macOS/Linux 請使用: source venv/bin/activate

# 安裝相依套件
pip install -r requirements.txt

# 設定環境變數
# 將 .env.example 複製一份命名為 .env，並填入你的 OpenAI API Key
cp .env.example .env

# 啟動 FastAPI 開發伺服器
uvicorn main:app --reload
```
後端伺服器預設會運行在 `http://localhost:8000`。
(API 文件可前往 `http://localhost:8000/docs` 查看)

### 3. 啟動前端介面 (Frontend)

前端提供了上傳文件與對話的 UI 介面。

請開啟**另一個新的終端機**，並執行以下指令：

```bash
# 從專案根目錄進入前端目錄
cd frontend

# 安裝 Node.js 相依套件
npm install

# 啟動 Next.js 開發伺服器
npm run dev
```

前端伺服器預設會運行在 `http://localhost:3000`。請打開瀏覽器造訪該網址即可開始使用。

---

## 💡 使用說明

1. 開啟前端網頁 (`http://localhost:3000`)。
2. 點擊上傳區塊，匯入你想讓 AI 閱讀的 PDF 檔案。
3. 待檔案處理完畢後，即可在對話框中針對 PDF 的內容向 AI 提問。

## 注意事項

- 本專案使用 OpenAI API 作為 LLM 以及 Embedding 模型，因此**需要有一組有效的 OpenAI API Key**。
- 生成的向量資料庫檔案將儲存在 `backend/chroma_db` 資料夾中。如需重新初始化，可將該資料夾刪除即可。
