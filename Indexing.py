from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import Chroma
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_core.prompts import ChatPromptTemplate 
from langchain_core.runnables import RunnableParallel , RunnableLambda , RunnablePassthrough
from langchain_core.output_parsers import StrOutputParser
from langchain_groq import ChatGroq
from langchain_xai.chat_models import ChatXAI
from langchain_community.chat_models import ChatOpenAI
from langchain_community.retrievers import BM25Retriever
from langchain_core.documents import Document
from langchain_classic.retrievers.document_compressors import CrossEncoderReranker 
from langchain_classic.retrievers.contextual_compression import ContextualCompressionRetriever
from langchain_community.document_compressors import FlashrankRerank


import uuid
import re    
import os
import string
from dotenv import load_dotenv
load_dotenv()
api = os.getenv("researcher")
llm = ChatGroq(model="llama-3.1-8b-instant",
    api_key=api,
    temperature=0.2, )
hf = HuggingFaceEmbeddings(model_name="sentence-transformers/all-MiniLM-L6-v2")
VECTOR_DIR = './ResearchData'
os.makedirs(VECTOR_DIR, exist_ok=True)

SESSION_BM25 = {}
 
def clean_text(text):
    text = text.lower()  # Lowercase
    text = re.sub(r'\d+', '', text)  # Remove numbers
    text = text.translate(str.maketrans('', '', string.punctuation))  # Remove punctuation
    text = re.sub(r'\s+', ' ', text)  # Remove special characters
     
    return text


def index(docs):
#  session id
# vector id
 session_id = str(uuid.uuid4())
 VECTOR_DIR = f"./ResearchData/{session_id}"


#  recrusive split text
 split = RecursiveCharacterTextSplitter(
    chunk_size = 100,
    chunk_overlap = 20,
 )
 all_chunks = []
 for d in docs:
    chunk = split.split_text(d.page_content)
    for c in chunk:
     all_chunks.append(Document(page_content=c ,metadata = { 
      "source" : d.metadata.get("source" , "uploaded_pdf"),
      "session_id" : session_id
    }))
                       

# store in list -> source . session_id
 bm25 = BM25Retriever.from_documents(all_chunks)
 vector_db = Chroma(
     embedding_function=hf , persist_directory=VECTOR_DIR
 )
 SESSION_BM25[session_id] = bm25
 vector_db.add_documents(all_chunks)
 vector_db.persist()
 return bm25 , vector_db , session_id
def hybrid_retrieve(query, bm25_retriever, vector_db, k=3):
    # search from bm25
    bm25_docs= bm25_retriever.invoke(query)
    #   search from vector_database
    vector_retriever = vector_db.as_retriever(
       search_type = "mmr",
       search_kwargs = {"k" : k}

    )
    vector_docs = vector_retriever.invoke(query)
    seen = set()
    final_docs = []
    for d in bm25_docs+vector_docs:
       if(d.page_content not in seen):
          seen.add(d.page_content)
          final_docs.append(d)
    return final_docs      
def format_docs(docs):
 context = "\n\n".join(
        f"[Source: {doc.metadata.get('source')}]\n{doc.page_content}"
        for doc in docs
    )
 return context


def ask(query , bm_25 , vector_db):
    docs = hybrid_retrieve(
       query=query,
       bm25_retriever=bm_25,
       vector_db=vector_db

    )
    FlashrankRerank.model_rebuild()
    compressor = FlashrankRerank()
    
    
    reranked_docs = compressor.compress_documents(documents=docs, query=query)
    
    context = format_docs(reranked_docs)

    prompt = ChatPromptTemplate.from_messages([
        (
            "system",
            "You must answer ONLY using the provided context.\n"
            "If the answer is not present, say:\n"
            "'The provided documents do not contain this information.'"
        ),
        (
            "human",
            "Context:\n{context}\n\nQuestion:\n{question}"
        )
    ])
    
    chain = (
        prompt
        | llm
        | StrOutputParser()
    )
    

    return chain.invoke({
        "context": context,
        "question": query
    })
    
 

