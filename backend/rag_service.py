import os
from typing import List

from langchain_community.document_loaders import PyMuPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_openai import OpenAIEmbeddings, ChatOpenAI
from langchain_community.vectorstores import Chroma
from langchain_core.messages import SystemMessage, HumanMessage

# Location to save local vector database
CHROMA_PERSIST_DIR = "./chroma_db"

def process_pdf_and_store(file_path: str, collection_name: str = "rag_collection") -> str:
    """
    Load a PDF, split it into chunks, embed, and store in ChromaDB.
    Returns a status message.
    """
    # 1. Load the PDF
    loader = PyMuPDFLoader(file_path)
    documents = loader.load()
    
    # 2. Split the text into manageable chunks
    # Chunk size 1000 is good for typical paragraphs, 200 overlap to keep context
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
        length_function=len,
    )
    chunks = text_splitter.split_documents(documents)
    
    # 3. Create embeddings and store in Vector DB
    embeddings = OpenAIEmbeddings(model="text-embedding-3-small")
    
    # Load into Chroma DB, this will create it locally or add to existing
    vector_store = Chroma.from_documents(
        documents=chunks,
        embedding=embeddings,
        persist_directory=CHROMA_PERSIST_DIR,
        collection_name=collection_name
    )
    
    return f"Successfully processed '{os.path.basename(file_path)}'. Stored {len(chunks)} chunks in Vector DB."

def query_rag(question: str, collection_name: str = "rag_collection") -> str:
    """
    Query the ChromaDB for relevant context and ask the LLM to generate an answer.
    """
    # Setup Vector Store Retriever
    embeddings = OpenAIEmbeddings(model="text-embedding-3-small")
    vector_store = Chroma(
        persist_directory=CHROMA_PERSIST_DIR,
        embedding_function=embeddings,
        collection_name=collection_name
    )
    
    # Retrieve top 5 most relevant document chunks
    retriever = vector_store.as_retriever(search_kwargs={"k": 5})
    docs = retriever.invoke(question)
    
    if not docs:
        return "無法在文件中找到與問題相關的資訊。"
        
    # Combine retrieved chunks into context
    context_text = "\n\n---\n\n".join([doc.page_content for doc in docs])
    
    # Extract unique page numbers for sources citation (zero-indexed by PyMuPDF, so we add 1)
    pages = sorted(list(set([doc.metadata.get('page', 0) + 1 for doc in docs])))
    sources = ", ".join([str(p) for p in pages])
    
    # Build prompt
    prompt_template = f"""
您是一個專業的 AI 助手。請根據下方提供的文件內容（Context）來回答使用者的問題。
如果提供的內容無法回答這個問題，請誠實地回答「根據提供的文件，我無法找到確切答案」，請不要自己編造資訊。
請一律使用「繁體中文」回答。

[Context]:
{context_text}
"""
    
    # Invoke LLM
    llm = ChatOpenAI(model="gpt-4o-mini", temperature=0)
    messages = [
        SystemMessage(content=prompt_template),
        HumanMessage(content=question)
    ]
    
    response = llm.invoke(messages)
    
    # Return answer + structured sources
    full_response = f"{response.content}\n\n**資料來源:** 第 {sources} 頁"
    return full_response
