"""
ConfigPilot AI — Document Ingestion Pipeline
Handles text extraction from PDF/DOCX, chunking, embedding, and FAISS indexing.
"""

import os
import logging
import fitz  # PyMuPDF
from docx import Document as DocxDocument
from langchain_text_splitters import RecursiveCharacterTextSplitter
from rag.embedder import get_embedder
from rag.faiss_store import create_index
from services.supabase_client import get_supabase_client
from config import get_settings

logger = logging.getLogger(__name__)

# ── Text Splitter Configuration ──
splitter = RecursiveCharacterTextSplitter(
    chunk_size=512,
    chunk_overlap=64,
    separators=["\n\n", "\n", ".", " "],
)


def extract_text_from_pdf(file_path: str) -> list[dict]:
    """
    Extract text from a PDF file using PyMuPDF.

    Args:
        file_path: Path to the PDF file.

    Returns:
        List of dicts with 'text' and 'page_num' for each page.
    """
    pages = []
    try:
        doc = fitz.open(file_path)
        for page_num, page in enumerate(doc, start=1):
            text = page.get_text("text")
            if text.strip():
                pages.append({"text": text, "page_num": page_num})
        doc.close()
        logger.info(f"Extracted text from {len(pages)} pages in PDF: {file_path}")
    except Exception as e:
        logger.error(f"Failed to extract text from PDF {file_path}: {e}")
        raise
    return pages


def extract_text_from_docx(file_path: str) -> list[dict]:
    """
    Extract text from a DOCX file using python-docx.

    Args:
        file_path: Path to the DOCX file.

    Returns:
        List of dicts with 'text' and 'page_num' (paragraph index as proxy).
    """
    paragraphs = []
    try:
        doc = DocxDocument(file_path)
        full_text = "\n".join([para.text for para in doc.paragraphs if para.text.strip()])
        if full_text.strip():
            paragraphs.append({"text": full_text, "page_num": 1})
        logger.info(f"Extracted text from DOCX: {file_path}")
    except Exception as e:
        logger.error(f"Failed to extract text from DOCX {file_path}: {e}")
        raise
    return paragraphs


def chunk_text(pages: list[dict], doc_id: str, filename: str) -> list[dict]:
    """
    Split extracted text into chunks with metadata.

    Args:
        pages: List of dicts with 'text' and 'page_num'.
        doc_id: UUID of the document.
        filename: Original filename.

    Returns:
        List of chunk dicts with text and metadata.
    """
    chunks = []
    chunk_index = 0

    for page_data in pages:
        page_chunks = splitter.split_text(page_data["text"])
        for chunk_text_content in page_chunks:
            chunks.append({
                "text": chunk_text_content,
                "doc_id": doc_id,
                "chunk_index": chunk_index,
                "filename": filename,
                "page_num": page_data.get("page_num"),
                "device_tags": [],
                "protocol_tags": [],
            })
            chunk_index += 1

    logger.info(f"Created {len(chunks)} chunks from document {filename} (doc_id={doc_id})")
    return chunks


def detect_tags(text: str) -> tuple[list[str], list[str]]:
    """
    Auto-detect device and protocol tags from text content.

    Returns:
        Tuple of (device_tags, protocol_tags).
    """
    text_lower = text.lower()

    device_keywords = {
        "router": ["router", "routing", "bgp", "ospf", "rip", "eigrp"],
        "switch": ["switch", "vlan", "spanning-tree", "stp", "trunk", "switchport"],
        "firewall": ["firewall", "acl", "access-list", "nat", "zone-based", "asa"],
    }
    protocol_keywords = {
        "VLAN": ["vlan", "trunk", "switchport"],
        "OSPF": ["ospf", "router ospf", "area"],
        "BGP": ["bgp", "router bgp", "neighbor"],
        "ACL": ["acl", "access-list", "permit", "deny"],
        "MPLS": ["mpls", "label", "ldp"],
        "EIGRP": ["eigrp", "router eigrp"],
        "STP": ["spanning-tree", "stp", "bpdu"],
        "NAT": ["nat", "ip nat", "overload"],
    }

    device_tags = [
        device for device, keywords in device_keywords.items()
        if any(kw in text_lower for kw in keywords)
    ]
    protocol_tags = [
        proto for proto, keywords in protocol_keywords.items()
        if any(kw in text_lower for kw in keywords)
    ]

    return device_tags, protocol_tags


async def process_document(file_path: str, doc_id: str, filename: str, user_id: str) -> dict:
    """
    Full document ingestion pipeline:
    1. Extract text from PDF/DOCX
    2. Detect device/protocol tags
    3. Chunk the text
    4. Embed chunks
    5. Create FAISS index
    6. Update Supabase record

    Args:
        file_path: Path to the uploaded file.
        doc_id: UUID assigned to the document.
        filename: Original filename.
        user_id: ID of the uploading user.

    Returns:
        Dict with processing results.
    """
    settings = get_settings()
    supabase = get_supabase_client()

    try:
        # Step 1: Extract text
        ext = os.path.splitext(filename)[1].lower()
        if ext == ".pdf":
            pages = extract_text_from_pdf(file_path)
        elif ext in (".docx", ".doc"):
            pages = extract_text_from_docx(file_path)
        else:
            raise ValueError(f"Unsupported file type: {ext}")

        if not pages:
            raise ValueError("No text could be extracted from the document.")

        # Step 2: Detect tags from full text
        full_text = " ".join([p["text"] for p in pages])
        device_tags, protocol_tags = detect_tags(full_text)

        # Step 3: Chunk the text
        chunks = chunk_text(pages, doc_id, filename)
        if not chunks:
            raise ValueError("No chunks were created from the document.")

        # Update tag info on chunks
        for chunk in chunks:
            chunk["device_tags"] = device_tags
            chunk["protocol_tags"] = protocol_tags

        # Step 4: Embed chunks
        embedder = get_embedder()
        texts = [c["text"] for c in chunks]
        embeddings = embedder.embed(texts)

        # Step 5: Create FAISS index
        index_dir = os.path.join(settings.faiss_index_dir, doc_id)
        os.makedirs(index_dir, exist_ok=True)
        index_path = create_index(embeddings, chunks, index_dir)

        # Step 6: Update Supabase
        supabase.table("documents").update({
            "chunk_count": len(chunks),
            "index_path": index_path,
            "device_tags": device_tags,
            "protocol_tags": protocol_tags,
            "status": "ready",
        }).eq("id", doc_id).execute()

        logger.info(f"Document {filename} processed successfully: {len(chunks)} chunks indexed.")

        return {
            "doc_id": doc_id,
            "chunk_count": len(chunks),
            "device_tags": device_tags,
            "protocol_tags": protocol_tags,
            "status": "ready",
        }

    except Exception as e:
        logger.error(f"Document processing failed for {filename}: {e}")
        # Update status to failed in Supabase
        try:
            supabase.table("documents").update({
                "status": "failed"
            }).eq("id", doc_id).execute()
        except Exception as update_error:
            logger.error(f"Failed to update document status: {update_error}")
        raise
    finally:
        # Clean up uploaded temp file
        if os.path.exists(file_path):
            try:
                os.remove(file_path)
            except OSError:
                pass
