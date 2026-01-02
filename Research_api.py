from fastapi import FastAPI, File, UploadFile
from langchain_community.document_loaders import PyPDFLoader , CSVLoader
import shutil 
from pydantic import BaseModel
from fastapi.middleware.cors import  CORSMiddleware
from langchain_community.vectorstores import Chroma
from langchain_classic.retrievers.contextual_compression import ContextualCompressionRetriever
from langchain_community.document_compressors import FlashrankRerank
import Indexing
import os
app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
UPLOAD_DIR = './upload' 
CONVO_DB = './convo'
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(CONVO_DB, exist_ok=True)
class Chat(BaseModel):
     query : str
     k :int =  3
@app.post('/upload_doc')
def upload(file : list[UploadFile] = File(...)):

    all_docs = []

    for f in file:
        file_path = os.path.join(UPLOAD_DIR, f.filename)

        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(f.file, buffer)

        loader = PyPDFLoader(file_path)
        docs = loader.load()

        # attach source metadata
        for d in docs:
            d.metadata["source"] = f.filename

        all_docs.extend(docs)
        os.remove(file_path)

    # INDEX ONCE
    bm25_retriever, vector_db, session_id = Indexing.index(all_docs)

    return {
        "message": "Files uploaded and indexed successfully",
        "session_id": session_id
    }

@app.post("/ask")
async def chat(session_id: str, query: Chat):

    VECTOR_DIR = f"./ResearchData/{session_id}"

    if not os.path.exists(VECTOR_DIR):
        return {"error": "Invalid or expired session"}

    vector_db = Chroma(
        embedding_function=Indexing.hf,
        persist_directory=VECTOR_DIR
    )

    bm25_retriever = Indexing.SESSION_BM25[session_id]

    response = Indexing.ask(
        query=query.query,
        bm_25=bm25_retriever,
        vector_db=vector_db
    )


    return {"answer": response}