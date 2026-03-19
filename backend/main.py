import os
import tempfile
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

import rag_service

# Load Open AI Key from .env file
load_dotenv()

app = FastAPI(title="RAG PDF API")

# Setup CORS for the Next.js frontend running locally
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

class QueryRequest(BaseModel):
    question: str

@app.get("/")
def read_root():
    return {"message": "Welcome to RAG Backend API!"}

@app.post("/api/upload")
async def upload_pdf(file: UploadFile = File(...)):
    """ Endpoint to upload and digest a PDF into the Vector DB """
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed.")
        
    try:
        # Save temp file
        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
            content = await file.read()
            tmp.write(content)
            tmp_path = tmp.name
            
        # Call RAG service to chunk and embed
        result_msg = rag_service.process_pdf_and_store(tmp_path)
        
        # Cleanup
        os.remove(tmp_path)
        
        return {"status": "success", "message": result_msg}
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/chat")
async def chat_with_pdf(request: QueryRequest):
    """ Endpoint to ask a question to the RAG LLM """
    if not request.question:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")
        
    try:
        # Call RAG service to retrieve and generate answer
        answer = rag_service.query_rag(request.question)
        return {"answer": answer}
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/login")
async def login():
    # Placeholder for login logic
    return {"message": "Login functionality to be implemented."}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
